const { body, param, validationResult } = require('express-validator');

// Handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: errors.array().map(error => ({
        field: error.path,
        message: error.msg,
        value: error.value
      }))
    });
  }
  next();
};

// Auth validation rules
const registerValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
];

const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
];

// Chat room validation rules
const createChatRoomValidation = [
  body('participants')
    .isArray({ min: 1, max: 5 })
    .withMessage('Participants must be an array with 1-5 objects'),

  body('participants.*.email')
    .isEmail()
    .withMessage('Each participant must have a valid email'),

  body('participants.*.name')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Fake name must be less than 50 characters'),

  body('participants.*.option')
    .optional()
    .toLowerCase()
    .isIn(['admin', 'member', 'sub-admin', 'client', 'manager', 'employee'])
    .withMessage('Invalid role option'),

  body('title')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Room title must be less than 100 characters'),
];


// Message validation rules
const sendMessageValidation = [
  param('roomId')
    .isUUID()
    .withMessage('Invalid room ID'),
  body('content')
    .trim()
    .notEmpty()
    .isLength({ max: 1000 })
    .withMessage('Message content is required and must be less than 1000 characters'),
  body('messageType')
    .optional()
    .isIn(['text', 'image', 'file'])
    .withMessage('Invalid message type'),
];

// UUID parameter validation
const uuidParamValidation = (paramName) => [
  param(paramName)
    .isUUID()
    .withMessage(`Invalid ${paramName}`)
];

module.exports = {
  handleValidationErrors,
  registerValidation,
  loginValidation,
  createChatRoomValidation,
  sendMessageValidation,
  uuidParamValidation,
};