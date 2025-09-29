const express = require('express');
const { authController } = require('../controllers');
const { 
  auth, 
  registerValidation, 
  loginValidation, 
  handleValidationErrors 
} = require('../middleware');

const router = express.Router();

// Public routes
router.post('/register', 
  registerValidation, 
  handleValidationErrors, 
  authController.register
);

router.post('/login', 
  loginValidation, 
  handleValidationErrors, 
  authController.login
);

// Protected routes
router.post('/logout', auth, authController.logout);
router.get('/profile', auth, authController.getProfile);
router.put('/profile', auth, authController.updateProfile);

module.exports = router;