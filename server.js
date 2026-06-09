const express = require("express");
const fs = require("fs").promises;
const path = require("path");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const app = express();

// Middleware to parse JSON and serve static files
app.use(express.json());
app.use(express.static("."));

// Path to our pure JavaScript JSON database file
const USERS_FILE = path.join(__dirname, "users.json");

// Memory cache of users
let users = [];

// Helper to load users from users.json on startup
const loadDatabase = async () => {
  try {
    const data = await fs.readFile(USERS_FILE, "utf8");
    users = JSON.parse(data);
    console.log(`JSON Database: Loaded ${users.length} users successfully.`);
  } catch (err) {
    if (err.code === "ENOENT") {
      // If the file doesn't exist, create it with an empty array
      users = [];
      await saveDatabase();
      console.log("JSON Database: Created new users.json database file.");
    } else {
      console.error("JSON Database: Failed to read users.json file:", err.message);
    }
  }
};

// Helper to save users to users.json
const saveDatabase = async () => {
  try {
    await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), "utf8");
  } catch (err) {
    console.error("JSON Database: Failed to write users.json file:", err.message);
  }
};

// Initialize database
loadDatabase();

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
    // Reload database to catch any concurrent changes from other processes
    await loadDatabase();

    // Check if user already exists
    const existingUser = users.find(u => u.email === normalizedEmail);
    if (existingUser) {
      return res.status(400).json({ success: false, error: "An account with this email already exists." });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Save new user
    users.push({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword
    });
    await saveDatabase();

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
    await loadDatabase();

    // Retrieve user from database memory cache
    const user = users.find(u => u.email === normalizedEmail);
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
    await loadDatabase();

    // Retrieve user from DB to verify registration
    const user = users.find(u => u.email === normalizedEmail);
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
