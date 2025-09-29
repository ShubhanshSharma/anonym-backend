const { Op } = require('sequelize');
const { User, ChatRoom, ChatParticipant, Message } = require('../models');
const { successResponse, errorResponse, paginatedResponse } = require('../utils');

// Create a new chat room
// Create a new chat room
const createChatRoom = async (req, res) => {
  try {
    const { title, participants, description } = req.body;
    const creatorId = req.user.id;

    // Extract emails from participants payload
    const participantEmails = participants.map(p => p.email);

    console.log('\n\n till here \n\n');

    // Check if all participants exist in DB
    const users = await User.findAll({
      where: {
        email: {
          [Op.in]: participantEmails
        }
      },
      attributes: ['id', 'email']
    });

    if (users.length !== participants.length) {
      const foundEmails = users.map(user => user.email);
      const notFoundEmails = participantEmails.filter(email => !foundEmails.includes(email));
      return errorResponse(res, `Users not found: ${notFoundEmails.join(', ')}`, 400);
    }

    // Create chat room
    const chatRoom = await ChatRoom.create({
      name: title || null,
      description: description || null,
      is_group: participants.length > 1,
      created_by: creatorId,
      last_message_at: new Date(),
    });

    // Add creator as participant with admin role (fakeName optional in payload)
    const creatorPayload = participants.find(p => p.email === req.user.email); // if creator is in payload
    await ChatParticipant.create({
      chat_room_id: chatRoom.id,
      user_id: creatorId,
      role: 'admin',
      fakeName: creatorPayload?.name || null,
    });


    // Map participant data from request to matched users
    const participantData = users
      .filter(user => user.id !== creatorId) // exclude creator
      .map(user => {
        const participantPayload = participants.find(p => p.email === user.email);
        return {
          chat_room_id: chatRoom.id,
          user_id: user.id,
          role: (participantPayload.option || 'member').toLowerCase(), // normalize role
          fakeName: participantPayload?.name || null, // 👈 add fakeName
        };
      });

    if (participantData.length > 0) {
      await ChatParticipant.bulkCreate(participantData);
    }

    // Get complete chat room data
    const completeChatRoom = await getChatRoomWithDetails(chatRoom.id);

    return successResponse(res, { chatRoom: completeChatRoom }, 'Chat room created successfully', 201);

  } catch (error) {
    console.error('Create chat room error:', error);
    return errorResponse(res, 'Failed to create chat room', 500);
  }
};



// Get user's chat rooms
const getMyChatRooms = async (req, res) => {
  try {
    const userId = req.user.id;
    if (!userId) return errorResponse(res, 'User Undefined', 400);

    const chatRooms = await ChatRoom.findAll({
      include: [
        {
          model: ChatParticipant,
          as: 'participants',
          required: true,
          where: { user_id: userId }, // ensures this user is part of the room
          attributes: [] // don’t expose this — just for filtering
        },
        {
          model: ChatParticipant,
          as: 'all_participants',
          include: [
            {
              model: User,
              as: 'user',
              attributes: ['id', 'is_online', 'name'] // still minimal
            }
          ],
          attributes: ['user_id', 'fake_name', 'role'] // include role too
        },
        {
          model: Message,
          as: 'messages',
          limit: 1,
          order: [['created_at', 'DESC']],
          include: [
            {
              model: User,
              as: 'sender',
              attributes: ['id'] // no name/avatar
            }
          ]
        }
      ],
      order: [['last_message_at', 'DESC']],
    });

    const formattedChatRooms = chatRooms.map(room => {
      const lastMessage = room.messages[0] || null;

      // normalize Sequelize instances -> plain objects
     const participants = room.all_participants.map(rawP => {
      const p = rawP.toJSON ? rawP.toJSON() : rawP;

      // If admin → use real name instead of fake_name
      let displayName = p.fake_name && p.fake_name.trim() ? p.fake_name : 'Unknown';
      if (p.role === 'admin' && p.user?.name) {
        displayName = p.user.name;
      }
      console.log("\n\n\n\n real name:- ", p.user.name);

      return {
        id: p.user?.id || p.user_id,
        is_online: p.user?.is_online ?? false,
        name: displayName,
        role: p.role || null,
      };
    });


      // for 1:1 chats, use the other participant’s fake_name
      const otherRaw = room.all_participants.find(rawP => {
        const p = rawP.toJSON ? rawP.toJSON() : rawP;
        return p.user_id !== userId;
      });
      let privateName = 'Unknown User';
      if (otherRaw) {
        const p = otherRaw.toJSON ? otherRaw.toJSON() : otherRaw;
        privateName = p.fake_name && p.fake_name.trim() ? p.fake_name : 'Unknown User';
      }

      return {
        id: room.id,
        name: room.is_group ? room.name : privateName,
        description: room.description,
        is_group: room.is_group,
        created_at: room.created_at,
        last_message_at: room.last_message_at,
        participants, // now includes requester + role
        last_message: lastMessage
          ? {
              id: lastMessage.id,
              content: lastMessage.content,
              sender: lastMessage.sender ? { id: lastMessage.sender.id } : null,
              created_at: lastMessage.created_at,
            }
          : null,
      };
    });

    return successResponse(res, { chatRooms: formattedChatRooms }, 'Chat rooms retrieved successfully');
  } catch (error) {
    console.error('Get my chat rooms error:', error);
    return errorResponse(res, 'Failed to get chat rooms', 500);
  }
};




