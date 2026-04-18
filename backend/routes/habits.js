// ============================================
// Habits Routes - CRUD Operations
// ============================================

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const pool = require('../db/connection');
const { logger } = require('../middleware/logger');
const { authenticateToken } = require('../middleware/auth');

// All habit routes require authentication
router.use(authenticateToken);

// ─── POST /api/habits - Log a new habit ───────────────────────
router.post('/',
  [
    body('title')
      .trim()
      .isLength({ min: 2, max: 255 })
      .withMessage('Title must be 2-255 characters'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Description must be under 1000 characters'),
    body('category')
      .optional()
      .trim()
      .isIn(['Health', 'Fitness', 'Learning', 'Mindfulness', 'Productivity', 'Social', 'Finance', 'General'])
      .withMessage('Invalid category')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      logger.warn(`Habit validation failed: ${JSON.stringify(errors.array())}`);
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, category = 'General' } = req.body;
    const userId = req.user.id;

    try {
      // Calculate streak (check if logged yesterday)
      const [yesterday] = await pool.execute(
        `SELECT id FROM habits 
         WHERE user_id = ? AND title = ? 
         AND DATE(logged_at) = DATE(NOW() - INTERVAL 1 DAY)`,
        [userId, title]
      );

      const [today] = await pool.execute(
        `SELECT streak FROM habits 
         WHERE user_id = ? AND title = ? 
         AND DATE(logged_at) = DATE(NOW())`,
        [userId, title]
      );

      if (today.length > 0) {
        return res.status(409).json({ error: 'Habit already logged today!' });
      }

      // Get last streak count
      const [lastHabit] = await pool.execute(
        `SELECT streak FROM habits 
         WHERE user_id = ? AND title = ? 
         ORDER BY logged_at DESC LIMIT 1`,
        [userId, title]
      );

      let newStreak = 1;
      if (yesterday.length > 0 && lastHabit.length > 0) {
        newStreak = (lastHabit[0].streak || 0) + 1;
      }

      const [result] = await pool.execute(
        'INSERT INTO habits (user_id, title, description, category, streak) VALUES (?, ?, ?, ?, ?)',
        [userId, title, description || null, category, newStreak]
      );

      logger.info(`✅ Habit logged: "${title}" by User ${userId} (Streak: ${newStreak})`);

      res.status(201).json({
        message: 'Habit logged successfully!',
        habit: {
          id: result.insertId,
          title,
          description,
          category,
          streak: newStreak,
          logged_at: new Date().toISOString()
        }
      });

    } catch (err) {
      logger.error(`Habit POST error: ${err.message}`);
      res.status(500).json({ error: 'Failed to log habit.' });
    }
  }
);

// ─── GET /api/habits - Get all habits for user ────────────────
router.get('/', async (req, res) => {
  const userId = req.user.id;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const offset = (page - 1) * limit;
  const category = req.query.category;

  try {
    let query = `SELECT h.*, u.username 
                 FROM habits h 
                 JOIN users u ON h.user_id = u.id 
                 WHERE h.user_id = ?`;
    const params = [userId];

    if (category) {
      query += ' AND h.category = ?';
      params.push(category);
    }

    query += ` ORDER BY h.logged_at DESC LIMIT ${limit} OFFSET ${offset}`;

    const [habits] = await pool.execute(query, params);

    // Get total count
    const [countResult] = await pool.execute(
      'SELECT COUNT(*) as total FROM habits WHERE user_id = ?',
      [userId]
    );

    logger.info(`📋 Habits fetched for User ${userId}: ${habits.length} records`);

    res.json({
      habits,
      pagination: {
        page,
        limit,
        total: countResult[0].total,
        pages: Math.ceil(countResult[0].total / limit)
      }
    });

  } catch (err) {
    logger.error(`Habits GET error: ${err.message}`);
    res.status(500).json({ error: 'Failed to fetch habits.' });
  }
});

// ─── GET /api/habits/:id - Get single habit ───────────────────
router.get('/:id', async (req, res) => {
  const userId = req.user.id;
  const habitId = req.params.id;

  try {
    const [habits] = await pool.execute(
      'SELECT * FROM habits WHERE id = ? AND user_id = ?',
      [habitId, userId]
    );

    if (habits.length === 0) {
      return res.status(404).json({ error: 'Habit not found.' });
    }

    // Get AI responses for this habit
    const [aiResponses] = await pool.execute(
      'SELECT * FROM ai_responses WHERE habit_id = ? ORDER BY created_at DESC LIMIT 5',
      [habitId]
    );

    res.json({ habit: habits[0], ai_responses: aiResponses });

  } catch (err) {
    logger.error(`Habit GET /:id error: ${err.message}`);
    res.status(500).json({ error: 'Failed to fetch habit.' });
  }
});

// ─── DELETE /api/habits/:id ───────────────────────────────────
router.delete('/:id', async (req, res) => {
  const userId = req.user.id;
  const habitId = req.params.id;

  try {
    const [result] = await pool.execute(
      'DELETE FROM habits WHERE id = ? AND user_id = ?',
      [habitId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Habit not found.' });
    }

    logger.info(`🗑️ Habit ${habitId} deleted by User ${userId}`);
    res.json({ message: 'Habit deleted successfully.' });

  } catch (err) {
    logger.error(`Habit DELETE error: ${err.message}`);
    res.status(500).json({ error: 'Failed to delete habit.' });
  }
});

// ─── GET /api/habits/stats/summary - Streak Stats ─────────────
router.get('/stats/summary', async (req, res) => {
  const userId = req.user.id;

  try {
    const [stats] = await pool.execute(
      `SELECT 
        COUNT(*) as total_logs,
        MAX(streak) as highest_streak,
        COUNT(DISTINCT title) as unique_habits,
        COUNT(DISTINCT DATE(logged_at)) as active_days,
        COUNT(DISTINCT category) as categories_used
       FROM habits WHERE user_id = ?`,
      [userId]
    );

    const [topHabits] = await pool.execute(
      `SELECT title, MAX(streak) as max_streak, COUNT(*) as total_logs
       FROM habits WHERE user_id = ? 
       GROUP BY title ORDER BY max_streak DESC LIMIT 5`,
      [userId]
    );

    res.json({ stats: stats[0], topHabits });

  } catch (err) {
    logger.error(`Stats error: ${err.message}`);
    res.status(500).json({ error: 'Failed to fetch stats.' });
  }
});

module.exports = router;
