const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PontoDescarte = sequelize.define('PontoDescarte', {
  nome: {
    type: DataTypes.STRING,
    allowNull: false
  },
  localizacao: {
    type: DataTypes.STRING,
    allowNull: false
  },
  latitude: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  longitude: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  horarioFuncionamento: {
    type: DataTypes.STRING,
    allowNull: true
  },
  telefone: {
    type: DataTypes.STRING,
    allowNull: true
  },
  materiaisAceitos: {
    type: DataTypes.STRING,
    allowNull: true
  },
  // Identificador do hardware IoT (ESP32 / Arduino)
  dispositivoId: {
    type: DataTypes.STRING,
    allowNull: true, // Ex: "ESP32_PONTO_CENTRAL_01"
    unique: true
  },
  descricao: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  ativo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
});

module.exports = PontoDescarte;