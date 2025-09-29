'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.bulkInsert('plans', [
      {
        id: Sequelize.literal('gen_random_uuid()'),
        name: 'Basic',
        price: 0.00,
        max_users: 10,
        max_rooms: 4,
        duration: 30, // days
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: Sequelize.literal('gen_random_uuid()'),
        name: 'Pro',
        price: 29.99,
        max_users: 30,
        max_rooms: 12,
        duration: 30,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: Sequelize.literal('gen_random_uuid()'),
        name: 'Enterprise',
        price: 69.99,
        max_users: 80,
        max_rooms: 30,
        duration: 30,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('plans', null, {});
  }
};
