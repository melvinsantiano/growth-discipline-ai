// ============================================
// JWT Authentication Middleware
// ============================================

const jwt = require('jsonwebtoken');
const { logger } = require('./logger');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    logger.warn(`Auth failed: No token provided - ${req.method} ${req.originalUrl}`);
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    logger.info(`Auth success: User ID ${decoded.id} accessed ${req.method} ${req.originalUrl}`);
    next();
  } catch (err) {
    logger.warn(`Auth failed: Invalid token - ${err.message}`);
    return res.status(403).json({ error: 'Invalid or expired token.' });
  }
};

module.exports = { authenticateToken };
