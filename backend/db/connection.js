// ============================================
// Database Connection - MySQL2 with Pool
// ============================================

const mysql = require('mysql2/promise');
const { logger } = require('../middleware/logger');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'growth_discipline_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0
});

// Test connection on startup
(async () => {
  try {
    const connection = await pool.getConnection();
    logger.info('✅ MySQL database connected successfully');
    logger.info(`📦 Database: ${process.env.DB_NAME}`);
    connection.release();
  } catch (err) {
    logger.error('❌ MySQL connection failed:', err.message);
    process.exit(1);
  }
})();

module.exports = pool;
