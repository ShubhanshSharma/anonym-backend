const express = require('express');
const authRoutes = require('./auth');
const chatRoutes = require('./chat');

const router = express.Router();

// Route definitions
router.use('/auth', authRoutes);
router.use('/chat', chatRoutes);

// API info endpoint
router.get('/', (req, res) => {
  res.json({
    message: 'Chat App API',
    version: '1.0.0',
    endpoints: {
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        logout: 'POST /api/auth/logout',
        profile: 'GET /api/auth/profile',
        updateProfile: 'PUT /api/auth/profile',
      },
      chat: {
        createRoom: 'POST /api/chat/rooms',
        getRooms: 'GET /api/chat/rooms',
        getRoomById: 'GET /api/chat/rooms/:roomId',
        getMessages: 'GET /api/chat/rooms/:roomId/messages',
        sendMessage: 'POST /api/chat/rooms/:roomId/messages',
      }
    }
  });
});

module.exports = router;