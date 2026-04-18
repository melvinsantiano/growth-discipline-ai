// ============================================
// AI Routes - Groq AI Integration
// ============================================

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Groq = require('groq-sdk');
const pool = require('../db/connection');
const { logger } = require('../middleware/logger');
const { authenticateToken } = require('../middleware/auth');
const rateLimit = require('express-rate-limit');

// Specific rate limit for AI routes (expensive calls)
const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 2,
  message: { error: 'AI request limit reached. Please wait 1 hour.' }
});

// Initialize Groq client
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

// All AI routes require authentication
router.use(authenticateToken);

// ─── POST /api/ai/advice - Get AI advice for a habit ─────────
router.post('/advice',
  aiLimiter,
  [
    body('habit_id').isInt({ min: 1 }).withMessage('Valid habit ID required'),
    body('additional_context').optional().isLength({ max: 500 })
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { habit_id, additional_context } = req.body;
    const userId = req.user.id;

    try {
      // Verify habit belongs to this user
      const [habits] = await pool.execute(
        'SELECT * FROM habits WHERE id = ? AND user_id = ?',
        [habit_id, userId]
      );

      if (habits.length === 0) {
        return res.status(404).json({ error: 'Habit not found.' });
      }

      const habit = habits[0];

      // Build AI prompt
      const prompt = `You are a supportive Growth & Discipline AI Coach helping someone build better habits.

Habit Information:
- Title: ${habit.title}
- Description: ${habit.description || 'No description provided'}
- Category: ${habit.category}
- Current Streak: ${habit.streak} days
- Logged: ${new Date(habit.logged_at).toLocaleDateString()}
${additional_context ? `- Additional Context: ${additional_context}` : ''}

Please provide:
1. 🎯 Specific, actionable advice to improve this habit
2. 💡 A science-backed tip related to this category
3. 🔥 Motivation to maintain the streak
4. ⚡ One challenge to level up this habit this week

Keep your response encouraging, practical, and under 300 words.`;

      logger.info(`🤖 AI advice requested for habit "${habit.title}" by User ${userId}`);

      // Call Groq API
      const completion = await groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are an expert growth coach and behavioral psychologist specializing in habit formation and personal development. Be concise, actionable, and motivating.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        model: 'llama-3.1-8b-instant',
        temperature: 0.7,
        max_tokens: 500,
        top_p: 1,
        stream: false
      });

      const aiResponse = completion.choices[0]?.message?.content || 'Unable to generate advice.';
      const modelUsed = completion.model || 'llama3-8b-8192';

      // Save AI response to database
      const [result] = await pool.execute(
        'INSERT INTO ai_responses (habit_id, user_id, prompt, response, model_used) VALUES (?, ?, ?, ?, ?)',
        [habit_id, userId, prompt, aiResponse, modelUsed]
      );

      logger.info(`✅ AI advice generated and saved (ID: ${result.insertId}) for User ${userId}`);

      res.json({
        advice: aiResponse,
        habit: {
          id: habit.id,
          title: habit.title,
          streak: habit.streak,
          category: habit.category
        },
        meta: {
          model: modelUsed,
          response_id: result.insertId,
          generated_at: new Date().toISOString()
        }
      });

    } catch (err) {
      logger.error(`AI advice error: ${err.message}`);

      // Graceful fallback if AI is unavailable
      const fallbackAdvice = generateFallbackAdvice(req.body);
      res.status(503).json({
        advice: fallbackAdvice,
        warning: 'AI service temporarily unavailable. Showing pre-generated advice.',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
      });
    }
  }
);

// ─── GET /api/ai/history - Get AI response history ────────────
router.get('/history', async (req, res) => {
  const userId = req.user.id;
  const limit = parseInt(req.query.limit) || 10;

  try {
    const [responses] = await pool.execute(
      `SELECT ar.*, h.title as habit_title, h.category 
       FROM ai_responses ar
       LEFT JOIN habits h ON ar.habit_id = h.id
       WHERE ar.user_id = ?
       ORDER BY ar.created_at DESC
       LIMIT ${limit}`,
      [userId]
    );

    logger.info(`📜 AI history fetched for User ${userId}: ${responses.length} records`);
    res.json({ responses });

  } catch (err) {
    logger.error(`AI history error: ${err.message}`);
    res.status(500).json({ error: 'Failed to fetch AI history.' });
  }
});

// ─── POST /api/ai/general - General AI question ───────────────
router.post('/general',
  aiLimiter,
  [body('question').trim().isLength({ min: 5, max: 500 }).withMessage('Question must be 5-500 characters')],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { question } = req.body;

    try {
      const completion = await groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are a Growth & Discipline AI Coach. Answer questions about habits, productivity, mindfulness, and personal development. Be concise and practical. Max 200 words.'
          },
          { role: 'user', content: question }
        ],
        model: 'llama-3.1-8b-instant',
        temperature: 0.7,
        max_tokens: 300
      });

      const answer = completion.choices[0]?.message?.content || 'Unable to answer.';
      logger.info(`💬 General AI question answered for User ${req.user.id}`);

      // Save to ai_responses without habit_id
      await pool.execute(
        'INSERT INTO ai_responses (user_id, prompt, response, model_used) VALUES (?, ?, ?, ?)',
        [req.user.id, question, answer, completion.model]
      );

      res.json({ answer, generated_at: new Date().toISOString() });

    } catch (err) {
      logger.error(`General AI error: ${err.message}`);
      res.status(503).json({ error: 'AI service temporarily unavailable.' });
    }
  }
);

// ─── Fallback advice generator ────────────────────────────────
function generateFallbackAdvice(body) {
  const tips = [
    'Consistency is more important than perfection. Keep showing up every day!',
    'Try habit stacking: attach your new habit to an existing routine.',
    'Celebrate small wins. Every streak day is a victory worth acknowledging.',
    'Track your progress visually. Seeing growth motivates continued effort.',
    'Start with just 2 minutes. Lower the barrier to begin and momentum will build.'
  ];
  return tips[Math.floor(Math.random() * tips.length)];
}

module.exports = router;
