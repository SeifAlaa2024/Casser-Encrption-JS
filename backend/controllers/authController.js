/**
 * authController.js
 * -----------------
 * Handles user registration and login.
 *
 * Registration:
 *   - Validates input
 *   - Hashes the password using bcryptjs (salt rounds = 10)
 *   - Stores username + password_hash in the Users table
 *
 * Login:
 *   - Finds user by username
 *   - Compares the provided password with the stored bcrypt hash
 *   - On success, signs and returns a JWT token
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const db = require('../db/database');

const SALT_ROUNDS = 10;

/**
 * POST /api/register
 * Registers a new user with a hashed password.
 */
async function register(req, res) {
  // 1. Check for validation errors from express-validator middleware
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array(),
    });
  }

  const { username, password } = req.body;

  try {
    // 2. Check if username already exists
    const existingUser = db
      .prepare('SELECT id FROM Users WHERE username = ?')
      .get(username);

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Username already taken. Please choose another.',
      });
    }

    // 3. Hash the password using bcrypt.
    //    bcrypt.hash() generates a salt internally and applies it.
    //    SALT_ROUNDS=10 means 2^10 = 1024 hashing iterations (secure default).
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // 4. Insert new user into the database — ONLY store the hash, never the plaintext
    const stmt = db.prepare(
      'INSERT INTO Users (username, password_hash) VALUES (?, ?)'
    );
    const result = stmt.run(username, passwordHash);

    return res.status(201).json({
      success: true,
      message: 'User registered successfully.',
      userId: result.lastInsertRowid,
    });
  } catch (err) {
    console.error('[Auth] Register error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error during registration.',
    });
  }
}

/**
 * POST /api/login
 * Authenticates a user and returns a JWT token on success.
 */
async function login(req, res) {
  // 1. Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array(),
    });
  }

  const { username, password } = req.body;

  try {
    // 2. Look up the user by username
    const user = db
      .prepare('SELECT * FROM Users WHERE username = ?')
      .get(username);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password.',
      });
    }

    // 3. Compare the provided plaintext password with the stored bcrypt hash.
    //    bcrypt.compare() extracts the salt from the hash and re-hashes the
    //    input, then compares — it never stores or exposes the plaintext.
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password.',
      });
    }

    // 4. Issue a JWT token containing userId and username.
    //    Token expires in 24 hours.
    const token = jwt.sign(
      { userId: user.id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        username: user.username,
      },
    });
  } catch (err) {
    console.error('[Auth] Login error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error during login.',
    });
  }
}

module.exports = { register, login };
