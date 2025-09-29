const jwt = require('jsonwebtoken');
const { User, ChatParticipant, Message } = require('../models');

// Store user socket connections
const userSocketMap = new Map();

const socketHandlers = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findByPk(decoded.userId, {
        attributes: { exclude: ['password'] }
      });

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user.id;
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', async (socket) => {
    console.log(`User ${socket.user.name} connected: ${socket.id}`);

    // Store user socket mapping
    userSocketMap.set(socket.userId, socket.id);

    // Update user online status
    await User.update(
      { is_online: true, last_seen: new Date() },
      { where: { id: socket.userId } }
    );

    // Join user to their chat rooms
    const userChatRooms = await ChatParticipant.findAll({
      where: { user_id: socket.userId },
      attributes: ['chat_room_id']
    });

    userChatRooms.forEach(participant => {
      socket.join(participant.chat_room_id);
    });

    // Notify other users that this user is online
    socket.broadcast.emit('user_online', {
      userId: socket.userId,
      name: socket.user.name,
      timestamp: new Date()
    });

   socket.on('join_room', async (incoming) => {
    try {
      // if the client sent `{ roomId: 'uuid' }`, pull out the string
      const roomId = typeof incoming === 'object' && incoming.roomId 
        ? incoming.roomId 
        : incoming;

      console.log('roomId: -', roomId);

      const participant = await ChatParticipant.findOne({
        where: {
          chat_room_id: roomId,
          user_id: socket.userId
        }
      });

      if (participant) {
        socket.join(roomId);
        socket.emit('joined_room', { roomId });

        socket.to(roomId).emit('user_joined_room', {
          userId: socket.userId,
          name: socket.user.name,
          roomId,
          timestamp: new Date()
        });
      } else {
        socket.emit('error', { message: 'Not authorized to join this room' });
      }
    } catch (error) {
      console.error('Join room error:', error);
      socket.emit('error', { message: 'Failed to join room' });
    }
  });


    // Handle leaving a room
    socket.on('leave_room', (roomId) => {
      socket.leave(roomId);
      socket.to(roomId).emit('user_left_room', {
        userId: socket.userId,
        name: socket.user.name,
        roomId,
        timestamp: new Date()
      });
    });

    // Handle sending messages
    socket.on('send_message', async (data) => {
      try {
        const { roomId, content, messageType = 'text', replyToId } = data;

        console.log("checking send_message data: ", data);
        

        // Verify user is participant
        const participant = await ChatParticipant.findOne({
          where: {
            chat_room_id: roomId,
            user_id: socket.userId
          }
        });

        if (!participant) {
          socket.emit('error', { message: 'Not authorized to send messages in this room' });
          return;
        }

        // Create message in database
        const message = await Message.create({
          chat_room_id: roomId,
          sender_id: socket.userId,
          content,
          message_type: messageType,
          reply_to_id: replyToId || null,
        });

        // Get complete message data
        const completeMessage = await Message.findByPk(message.id, {
          include: [
            {
              model: User,
              as: 'sender',
              attributes: ['id', 'name', 'email', 'avatar']
            },
            {
              model: Message,
              as: 'replyTo',
              attributes: ['id', 'content'],
              include: [
                {
                  model: User,
                  as: 'sender',
                  attributes: ['id', 'name']
                }
              ]
            }
          ]
        });

        // Broadcast message to all users in the room
        io.to(roomId).emit('new_message', completeMessage);

      } catch (error) {
        console.error('Send message error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle typing indicators
    socket.on('typing_start', (data) => {
      socket.to(data.roomId).emit('user_typing', {
        userId: socket.userId,
        name: socket.user.name,
        roomId: data.roomId,
        timestamp: new Date()
      });
    });

    socket.on('typing_stop', (data) => {
      socket.to(data.roomId).emit('user_stop_typing', {
        userId: socket.userId,
        name: socket.user.name,
        roomId: data.roomId,
        timestamp: new Date()
      });
    });

    // all message fetch
    socket.on("load_messages", async ({ roomId }) => {
      const messages = await Message.findAll({
        where: { chat_room_id: roomId },
        include: [{ model: User, as: "sender", attributes: ["id", "name", "avatar"] }],
        order: [["createdAt", "ASC"]],
      });
      socket.emit("messages", messages);
    });

    // Handle read receipts
    socket.on('mark_messages_read', async (data) => {
      try {
        const { roomId } = data;
        
        // Update last read timestamp
        await ChatParticipant.update(
          { last_read_at: new Date() },
          {
            where: {
              chat_room_id: roomId,
              user_id: socket.userId
            }
          }
        );

        // Notify other participants
        socket.to(roomId).emit('messages_read', {
          userId: socket.userId,
          roomId,
          timestamp: new Date()
        });

      } catch (error) {
        console.error('Mark messages read error:', error);
      }
    });

    // Handle disconnection
    socket.on('disconnect', async () => {
      console.log(`User ${socket.user.name} disconnected: ${socket.id}`);

      // Remove user from socket mapping
      userSocketMap.delete(socket.userId);

      // Update user offline status
      await User.update(
        { is_online: false, last_seen: new Date() },
        { where: { id: socket.userId } }
      );

      // Notify other users that this user is offline
      socket.broadcast.emit('user_offline', {
        userId: socket.userId,
        name: socket.user.name,
        timestamp: new Date()
      });
    });

    // Handle errors
    socket.on('error', (error) => {
      console.error('Socket error:', error);
      socket.emit('error', { message: 'Socket error occurred' });
    });
  });

  // Function to get online users
  io.getOnlineUsers = () => {
    return Array.from(userSocketMap.keys());
  };

  // Function to send message to specific user
  io.sendToUser = (userId, event, data) => {
    const socketId = userSocketMap.get(userId);
    if (socketId) {
      io.to(socketId).emit(event, data);
    }
  };
};

module.exports = socketHandlers;