const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Usuario = sequelize.define('Usuario', {
  nome: {
    type: DataTypes.STRING,
    allowNull: false
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  senha: {
    type: DataTypes.STRING,
    allowNull: false
  },
  dataNascimento: {
    type: DataTypes.DATEONLY, // Guarda apenas ano-mês-dia (YYYY-MM-DD)
    allowNull: true
  },
  fotoPerfil: {
    type: DataTypes.STRING, // Guarda o caminho da imagem (ex: "/uploads/perfil.png")
    allowNull: true
  },
  pontos: {
    type: DataTypes.INTEGER,
    defaultValue: 0 // Todo novo usuario começa com 0 pontos
  },
  nivel: {
    type: DataTypes.INTEGER,
    defaultValue: 1
  },
  nomeFamilia: {
    type: DataTypes.STRING,
    allowNull: true
  },
  googleId: {
    type: DataTypes.STRING,
    allowNull: true
  },
  resetTokenHash: {
    type: DataTypes.STRING,
    allowNull: true
  },
  resetTokenExpira: {
    type: DataTypes.DATE,
    allowNull: true
  }
});

module.exports = Usuario;