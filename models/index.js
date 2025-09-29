const User = require('./User');
const ChatRoom = require('./ChatRoom');
const ChatParticipant = require('./ChatParticipant');
const Message = require('./Message');
const Admin = require('./Admin');
const Plan = require('./Plan');

// Define associations
// User associations
User.hasMany(ChatRoom, { 
  foreignKey: 'created_by', 
  as: 'createdChatRooms' 
});

User.hasMany(ChatParticipant, { 
  foreignKey: 'user_id', 
  as: 'chatParticipants' 
});

User.hasMany(Message, { 
  foreignKey: 'sender_id', 
  as: 'sentMessages' 
});

// ChatRoom associations
ChatRoom.belongsTo(User, { 
  foreignKey: 'created_by', 
  as: 'creator' 
});

ChatRoom.hasMany(ChatParticipant, { 
  foreignKey: 'chat_room_id', 
  as: 'participants' 
});
ChatRoom.hasMany(ChatParticipant, { as: 'all_participants', foreignKey: 'chat_room_id' });


ChatRoom.hasMany(Message, { 
  foreignKey: 'chat_room_id', 
  as: 'messages' 
});

// Through association for many-to-many relationship between User and ChatRoom
ChatRoom.belongsToMany(User, { 
  through: ChatParticipant, 
  foreignKey: 'chat_room_id',
  otherKey: 'user_id',
  as: 'users' 
});

User.belongsToMany(ChatRoom, { 
  through: ChatParticipant, 
  foreignKey: 'user_id',
  otherKey: 'chat_room_id',
  as: 'chatRooms' 
});

// ChatParticipant associations
ChatParticipant.belongsTo(User, { 
  foreignKey: 'user_id', 
  as: 'user' 
});

ChatParticipant.belongsTo(ChatRoom, { 
  foreignKey: 'chat_room_id', 
  as: 'chatRoom' 
});

// Message associations
Message.belongsTo(User, { 
  foreignKey: 'sender_id', 
  as: 'sender' 
});

Message.belongsTo(ChatRoom, { 
  foreignKey: 'chat_room_id', 
  as: 'chatRoom' 
});

// Self-referential association for reply messages
Message.belongsTo(Message, { 
  foreignKey: 'reply_to_id', 
  as: 'replyTo' 
});

Message.hasMany(Message, { 
  foreignKey: 'reply_to_id', 
  as: 'replies' 
});


// admin
Admin.hasMany(User, { foreignKey: 'adminId', as: 'users' });
User.belongsTo(Admin, { foreignKey: 'adminId', as: 'admin' });



// plans
Plan.hasMany(Admin, { foreignKey: 'planId', as: 'admins' });
Admin.belongsTo(Plan, { foreignKey: 'planId', as: 'plan' });

module.exports = {
  User,
  ChatRoom,
  ChatParticipant,
  Message,
  Plan,
  Admin
};