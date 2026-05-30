/**
 * database.js
 * -----------
 * Initializes the SQLite database using better-sqlite3.
 * Creates the Users and Messages tables if they don't already exist.
 */

const Database = require('better-sqlite3');
const path = require('path');

// Resolve the database file path relative to this file
const DB_PATH = path.join(__dirname, '..', '..', 'messaging.db');

// Open (or create) the SQLite database file
const db = new Database(DB_PATH);

/**
 * Enable WAL (Write-Ahead Logging) mode for better performance
 * with concurrent reads and writes.
 */
db.pragma('journal_mode = WAL');

/**
 * Create the Users table.
 * - id: auto-incremented primary key
 * - username: unique, required
 * - password_hash: bcrypt hash of the password (never plain text)
 * - created_at: auto-set to current time
 */
db.exec(`
  CREATE TABLE IF NOT EXISTS Users (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    username        TEXT UNIQUE NOT NULL,
    password_hash   TEXT NOT NULL,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

/**
 * Create the Messages table.
 * - sender_id / receiver_id: foreign keys to Users.id
 * - ciphertext: the Caesar-encrypted message (never plain text stored)
 * - encryption_type: always "caesar" for this project
 * - shift: the Caesar shift value used to encrypt this message
 * - timestamp: auto-set to current time
 */
db.exec(`
  CREATE TABLE IF NOT EXISTS Messages (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id       INTEGER NOT NULL,
    receiver_id     INTEGER NOT NULL,
    ciphertext      TEXT NOT NULL,
    encryption_type TEXT NOT NULL DEFAULT 'caesar',
    shift           INTEGER NOT NULL,
    timestamp       DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id)   REFERENCES Users(id),
    FOREIGN KEY (receiver_id) REFERENCES Users(id)
  )
`);

console.log('[DB] SQLite database initialized at:', DB_PATH);

module.exports = db;
