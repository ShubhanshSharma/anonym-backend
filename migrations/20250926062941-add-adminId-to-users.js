'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('users', 'adminId', {
      type: Sequelize.UUID,
      references: {
        model: 'admins',
        key: 'id',
      },
      onDelete: 'CASCADE',
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('users', 'adminId');
  }
};
