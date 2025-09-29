const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ChatParticipant = sequelize.define('ChatParticipant', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  chat_room_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'chat_rooms',
      key: 'id',
    },
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id',
    },
  },
  joined_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  last_read_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  role: {
    type: DataTypes.ENUM('admin', 'member', 'sub-admin', 'client', 'manager', 'employee'),
    defaultValue: 'member',
  },
  fakeName: {
    type: DataTypes.STRING,
    allowNull: true,
  },
}, {
  tableName: 'chat_participants',
  indexes: [
    {
      unique: true,
      fields: ['chat_room_id', 'user_id'],
    },
    {
      fields: ['user_id'],
    },
  ],
});

module.exports = ChatParticipant;