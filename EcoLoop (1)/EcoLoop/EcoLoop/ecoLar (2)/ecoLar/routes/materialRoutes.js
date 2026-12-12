const express = require('express');
const router = express.Router();
const materialController = require('../controllers/materialController');
const auth = require('../middlewares/auth');

// Criar material (precisa estar logado)
router.post('/', auth, materialController.criarMaterial);

// Listar materiais (aberto)
router.get('/', materialController.listarMateriais);

module.exports = router;