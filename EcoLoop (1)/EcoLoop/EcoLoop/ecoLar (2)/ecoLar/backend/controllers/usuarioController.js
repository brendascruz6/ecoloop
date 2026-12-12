const Usuario = require('../models/Usuario');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// O segredo vem do arquivo .env (rode o servidor com: npm.cmd start)
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET não definido. Crie o arquivo .env e inicie com "npm.cmd start".');
}

function formatarUsuarioResposta(usuario) {
  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    dataNascimento: usuario.dataNascimento,
    fotoPerfil: usuario.fotoPerfil,
    pontos: usuario.pontos,
    nivel: usuario.nivel,
    nomeFamilia: usuario.nomeFamilia
  };
}

function gerarNomeFamilia(nome, nomeFamiliaInformado) {
  if (typeof nomeFamiliaInformado === 'string' && nomeFamiliaInformado.trim()) {
    return nomeFamiliaInformado.trim();
  }
  const partesNome = String(nome).trim().split(/\s+/).filter(Boolean);
  const sobrenome = partesNome.length > 1 ? partesNome[partesNome.length - 1] : (partesNome[0] || 'EcoLoop');
  return `Família ${sobrenome}`;
}

function hashCodigoReset(codigo) {
  return crypto.createHash('sha256').update(String(codigo)).digest('hex');
}

