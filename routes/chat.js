const express = require('express');
const { chatController } = require('../controllers');
const { 
  auth, 
  createChatRoomValidation,
  sendMessageValidation,
  uuidParamValidation,
  handleValidationErrors 
} = require('../middleware');

const router = express.Router();

// All chat routes are protected
router.use(auth);

// Chat room routes
router.post('/rooms', 
  createChatRoomValidation, 
  handleValidationErrors, 
  chatController.createChatRoom
);

router.get('/rooms', chatController.getMyChatRooms);

router.get('/rooms/:roomId', 
  uuidParamValidation('roomId'), 
  handleValidationErrors, 
  chatController.getChatRoomById
);

router.get('/rooms/:roomId/messages', 
  uuidParamValidation('roomId'), 
  handleValidationErrors, 
  chatController.getChatMessages
);

router.post('/rooms/:roomId/messages', 
  sendMessageValidation, 
  handleValidationErrors, 
  chatController.sendMessage
);

module.exports = router;