'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('chat_participants', 'role', {
      type: Sequelize.ENUM('admin', 'sub-admin', 'client', 'employee', 'manager', 'member'),
      allowNull: false,
      defaultValue: 'member',
    });
  },

  async down(queryInterface, Sequelize) {
    // Revert back to the old ENUM if you rollback
    await queryInterface.changeColumn('chat_participants', 'role', {
      type: Sequelize.ENUM('admin', 'member'),
      allowNull: true,
      defaultValue: 'member',
    });
  },
};