async function verificarTokenGoogle(credential, accessToken, clientId) {
  if (credential) {
    const resp = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
    if (!resp.ok) return null;
    const data = await resp.json();
    const verificado = data.email_verified === true || data.email_verified === 'true';
    if (!verificado || data.aud !== clientId || !data.email) return null;
    return {
      sub: data.sub,
      email: String(data.email).trim().toLowerCase(),
      nome: data.name || String(data.email).split('@')[0],
      picture: data.picture || null
    };
  }

  if (accessToken) {
    const tokenInfoResp = await fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`);
    if (!tokenInfoResp.ok) return null;
    const tokenInfo = await tokenInfoResp.json();
    const verificado = tokenInfo.email_verified === true || tokenInfo.email_verified === 'true';
    const audValido = tokenInfo.aud === clientId || tokenInfo.azp === clientId;
    if (!verificado || !audValido) return null;

    const userInfoResp = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (!userInfoResp.ok) return null;
    const userInfo = await userInfoResp.json();
    if (!userInfo.email) return null;
    return {
      sub: userInfo.sub || tokenInfo.sub,
      email: String(userInfo.email).trim().toLowerCase(),
      nome: userInfo.name || String(userInfo.email).split('@')[0],
      picture: userInfo.picture || null
    };
  }

  return null;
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
      attributes: { exclude: ['senha', 'resetTokenHash', 'resetTokenExpira'] }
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
      usuario: formatarUsuarioResposta(usuario)
    });
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao atualizar perfil', detalhe: error.message });
  }
};

// 6. Configuração pública do login com Google
exports.googleConfig = (req, res) => {
  const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
  res.json({
    enabled: Boolean(clientId),
    clientId: clientId || null
  });
};

// 7. Entrar ou cadastrar com Google (verifica token oficial do Google)
exports.loginGoogle = async (req, res) => {
  try {
    const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
    if (!clientId) {
      return res.status(503).json({
        erro: 'Login com Google ainda não configurado no servidor. Defina GOOGLE_CLIENT_ID no arquivo .env.'
      });
    }

    const { credential, accessToken } = req.body || {};
    if (!credential && !accessToken) {
      return res.status(400).json({ erro: 'Token do Google não informado.' });
    }

    const perfilGoogle = await verificarTokenGoogle(credential, accessToken, clientId);
    if (!perfilGoogle) {
      return res.status(401).json({ erro: 'Não foi possível validar a conta do Google.' });
    }

    let usuario = await Usuario.findOne({ where: { email: perfilGoogle.email } });
    let novoCadastro = false;

    if (!usuario) {
      const senhaAleatoria = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
      usuario = await Usuario.create({
        nome: String(perfilGoogle.nome).trim(),
        email: perfilGoogle.email,
        senha: senhaAleatoria,
        fotoPerfil: perfilGoogle.picture,
        googleId: perfilGoogle.sub,
        pontos: 0,
        nivel: 1,
        nomeFamilia: gerarNomeFamilia(perfilGoogle.nome)
      });
      novoCadastro = true;
    } else {
      let alterado = false;
      if (!usuario.googleId && perfilGoogle.sub) {
        usuario.googleId = perfilGoogle.sub;
        alterado = true;
      }
      if (!usuario.fotoPerfil && perfilGoogle.picture) {
        usuario.fotoPerfil = perfilGoogle.picture;
        alterado = true;
      }
      if (alterado) await usuario.save();
    }

    const token = jwt.sign(
      { id: usuario.id, email: usuario.email },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.status(novoCadastro ? 201 : 200).json({
      mensagem: novoCadastro ? 'Conta criada com Google com sucesso!' : 'Login com Google efetuado com sucesso!',
      token,
      usuario: formatarUsuarioResposta(usuario)
    });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao autenticar com Google', detalhe: error.message });
  }
};

// 8. Solicitar recuperação de senha (gera código temporário de 6 dígitos)
exports.esqueciSenha = async (req, res) => {
  try {
    const emailLimpo = String(req.body?.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) {
      return res.status(400).json({ erro: 'Informe um e-mail válido.' });
    }

    const usuario = await Usuario.findOne({ where: { email: emailLimpo } });
    if (!usuario) {
      return res.json({
        mensagem: 'Se este e-mail estiver cadastrado, enviaremos um código de recuperação.'
      });
    }

    const codigo = crypto.randomInt(100000, 1000000).toString();
    usuario.resetTokenHash = hashCodigoReset(codigo);
    usuario.resetTokenExpira = new Date(Date.now() + 15 * 60 * 1000);
    await usuario.save();

    const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
    if (resendApiKey) {
      const emailResp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || 'EcoLoop <onboarding@resend.dev>',
          to: [usuario.email],
          subject: 'Código de recuperação de senha - EcoLoop',
          html: `<p>Olá, ${usuario.nome}!</p><p>Seu código de recuperação no EcoLoop é: <strong>${codigo}</strong></p><p>Ele expira em 15 minutos.</p>`
        })
      });

      if (!emailResp.ok) {
        return res.status(502).json({ erro: 'Não foi possível enviar o e-mail de recuperação.' });
      }

      return res.json({
        mensagem: 'Enviamos um código de 6 dígitos para o seu e-mail.',
        envioEmail: true
      });
    }

    if (process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEMO_RESET === 'true') {
      console.log(`[EcoLoop] Código de recuperação para ${usuario.email}: ${codigo}`);
      return res.json({
        mensagem: 'Código de recuperação gerado com sucesso!',
        modoDemo: true,
        codigoRecuperacao: codigo
      });
    }

    usuario.resetTokenHash = null;
    usuario.resetTokenExpira = null;
    await usuario.save();
    return res.status(503).json({
      erro: 'Serviço de e-mail não configurado no servidor (defina RESEND_API_KEY).'
    });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao solicitar recuperação de senha', detalhe: error.message });
  }
};

// 9. Redefinir senha com código de recuperação
exports.redefinirSenha = async (req, res) => {
  try {
    const emailLimpo = String(req.body?.email || '').trim().toLowerCase();
    const codigo = String(req.body?.codigo || '').trim();
    const novaSenha = req.body?.novaSenha;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo) || !codigo || typeof novaSenha !== 'string') {
      return res.status(400).json({ erro: 'Preencha e-mail, código e nova senha.' });
    }
    if (novaSenha.length < 8) {
      return res.status(400).json({ erro: 'A nova senha precisa ter pelo menos 8 caracteres.' });
    }

    const usuario = await Usuario.findOne({ where: { email: emailLimpo } });
    if (!usuario || !usuario.resetTokenHash || !usuario.resetTokenExpira) {
      return res.status(400).json({ erro: 'Código de recuperação inválido ou expirado.' });
    }

    if (new Date(usuario.resetTokenExpira).getTime() <= Date.now()) {
      usuario.resetTokenHash = null;
      usuario.resetTokenExpira = null;
      await usuario.save();
      return res.status(400).json({ erro: 'O código de recuperação expirou. Solicite um novo.' });
    }

    const hashInformado = Buffer.from(hashCodigoReset(codigo), 'hex');
    const hashSalvo = Buffer.from(usuario.resetTokenHash, 'hex');
    if (hashInformado.length !== hashSalvo.length || !crypto.timingSafeEqual(hashInformado, hashSalvo)) {
      return res.status(400).json({ erro: 'Código de recuperação inválido.' });
    }

    usuario.senha = await bcrypt.hash(novaSenha, 10);
    usuario.resetTokenHash = null;
    usuario.resetTokenExpira = null;
    await usuario.save();

    res.json({ mensagem: 'Senha redefinida com sucesso! Agora faça login com sua nova senha.' });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao redefinir senha', detalhe: error.message });
  }
};