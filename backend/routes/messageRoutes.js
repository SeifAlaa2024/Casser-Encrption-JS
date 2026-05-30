/**
 * messageRoutes.js
 * ----------------
 * Routes for sending and retrieving encrypted messages.
 * All routes require JWT authentication via authMiddleware.
 */

const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { authenticateToken } = require('../middleware/authMiddleware');
const { sendMessage, getMessages, getUsers } = require('../controllers/messageController');

/**
 * POST /api/send-message
 * Requires: JWT token in Authorization header
 * Body: { receiverUsername, message, shift }
 */
router.post(
  '/send-message',
  authenticateToken,
  [
    body('receiverUsername')
      .trim()
      .notEmpty()
      .withMessage('Receiver username is required.'),

    body('message')
      .trim()
      .notEmpty()
      .withMessage('Message content cannot be empty.')
      .isLength({ max: 2000 })
      .withMessage('Message cannot exceed 2000 characters.'),

    body('shift')
      .optional()
      .isInt({ min: 1, max: 25 })
      .withMessage('Shift must be an integer between 1 and 25.'),
  ],
  sendMessage
);

/**
 * GET /api/messages
 * Returns decrypted messages for the authenticated user.
 * Requires: JWT token in Authorization header
 */
router.get('/messages', authenticateToken, getMessages);

/**
 * GET /api/users
 * Returns all users except the current authenticated user.
 * Requires: JWT token in Authorization header
 */
router.get('/users', authenticateToken, getUsers);

module.exports = router;