// Get chat room by ID
const getChatRoomById = async (req, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user.id;

    // Check if user is participant
    const participant = await ChatParticipant.findOne({
      where: {
        chat_room_id: roomId,
        user_id: userId,
      }
    });

    if (!participant) {
      return errorResponse(res, 'You are not a participant in this chat room', 403);
    }

    const chatRoom = await getChatRoomWithDetails(roomId);
    
    if (!chatRoom) {
      return errorResponse(res, 'Chat room not found', 404);
    }

    return successResponse(res, { chatRoom }, 'Chat room retrieved successfully');

  } catch (error) {
    console.error('Get chat room error:', error);
    return errorResponse(res, 'Failed to get chat room', 500);
  }
};

// Get messages from a chat room
const getChatMessages = async (req, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const offset = (page - 1) * limit;

    // Check if user is participant
    const participant = await ChatParticipant.findOne({
      where: {
        chat_room_id: roomId,
        user_id: userId,
      }
    });

    if (!participant) {
      return errorResponse(res, 'You are not a participant in this chat room', 403);
    }

    // Get messages with pagination
    const { count, rows: messages } = await Message.findAndCountAll({
      where: {
        chat_room_id: roomId,
        is_deleted: false,
      },
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'avatar', 'name'], // ✅ include real name
          include: [
            {
              model: ChatParticipant,
              as: 'chatParticipants',
              attributes: ['fake_name', 'role'], // ✅ include role too
              required: false,
              where: { chat_room_id: roomId }
            }
          ]
        },
        {
          model: Message,
          as: 'replyTo',
          attributes: ['id', 'content'],
          include: [
            {
              model: User,
              as: 'sender',
              attributes: ['id', 'avatar', 'name'], // ✅ include real name
              include: [
                {
                  model: ChatParticipant,
                  as: 'chatParticipants',
                  attributes: ['fake_name', 'role'], // ✅ include role too
                  required: false,
                  where: { chat_room_id: roomId }
                }
              ]
            }
          ]
        }
      ],
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });

    // Reverse messages to show oldest first
    const reversedMessages = messages.reverse();

    // ✅ Transform response: if admin, replace fake_name with real name
    const transformedMessages = reversedMessages.map(msg => {
      const plainMsg = msg.toJSON ? msg.toJSON() : msg;

      // Handle sender
      if (plainMsg.sender?.chatParticipants?.[0]) {
        const senderParticipant = plainMsg.sender.chatParticipants[0];
        if (senderParticipant.role === 'admin' && plainMsg.sender.name) {
          senderParticipant.fake_name = plainMsg.sender.name;
        }
      }

      // Handle replyTo sender
      if (plainMsg.replyTo?.sender?.chatParticipants?.[0]) {
        const replyParticipant = plainMsg.replyTo.sender.chatParticipants[0];
        if (replyParticipant.role === 'admin' && plainMsg.replyTo.sender.name) {
          replyParticipant.fake_name = plainMsg.replyTo.sender.name;
        }
      }

      return plainMsg;
    });

    return paginatedResponse(res, transformedMessages, count, page, limit, 'Messages retrieved successfully');

  } catch (error) {
    console.error('Get chat messages error:', error);
    return errorResponse(res, 'Failed to get messages', 500);
  }
};


// Send a message
const sendMessage = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { content, messageType = 'text', replyToId } = req.body;
    const senderId = req.user.id;

    // Check if user is participant
    const participant = await ChatParticipant.findOne({
      where: {
        chat_room_id: roomId,
        user_id: senderId,
      }
    });

    if (!participant) {
      return errorResponse(res, 'You are not a participant in this chat room', 403);
    }

    // Create message
    const message = await Message.create({
      chat_room_id: roomId,
      sender_id: senderId,
      content,
      message_type: messageType,
      reply_to_id: replyToId || null,
    });

    // Update chat room's last message timestamp
    await ChatRoom.update(
      { last_message_at: new Date() },
      { where: { id: roomId } }
    );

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

    return successResponse(res, { message: completeMessage }, 'Message sent successfully', 201);

  } catch (error) {
    console.error('Send message error:', error);
    return errorResponse(res, 'Failed to send message', 500);
  }
};

// Helper function to get chat room with complete details
const getChatRoomWithDetails = async (roomId) => {
  return await ChatRoom.findByPk(roomId, {
    include: [
      {
        model: User,
        as: 'creator',
        attributes: ['id', 'name', 'email', 'avatar']
      },
      {
        model: User,
        as: 'users',
        attributes: ['id', 'name', 'email', 'avatar', 'is_online'],
        through: { 
          attributes: ['role', 'joined_at', 'last_read_at'] 
        }
      }
    ]
  });
};

module.exports = {
  createChatRoom,
  getMyChatRooms,
  getChatRoomById,
  getChatMessages,
  sendMessage,
};