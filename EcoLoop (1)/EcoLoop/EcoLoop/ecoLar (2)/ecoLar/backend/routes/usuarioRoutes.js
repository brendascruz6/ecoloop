const express = require('express');
const router = express.Router();
const usuarioController = require('../controllers/usuarioController');
const auth = require('../middlewares/auth');

// Abertas
router.post('/', usuarioController.criarUsuario);
router.post('/login', usuarioController.login);
router.get('/google-config', usuarioController.googleConfig);
router.post('/google', usuarioController.loginGoogle);
router.post('/esqueci-senha', usuarioController.esqueciSenha);
router.post('/redefinir-senha', usuarioController.redefinirSenha);

// Protegidas (precisam de token)
router.get('/ranking', auth, usuarioController.ranking);
router.get('/me', auth, usuarioController.meuPerfil);
router.put('/me', auth, usuarioController.atualizarPerfil);

module.exports = router;