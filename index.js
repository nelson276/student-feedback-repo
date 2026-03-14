// ─────────────────────────────────────────────────────────────
//  index.js  —  Entry point for the Student Feedback app
//
//  TEACHING NOTES:
//  • dotenv loads .env on local dev; on EC2 the vars are set
//    via `export VAR=value` before starting the process, or
//    stored in a .env file in the project root.
//  • The DB migration runs ONCE on startup — no manual SQL.
//  • PM2 will restart this process if it crashes on EC2.
// ─────────────────────────────────────────────────────────────

require("dotenv").config();

const express = require("express");
const path    = require("path");
const db      = require("./db");
const routes  = require("./routes/feedback");

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// ── Routes ────────────────────────────────────────────────────
app.use("/api", routes);

// Health check at root level too
app.get("/health", (req, res) => res.redirect("/api/health"));

// ── Start server after DB is ready ───────────────────────────
(async () => {
  try {
    await db.createTableIfNotExists();   // auto-migrate on startup
    app.listen(PORT, () => {
      console.log(`✅  Student Feedback app is running on port ${PORT}
      `);
    });
  } catch (err) {
    console.error("❌  Startup failed:", err.message);
    process.exit(1);
  }
})();
