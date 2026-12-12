const Usuario = require('../models/Usuario');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// O segredo vem do arquivo .env (rode o servidor com: npm.cmd start)
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET não definido. Crie o arquivo .env e inicie com "npm.cmd start".');
}

// 1. Cadastrar novo usuário (com senha protegida por hash)
exports.criarUsuario = async (req, res) => {
  try {
    const { nome, email, senha, dataNascimento, fotoPerfil, nomeFamilia: nomeFamiliaInformado } = req.body;

    // Validações básicas
    if (!nome || !email || !senha) {
      return res.status(400).json({ erro: 'Nome, e-mail e senha são obrigatórios' });
    }
    if (typeof senha !== 'string' || senha.length < 8) {
      return res.status(400).json({ erro: 'A senha precisa ter pelo menos 8 caracteres' });
    }

    const emailLimpo = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) {
      return res.status(400).json({ erro: 'E-mail inválido' });
    }

    // E-mail já cadastrado
    const existente = await Usuario.findOne({ where: { email: emailLimpo } });
    if (existente) {
      return res.status(409).json({ erro: 'Este e-mail já está cadastrado' });
    }

    const senhaHash = await bcrypt.hash(senha, 10);

    const nomeLimpo = String(nome).trim();
    const partesNome = nomeLimpo.split(/\s+/).filter(Boolean);
    const sobrenome = partesNome.length > 1 ? partesNome[partesNome.length - 1] : partesNome[0];
    const nomeFamilia = typeof nomeFamiliaInformado === 'string' && nomeFamiliaInformado.trim()
      ? nomeFamiliaInformado.trim()
      : `Família ${sobrenome}`;

    const novoUsuario = await Usuario.create({
      nome: nomeLimpo,
      email: emailLimpo,
      senha: senhaHash,
      dataNascimento,
      fotoPerfil,
      pontos: 0,
      nivel: 1,
      nomeFamilia
    });

    res.status(201).json({
      mensagem: 'Usuário cadastrado com sucesso!',
      usuario: {
        id: novoUsuario.id,
        nome: novoUsuario.nome,
        email: novoUsuario.email,
        pontos: novoUsuario.pontos,
        nivel: novoUsuario.nivel,
        nomeFamilia: novoUsuario.nomeFamilia
      }
    });
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao cadastrar usuário', detalhe: error.message });
  }
};

// 2. Login de usuário (gera token JWT)
exports.login = async (req, res) => {
  try {
    const { email, senha } = req.body;

    if (!email || !senha) {
      return res.status(400).json({ erro: 'Informe e-mail e senha' });
    }

    const emailLimpo = String(email).trim().toLowerCase();
    const usuario = await Usuario.findOne({ where: { email: emailLimpo } });

    const senhaValida = usuario && await bcrypt.compare(senha, usuario.senha);
    if (!senhaValida) {
      return res.status(401).json({ erro: 'Credenciais inválidas' });
    }

    const token = jwt.sign(
      { id: usuario.id, email: usuario.email },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      mensagem: 'Login efetuado com sucesso',
      token,
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        pontos: usuario.pontos,
        nivel: usuario.nivel,
        nomeFamilia: usuario.nomeFamilia
      }
    });
  } catch (error) {
    res.status(500).json({ erro: 'Erro no login', detalhe: error.message });
  }
};

// 3. Ranking: usuários ordenados por pontos
exports.ranking = async (req, res) => {
  try {
    const usuarios = await Usuario.findAll({
      attributes: ['id', 'nome', 'pontos'],
      order: [['pontos', 'DESC']],
      limit: 10
    });

    const ranking = usuarios.map((u, indice) => ({
      posicao: indice + 1,
      id: u.id,
      nome: u.nome,
      pontos: u.pontos
    }));

    res.json(ranking);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao gerar ranking', detalhe: error.message });
  }
};

// 4. Perfil do usuário logado
exports.meuPerfil = async (req, res) => {
  try {
    const usuario = await Usuario.findByPk(req.usuario.id, {
      attributes: { exclude: ['senha'] }
    });

    if (!usuario) {
      return res.status(404).json({ erro: 'Usuário não encontrado' });
    }

    res.json(usuario);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar perfil', detalhe: error.message });
  }
};

// 5. Atualizar perfil do usuário logado
exports.atualizarPerfil = async (req, res) => {
  try {
    const { nome, dataNascimento, nomeFamilia, senhaAtual, novaSenha } = req.body;

    const usuario = await Usuario.findByPk(req.usuario.id);
    if (!usuario) {
      return res.status(404).json({ erro: 'Usuário não encontrado' });
    }

    if (nome !== undefined) {
      if (!String(nome).trim()) {
        return res.status(400).json({ erro: 'O nome não pode ficar vazio' });
      }
      usuario.nome = String(nome).trim();
    }
    if (dataNascimento !== undefined) usuario.dataNascimento = dataNascimento;
    if (nomeFamilia !== undefined) {
      usuario.nomeFamilia = String(nomeFamilia).trim() || null;
    }

    if (novaSenha) {
      if (!senhaAtual) {
        return res.status(400).json({ erro: 'Informe a senha atual para trocar a senha' });
      }
      const senhaConfere = await bcrypt.compare(senhaAtual, usuario.senha);
      if (!senhaConfere) {
        return res.status(401).json({ erro: 'Senha atual incorreta' });
      }
      if (novaSenha.length < 8) {
        return res.status(400).json({ erro: 'A nova senha precisa ter pelo menos 8 caracteres' });
      }
      usuario.senha = await bcrypt.hash(novaSenha, 10);
    }

    await usuario.save();

    res.json({
      mensagem: 'Perfil atualizado com sucesso!',
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        dataNascimento: usuario.dataNascimento,
        pontos: usuario.pontos,
        nivel: usuario.nivel,
        nomeFamilia: usuario.nomeFamilia
      }
    });
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao atualizar perfil', detalhe: error.message });
  }
};