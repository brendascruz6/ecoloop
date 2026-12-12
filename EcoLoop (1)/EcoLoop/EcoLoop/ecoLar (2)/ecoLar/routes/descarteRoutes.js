const express = require('express');
const router = express.Router();
const descarteController = require('../controllers/descarteController');
const auth = require('../middlewares/auth');

// Registrar descarte (precisa estar logado)
router.post('/', auth, descarteController.registrarDescarte);

router.get('/', auth, descarteController.listarMeusDescartes);

// Resumo do usuário logado
router.get('/dashboard', auth, descarteController.dashboard);

module.exports = router;