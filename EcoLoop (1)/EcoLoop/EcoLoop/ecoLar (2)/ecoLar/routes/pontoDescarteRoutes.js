const express = require('express');
const router = express.Router();
const pontoDescarteController = require('../controllers/pontoDescarteController');
const auth = require ('../middlewares/auth');

// Criar ponto de descarte
router.post('/', auth, pontoDescarteController.criarPonto);

// Listar pontos de descarte
router.get('/', pontoDescarteController.listarPontos);

// Buscar um ponto pelo id
router.get('/:id', pontoDescarteController.buscarPonto);

module.exports = router;