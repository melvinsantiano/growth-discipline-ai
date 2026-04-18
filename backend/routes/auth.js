// ============================================
// Auth Routes - Register & Login
// ============================================

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const pool = require('../db/connection');
const { logger } = require('../middleware/logger');

// ─── Register ─────────────────────────────────────────────────
router.post('/register',
  [
    body('username')
      .trim()
      .isLength({ min: 3, max: 50 })
      .withMessage('Username must be 3-50 characters')
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage('Username can only contain letters, numbers, underscores'),
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Invalid email address'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters')
  ],
  async (req, res) => {
    // Validation check
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      logger.warn(`Register validation failed: ${JSON.stringify(errors.array())}`);
      return res.status(400).json({ errors: errors.array() });
    }

    const { username, email, password } = req.body;

    try {
      // Check if user exists
      const [existing] = await pool.execute(
        'SELECT id FROM users WHERE username = ? OR email = ?',
        [username, email]
      );

      if (existing.length > 0) {
        logger.warn(`Register failed: Username/email already exists - ${username}`);
        return res.status(409).json({ error: 'Username or email already exists.' });
      }

      // Hash password (security: bcrypt with 12 rounds)
      const salt = await bcrypt.genSalt(12);
      const password_hash = await bcrypt.hash(password, salt);

      // Insert user
      const [result] = await pool.execute(
        'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
        [username, email, password_hash]
      );

      logger.info(`✅ New user registered: ${username} (ID: ${result.insertId})`);

      res.status(201).json({
        message: 'User registered successfully!',
        userId: result.insertId,
        username
      });

    } catch (err) {
      logger.error(`Register error: ${err.message}`);
      res.status(500).json({ error: 'Server error during registration.' });
    }
  }
);

// ─── Login ────────────────────────────────────────────────────
router.post('/login',
  [
    body('username').trim().notEmpty().withMessage('Username is required'),
    body('password').notEmpty().withMessage('Password is required')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { username, password } = req.body;

    try {
      const [users] = await pool.execute(
        'SELECT * FROM users WHERE username = ?',
        [username]
      );

      if (users.length === 0) {
        logger.warn(`Login failed: User not found - ${username}`);
        return res.status(401).json({ error: 'Invalid credentials.' });
      }

      const user = users[0];

      // Compare password with bcrypt
      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        logger.warn(`Login failed: Wrong password for user - ${username}`);
        return res.status(401).json({ error: 'Invalid credentials.' });
      }

      // Generate JWT
      const token = jwt.sign(
        { id: user.id, username: user.username },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );

      logger.info(`✅ User logged in: ${username} (ID: ${user.id})`);

      res.json({
        message: 'Login successful!',
        token,
        user: { id: user.id, username: user.username, email: user.email }
      });

    } catch (err) {
      logger.error(`Login error: ${err.message}`);
      res.status(500).json({ error: 'Server error during login.' });
    }
  }
);

// ─── Get Profile ──────────────────────────────────────────────
router.get('/profile', require('../middleware/auth').authenticateToken, async (req, res) => {
  try {
    const [users] = await pool.execute(
      'SELECT id, username, email, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (users.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ user: users[0] });
  } catch (err) {
    logger.error(`Profile fetch error: ${err.message}`);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
