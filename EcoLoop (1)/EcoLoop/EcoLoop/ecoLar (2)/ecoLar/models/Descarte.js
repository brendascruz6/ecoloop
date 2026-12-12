const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Usuario = require('./Usuario');
const Material = require('./Material');
const PontoDescarte = require('./PontoDescarte');

const Descarte = sequelize.define('Descarte', {
  pesoKg: {
    type: DataTypes.FLOAT,
    allowNull: false,
    validate: { min: 0.01 }
  },
  pontosGanhos: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  }
});

// Um usuário tem muitos descartes
Usuario.hasMany(Descarte, { foreignKey: 'usuarioId' });
Descarte.belongsTo(Usuario, { foreignKey: 'usuarioId' });

// Um material aparece em muitos descartes
Material.hasMany(Descarte, { foreignKey: 'materialId' });
Descarte.belongsTo(Material, { foreignKey: 'materialId' });

// Um ponto de descarte recebe muitos descartes (opcional em cada descarte)
PontoDescarte.hasMany(Descarte, { foreignKey: 'pontoDescarteId' });
Descarte.belongsTo(PontoDescarte, { foreignKey: 'pontoDescarteId' });

module.exports = Descarte;