const express = require("express");
const { Pool } = require("pg");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const app = express();

// Middleware to parse JSON and serve static files
app.use(express.json());
app.use(express.static("."));

// PostgreSQL connection pool configuration
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/bread_db"
});

// Automatically initialize the database table on startup
const initializeDatabase = async () => {
  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;
  try {
    await pool.query(createTableQuery);
    console.log("PostgreSQL: users table is ready.");
  } catch (err) {
    console.error("PostgreSQL connection / table initialization failed:", err.message);
    console.log("Please ensure PostgreSQL is running and your DATABASE_URL in .env is correct.");
  }
};

initializeDatabase();

// --- API Endpoints ---

// 1. Sign Up Endpoint
app.post("/api/signup", async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, error: "All fields are required." });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ success: false, error: "Please enter a valid email address." });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    // Check if user already exists
    const userCheck = await pool.query("SELECT id FROM users WHERE email = $1", [normalizedEmail]);
    if (userCheck.rows.length > 0) {
      return res.status(400).json({ success: false, error: "An account with this email already exists." });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert new user
    await pool.query(
      "INSERT INTO users (name, email, password) VALUES ($1, $2, $3)",
      [name.trim(), normalizedEmail, hashedPassword]
    );

    // Prepare session user info
    const sessionUser = {
      name: name.trim(),
      email: normalizedEmail,
      picture: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(normalizedEmail)}`
    };

    return res.json({ success: true, user: sessionUser });
  } catch (err) {
    console.error("Signup error:", err);
    return res.status(500).json({ success: false, error: "Internal server error during registration." });
  }
});

// 2. Sign In Endpoint
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, error: "All fields are required." });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    // Retrieve user from DB
    const userResult = await pool.query("SELECT name, email, password FROM users WHERE email = $1", [normalizedEmail]);
    if (userResult.rows.length === 0) {
      return res.status(400).json({ success: false, error: "This email has not signed up yet. Please sign up first." });
    }

    const user = userResult.rows[0];

    // Compare passwords
    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(400).json({ success: false, error: "Incorrect password. Please try again." });
    }

    // Prepare session user info
    const sessionUser = {
      name: user.name,
      email: user.email,
      picture: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(user.email)}`
    };

    return res.json({ success: true, user: sessionUser });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ success: false, error: "Internal server error during login." });
  }
});

// 3. Google Sign-In Verification Endpoint
app.post("/api/google-login", async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ success: false, error: "Email is required." });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    // Retrieve user from DB to verify registration
    const userResult = await pool.query("SELECT name, email FROM users WHERE email = $1", [normalizedEmail]);
    if (userResult.rows.length === 0) {
      return res.status(400).json({ success: false, error: "This Google account has not signed up yet. Please sign up first." });
    }

    const user = userResult.rows[0];

    // Return successfully authenticated user info
    const sessionUser = {
      name: user.name,
      email: user.email,
      picture: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(user.email)}`
    };

    return res.json({ success: true, user: sessionUser });
  } catch (err) {
    console.error("Google login error:", err);
    return res.status(500).json({ success: false, error: "Internal server error during Google validation." });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
