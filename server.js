const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const bcrypt = require("bcryptjs");
require("dotenv").config();

const app = express();

// Middleware to parse JSON and serve static files
app.use(express.json());
app.use(express.static("."));

// Initialize SQLite database connection
const db = new sqlite3.Database("./database.sqlite", (err) => {
  if (err) {
    console.error("Failed to connect to SQLite database:", err.message);
  } else {
    console.log("SQLite: Connected to database.sqlite.");
  }
});

// Promise-based wrappers for SQLite operations to enable async/await
const dbRun = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(query, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
};

const dbGet = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(query, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

// Automatically initialize the database table on startup
const initializeDatabase = async () => {
  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;
  try {
    await dbRun(createTableQuery);
    console.log("SQLite: users table is ready.");
  } catch (err) {
    console.error("SQLite initialization failed:", err.message);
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
    const existingUser = await dbGet("SELECT id FROM users WHERE email = ?", [normalizedEmail]);
    if (existingUser) {
      return res.status(400).json({ success: false, error: "An account with this email already exists." });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert new user
    await dbRun(
      "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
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
    const user = await dbGet("SELECT name, email, password FROM users WHERE email = ?", [normalizedEmail]);
    if (!user) {
      return res.status(400).json({ success: false, error: "This email has not signed up yet. Please sign up first." });
    }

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
    const user = await dbGet("SELECT name, email FROM users WHERE email = ?", [normalizedEmail]);
    if (!user) {
      return res.status(400).json({ success: false, error: "This Google account has not signed up yet. Please sign up first." });
    }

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
