const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Material = sequelize.define('Material', {
  nome: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      notEmpty: { msg: 'O nome do material é obrigatório' }
    }
  },
  descricaoMaterial: {
    type: DataTypes.STRING,
    allowNull: false
  },
  pontosKg: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
});

module.exports = Material;