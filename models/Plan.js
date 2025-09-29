// models/Plan.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Plan = sequelize.define('Plan', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  max_users: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  max_rooms: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  duration: {
    type: DataTypes.INTEGER, // in days
    allowNull: false,
    defaultValue: 30,
  },
}, {
  tableName: 'plans',
});

module.exports = Plan;
