const { sequelize } = require('../config/database');
const Descarte = require('../models/Descarte');
const Material = require('../models/Material');
const Usuario = require('../models/Usuario');
const PontoDescarte = require('../models/PontoDescarte');

// Registrar um descarte e somar os pontos ao usuário logado
exports.registrarDescarte = async (req, res) => {
  try {
    const { materialId, pesoKg, pontoDescarteId } = req.body;
    const usuarioId = req.usuario.id; // vem do token, preenchido pelo middleware auth

    const peso = Number(pesoKg);
    if (!materialId || !(peso > 0)) {
      return res.status(400).json({ erro: 'Informe o materialId e um pesoKg maior que zero' });
    }

    const material = await Material.findByPk(materialId);
    if (!material) {
      return res.status(404).json({ erro: 'Material não encontrado' });
    }

    if (pontoDescarteId) {
      const ponto = await PontoDescarte.findByPk(pontoDescarteId);
      if (!ponto) {
        return res.status(404).json({ erro: 'Ponto de descarte não encontrado' });
      }
    }

    const pontosGanhos = Math.round(peso * material.pontosKg);

    // Transação: ou grava o descarte E soma os pontos, ou não faz nada
    const descarte = await sequelize.transaction(async (t) => {
      const novo = await Descarte.create({
        pesoKg: peso,
        pontosGanhos,
        usuarioId,
        materialId,
        pontoDescarteId: pontoDescarteId || null
      }, { transaction: t });

      await Usuario.increment('pontos', {
        by: pontosGanhos,
        where: { id: usuarioId },
        transaction: t
      });

      return novo;
    });

    const usuario = await Usuario.findByPk(usuarioId);

    res.status(201).json({
      mensagem: 'Descarte registrado com sucesso!',
      descarte: {
        id: descarte.id,
        material: material.nome,
        pesoKg: descarte.pesoKg,
        pontosGanhos: descarte.pontosGanhos
      },
      pontosTotais: usuario.pontos
    });
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao registrar descarte', detalhe: error.message });
  }
};

// Histórico de descartes do usuário logado
exports.listarMeusDescartes = async (req, res) => {
  try {
    const descartes = await Descarte.findAll({
      where: { usuarioId: req.usuario.id },
      include: [
        { model: Material, attributes: ['id', 'nome'] },
        { model: PontoDescarte, attributes: ['id', 'nome'] }
      ],
      order: [['createdAt', 'DESC']]
    });
    res.json(descartes);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao listar descartes', detalhe: error.message });
  }
};

// Resumo (dashboard) do usuário logado
exports.dashboard = async (req, res) => {
  try {
    const usuarioId = req.usuario.id;
    const arredondar = (n) => Math.round(n * 100) / 100;

    const usuario = await Usuario.findByPk(usuarioId, { attributes: ['nome', 'pontos'] });

    const descartes = await Descarte.findAll({
      where: { usuarioId },
      include: [{ model: Material, attributes: ['nome'] }]
    });

    let pesoTotalKg = 0;
    const porMaterial = {};

    for (const d of descartes) {
      const nome = d.Material ? d.Material.nome : 'Desconhecido';
      if (!porMaterial[nome]) {
        porMaterial[nome] = { material: nome, descartes: 0, pesoKg: 0, pontos: 0 };
      }
      porMaterial[nome].descartes += 1;
      porMaterial[nome].pesoKg += d.pesoKg;
      porMaterial[nome].pontos += d.pontosGanhos;
      pesoTotalKg += d.pesoKg;
    }

    res.json({
      usuario: usuario.nome,
      pontos: usuario.pontos,
      totalDescartes: descartes.length,
      pesoTotalKg: arredondar(pesoTotalKg),
      porMaterial: Object.values(porMaterial).map((m) => ({ ...m, pesoKg: arredondar(m.pesoKg) }))
    });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao gerar dashboard', detalhe: error.message });
  }
};