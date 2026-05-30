/**
 * authMiddleware.js
 * -----------------
 * JWT authentication middleware.
 * Protects routes by validating the Bearer token in the Authorization header.
 * Attaches the decoded user payload to req.user for downstream handlers.
 */

const jwt = require('jsonwebtoken');

/**
 * Middleware: authenticateToken
 * Reads and verifies the JWT from the Authorization header.
 * If valid, attaches the decoded payload to req.user and calls next().
 * If invalid or missing, returns a 401 or 403 response.
 */
function authenticateToken(req, res, next) {
  // Extract the Authorization header value
  const authHeader = req.headers['authorization'];

  // Header format: "Bearer <token>"
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. No token provided.',
    });
  }

  try {
    // Verify the token using the JWT secret from environment variables
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach the decoded payload { userId, username } to the request object
    req.user = decoded;

    // Proceed to the next middleware or route handler
    next();
  } catch (err) {
    return res.status(403).json({
      success: false,
      message: 'Invalid or expired token.',
    });
  }
}

module.exports = { authenticateToken };
