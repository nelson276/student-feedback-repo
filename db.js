// ─────────────────────────────────────────────────────────
//  db.js  —  RDS MySQL connection + table migration
//
//  TEACHING NOTES:
//  • mysql2 uses a connection pool (not a single connection)
//    so the app can handle multiple simultaneous requests.
//  • createTableIfNotExists() is called on startup so the
//    first deploy automatically creates the schema in RDS.
//  • Credentials come from env vars — never hardcode them.
// ─────────────────────────────────────────────────────────

const mysql = require("mysql2/promise");

// Create a pool so connections are reused efficiently
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,       // max simultaneous connections
  queueLimit: 0,
});

// ── Run on startup: create the feedback table if absent ──
async function createTableIfNotExists() {
  const sql = `
    CREATE TABLE IF NOT EXISTS feedback (
      id          INT AUTO_INCREMENT PRIMARY KEY,
      name        VARCHAR(100)  NOT NULL,
      email       VARCHAR(150)  NOT NULL,
      course      VARCHAR(100)  NOT NULL,
      rating      TINYINT       NOT NULL CHECK (rating BETWEEN 1 AND 5),
      comments    TEXT,
      submitted_at DATETIME     DEFAULT CURRENT_TIMESTAMP
    );
  `;
  try {
    await pool.execute(sql);
    console.log("✅  DB ready — table 'feedback' exists (or was just created)");
  } catch (err) {
    console.error("❌  Failed to create table:", err.message);
    throw err;
  }
}

// ── Insert a single feedback row ──────────────────────────
async function insertFeedback({ name, email, course, rating, comments }) {
  const sql = `
    INSERT INTO feedback (name, email, course, rating, comments)
    VALUES (?, ?, ?, ?, ?)
  `;
  const [result] = await pool.execute(sql, [name, email, course, rating, comments || ""]);
  return result.insertId;
}

// ── Fetch all rows (used for the export-to-S3 script) ─────
async function getAllFeedback() {
  const [rows] = await pool.execute(
    "SELECT * FROM feedback ORDER BY submitted_at DESC"
  );
  return rows;
}

// ── Quick health check used by the /health route ──────────
async function ping() {
  const [rows] = await pool.execute("SELECT 1 AS ok");
  return rows[0].ok === 1;
}

module.exports = { createTableIfNotExists, insertFeedback, getAllFeedback, ping };
