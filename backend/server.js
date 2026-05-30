/**
 * server.js
 * ---------
 * Application entry point.
 * Creates the HTTP server, initializes the database, and starts listening.
 */

// Initialize database FIRST before importing the app
// (ensures tables exist before any routes are evaluated)
require('./db/database');

const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║       🔐 Secure Messaging Server             ║');
  console.log(`║  Running at: http://localhost:${PORT}           ║`);
  console.log('║  Press Ctrl+C to stop                        ║');
  console.log('╚══════════════════════════════════════════════╝');
  console.log('');
});
