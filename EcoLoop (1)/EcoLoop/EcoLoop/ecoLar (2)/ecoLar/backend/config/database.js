const { Sequelize } = require('sequelize');
const path = require('path');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, '../ecolar.sqlite'),
  logging: false,
});

module.exports = { sequelize }; // As chaves { } aqui são fundamentais