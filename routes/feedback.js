// ──────────────────────────────────────────────────────
//  routes/feedback.js  —  API routes
// ──────────────────────────────────────────────────────

const express  = require("express");
const router   = express.Router();
const db       = require("../db");
const { exportToS3 } = require("../exportToS3");

// POST /api/feedback  — save a new submission to RDS
router.post("/feedback", async (req, res) => {
  try {
    const { name, email, course, rating, comments } = req.body;

    // Basic validation
    if (!name || !email || !course || !rating) {
      return res.status(400).json({ error: "name, email, course and rating are required." });
    }
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: "Rating must be between 1 and 5." });
    }

    const id = await db.insertFeedback({ name, email, course, rating: parseInt(rating), comments });
    res.status(201).json({ success: true, id, message: "Feedback saved to RDS!" });
  } catch (err) {
    console.error("Insert error:", err);
    res.status(500).json({ error: "Database error: " + err.message });
  }
});

// GET /api/feedback  — list all rows from RDS
router.get("/feedback", async (req, res) => {
  try {
    const rows = await db.getAllFeedback();
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/export  — dump RDS → S3 CSV
router.post("/export", async (req, res) => {
  try {
    const result = await exportToS3();
    res.json(result);
  } catch (err) {
    console.error("Export error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /health  — quick liveness + DB check
router.get("/health", async (req, res) => {
  try {
    const dbOk = await db.ping();
    res.json({ status: "ok", db: dbOk ? "connected" : "error", ts: new Date() });
  } catch (err) {
    res.status(500).json({ status: "error", db: err.message });
  }
});

module.exports = router;
