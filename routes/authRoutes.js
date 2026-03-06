const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authenticateToken = require('../middleware/authMiddleware');

// Public Routes
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/refresh', authController.refresh);

router.post('/logout', authController.logout);
router.get('/verify-token', authController.verifyToken);
// Protected Routes
router.get('/profile', authenticateToken, authController.getProfile);

module.exports = router;