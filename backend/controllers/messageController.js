/**
 * messageController.js
 * --------------------
 * Handles sending and receiving encrypted messages.
 *
 * Send:
 *   - Takes plaintext message + shift from request body
 *   - Encrypts with Caesar Cipher before storing
 *   - Stores ciphertext, encryption_type="caesar", and shift value
 *
 * Receive:
 *   - Fetches messages where receiver_id = current user
 *   - Decrypts each message using stored shift value before returning
 *
 * Users List:
 *   - Returns all users EXCEPT the currently logged-in user
 *     (so you can't message yourself from the dropdown)
 */

const { validationResult } = require('express-validator');
const db = require('../db/database');
const { encrypt, decrypt } = require('../encryption/caesar');

/**
 * POST /api/send-message
 * Encrypts and stores a message from the authenticated user.
 * Requires JWT (req.user is set by authMiddleware).
 */
function sendMessage(req, res) {
  // 1. Validate inputs
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array(),
    });
  }

  const { receiverUsername, message, shift } = req.body;
  const senderId = req.user.userId;

  // Use the provided shift, or fall back to the default from .env
  const shiftValue = parseInt(shift, 10) || parseInt(process.env.SHIFT_KEY, 10) || 3;

  try {
    // 2. Resolve receiver username to a user ID
    const receiver = db
      .prepare('SELECT id FROM Users WHERE username = ?')
      .get(receiverUsername);

    if (!receiver) {
      return res.status(404).json({
        success: false,
        message: `User "${receiverUsername}" not found.`,
      });
    }

    // 3. Encrypt the plaintext message using Caesar Cipher BEFORE storing.
    //    The database will NEVER contain plain text messages.
    const ciphertext = encrypt(message, shiftValue);

    // 4. Insert the encrypted message into the database
    const stmt = db.prepare(`
      INSERT INTO Messages (sender_id, receiver_id, ciphertext, encryption_type, shift)
      VALUES (?, ?, ?, 'caesar', ?)
    `);
    const result = stmt.run(senderId, receiver.id, ciphertext, shiftValue);

    return res.status(201).json({
      success: true,
      message: 'Message sent successfully.',
      messageId: result.lastInsertRowid,
      debug: {
        original: message,
        ciphertext,
        shift: shiftValue,
      },
    });
  } catch (err) {
    console.error('[Messages] Send error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while sending message.',
    });
  }
}

/**
 * GET /api/messages
 * Returns all messages received by the authenticated user.
 * Each message is decrypted before being sent to the client.
 * Requires JWT (req.user is set by authMiddleware).
 */
function getMessages(req, res) {
  const receiverId = req.user.userId;

  try {
    // 1. Fetch all messages for the current user, joining with Users to get sender name
    const messages = db
      .prepare(`
        SELECT
          m.id,
          m.ciphertext,
          m.encryption_type,
          m.shift,
          m.timestamp,
          u.username AS sender_username
        FROM Messages m
        JOIN Users u ON m.sender_id = u.id
        WHERE m.receiver_id = ?
        ORDER BY m.timestamp DESC
      `)
      .all(receiverId);

    // 2. Decrypt each message using the shift value stored with it.
    //    The API returns both ciphertext (what was stored) and plaintext (decrypted).
    const decryptedMessages = messages.map((msg) => ({
      id: msg.id,
      sender: msg.sender_username,
      ciphertext: msg.ciphertext,
      plaintext: decrypt(msg.ciphertext, msg.shift),
      encryption_type: msg.encryption_type,
      shift: msg.shift,
      timestamp: msg.timestamp,
    }));

    return res.status(200).json({
      success: true,
      count: decryptedMessages.length,
      messages: decryptedMessages,
    });
  } catch (err) {
    console.error('[Messages] Fetch error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while fetching messages.',
    });
  }
}

/**
 * GET /api/users
 * Returns all registered users EXCEPT the currently authenticated user.
 * Used by the frontend to populate the recipient dropdown.
 */
function getUsers(req, res) {
  const currentUserId = req.user.userId;

  try {
    const users = db
      .prepare('SELECT id, username, created_at FROM Users WHERE id != ?')
      .all(currentUserId);

    return res.status(200).json({
      success: true,
      users,
    });
  } catch (err) {
    console.error('[Users] Fetch error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while fetching users.',
    });
  }
}

module.exports = { sendMessage, getMessages, getUsers };
