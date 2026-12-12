const PontoDescarte = require('../models/PontoDescarte');

// 1. Cadastrar novo ponto de descarte
exports.criarPonto = async (req, res) => {
  try {
    const {
      nome, localizacao, latitude, longitude, horarioFuncionamento,
      telefone, materiaisAceitos, dispositivoId, descricao, ativo
    } = req.body;

    const novoPonto = await PontoDescarte.create({
      nome, localizacao, latitude, longitude, horarioFuncionamento,
      telefone, materiaisAceitos, dispositivoId, descricao, ativo
    });

    res.status(201).json({
      mensagem: 'Ponto de descarte registrado com sucesso!',
      ponto: {
        id: novoPonto.id,
        nome: novoPonto.nome,
        localizacao: novoPonto.localizacao,
        latitude: novoPonto.latitude,
        longitude: novoPonto.longitude,
        horarioFuncionamento: novoPonto.horarioFuncionamento,
        telefone: novoPonto.telefone,
        materiaisAceitos: novoPonto.materiaisAceitos,
        dispositivoId: novoPonto.dispositivoId,
        ativo: novoPonto.ativo
      }
    });
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao registrar ponto de descarte', detalhe: error.message });
  }
};

// 2. Listar os pontos ativos
exports.listarPontos = async (req, res) => {
  try {
    const pontos = await PontoDescarte.findAll({ where: { ativo: true } });
    res.json(pontos);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao listar pontos de descarte', detalhe: error.message });
  }
};

// 3. Buscar um ponto pelo id
exports.buscarPonto = async (req, res) => {
  try {
    const ponto = await PontoDescarte.findByPk(req.params.id);
    if (!ponto) {
      return res.status(404).json({ erro: 'Ponto de descarte não encontrado' });
    }
    res.json(ponto);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar ponto de descarte', detalhe: error.message });
  }
};