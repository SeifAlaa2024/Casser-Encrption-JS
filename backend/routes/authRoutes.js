/**
 * authRoutes.js
 * -------------
 * Routes for user authentication.
 * Attaches express-validator rules before each controller function.
 */

const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { register, login } = require('../controllers/authController');

/**
 * POST /api/register
 * Validates that username and password are non-empty strings.
 * Minimum password length of 6 characters enforced here.
 */
router.post(
  '/register',
  [
    body('username')
      .trim()
      .notEmpty()
      .withMessage('Username is required.')
      .isLength({ min: 3 })
      .withMessage('Username must be at least 3 characters.'),

    body('password')
      .notEmpty()
      .withMessage('Password is required.')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters.'),
  ],
  register
);

/**
 * POST /api/login
 * Validates that both fields are present.
 */
router.post(
  '/login',
  [
    body('username').trim().notEmpty().withMessage('Username is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  login
);

module.exports = router;
