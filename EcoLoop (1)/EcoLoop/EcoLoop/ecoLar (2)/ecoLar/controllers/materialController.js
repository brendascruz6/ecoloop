const Material = require('../models/Material');


// 1. Cadastrar novo material
exports.criarMaterial = async (req, res) => {
  try {
    const { nome, descricaoMaterial, pontosKg} = req.body;

    const novoMaterial = await Material.create({
      nome,
      descricaoMaterial,
      pontosKg
    });

    res.status(201).json({
      mensagem: 'Material registrado com sucesso!',
      material: {
        id: novoMaterial.id,
        nome: novoMaterial.nome,
        descricaoMaterial: novoMaterial.descricaoMaterial,
        pontosKg: novoMaterial.pontosKg,
      }
    });
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao registrar material', detalhe: error.message });
  }
};

// Listar todos os materiais
exports.listarMateriais = async (req, res) => {
  try {
    const materiais = await Material.findAll();
    res.json(materiais);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao listar materiais', detalhe: error.message });
  }
};
