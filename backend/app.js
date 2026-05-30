/**
 * app.js
 * ------
 * Express application factory.
 * Configures middleware, mounts routes, and sets up error handling.
 * Separated from server.js to allow easier testing.
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

// Load environment variables from .env
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const authRoutes = require('./routes/authRoutes');
const messageRoutes = require('./routes/messageRoutes');

const app = express();

// ─── Middleware ────────────────────────────────────────────────────────────────

/**
 * CORS: Allow the frontend (served from the same origin or a dev server)
 * to communicate with the API.
 */
app.use(cors());

/**
 * JSON body parser: parses incoming request bodies as JSON.
 * Applies to all routes.
 */
app.use(express.json());

/**
 * URL-encoded body parser: handles form submissions.
 */
app.use(express.urlencoded({ extended: true }));

/**
 * Static file serving: serves all files inside /frontend
 * as static assets at the root URL (e.g. GET / → frontend/index.html)
 */
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ─── API Routes ───────────────────────────────────────────────────────────────

// Auth routes: /api/register, /api/login
app.use('/api', authRoutes);

// Message + user routes: /api/send-message, /api/messages, /api/users
app.use('/api', messageRoutes);

// ─── Health Check ─────────────────────────────────────────────────────────────

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Secure Messaging API is running.',
    timestamp: new Date().toISOString(),
  });
});

// ─── Frontend Fallback ────────────────────────────────────────────────────────

/**
 * For any route not matched by the API, serve the frontend's index.html.
 * This allows client-side navigation to work correctly.
 */
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// ─── Global Error Handler ─────────────────────────────────────────────────────

app.use((err, req, res, next) => {
  console.error('[App] Unhandled error:', err.message);
  res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred.',
  });
});

module.exports = app;
