export function initEcoLoopPage() {
  const navegarPara = (rota, fallbackHtml) => {
    if (typeof window.__ECOLOOP_NAVIGATE__ === 'function') {
      window.__ECOLOOP_NAVIGATE__(rota);
    } else {
      window.location.href = fallbackHtml;
    }
  };

  const lerUsuariosLocais = () => {
    try {
      const lista = JSON.parse(localStorage.getItem('ecoloop_local_users') || '[]');
      return Array.isArray(lista) ? lista : [];
    } catch {
      return [];
    }
  };

  const salvarUsuariosLocais = (usuarios) => {
    localStorage.setItem('ecoloop_local_users', JSON.stringify(usuarios));
  };

  const entrarModoDemo = (usuarioCustomizado = null) => {
    const usuario = usuarioCustomizado || {
      id: 'demo-user',
      nome: 'Brenda Cruz',
      email: 'demo@ecoloop.app',
      nomeFamilia: 'Família EcoLoop',
      nivel: 14,
      pontos: 1840
    };
    localStorage.setItem('token', 'demo-local-token');
    localStorage.setItem('user', JSON.stringify(usuario));
    navegarPara('/dashboard', 'dashboard.html');
  };

  if (!window.__ecoloopLogoutBound) {
    window.__ecoloopLogoutBound = true;
    document.addEventListener('click', (event) => {
      if (event.target.closest('#logout-btn, [data-action="logout"]')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navegarPara('/login', 'login.html');
      }
    });
  }

  if (!document.getElementById('ecoloop-nav-style')) {
    const estiloAbas = document.createElement('style');
    estiloAbas.id = 'ecoloop-nav-style';
    estiloAbas.textContent = `
      header nav[data-active-classes] { display:flex !important; align-items:center; flex-wrap:nowrap; overflow-x:auto; scrollbar-width:none; }
      header nav[data-active-classes]::-webkit-scrollbar { display:none; }
      header nav[data-active-classes] a { white-space:nowrap; }
      @media (max-width: 680px) {
        header nav[data-active-classes] { max-width:55vw; gap:2px; }
        header nav[data-active-classes] a { padding-left:.5rem; padding-right:.5rem; font-size:12px; }
      }
    `;
    document.head.appendChild(estiloAbas);
  }

  let usuarioAutenticado = null;
  try {
    usuarioAutenticado = JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    usuarioAutenticado = null;
  }

  const aplicarNomeUsuario = (usuario) => {
    if (!usuario || typeof usuario.nome !== 'string' || !usuario.nome.trim()) return;

    const nomeCompleto = usuario.nome.trim();
    const primeiroNome = nomeCompleto.split(/\s+/)[0];
    const partesNome = nomeCompleto.split(/\s+/).filter(Boolean);
    const sobrenome = partesNome.length > 1 ? partesNome[partesNome.length - 1] : partesNome[0];
    const nomeFamilia = usuario.nomeFamilia || `Família ${sobrenome}`;
    const nivel = Number(usuario.nivel) || 1;
    const pontos = Number(usuario.pontos) || 0;
    const nomeUsuario = `@${nomeCompleto.toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'usuario'}`;

    const iniciais = nomeCompleto
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((parte) => parte.charAt(0).toUpperCase())
      .join('');

    document.querySelectorAll('[data-user-full-name]').forEach((elemento) => elemento.textContent = nomeCompleto);
    document.querySelectorAll('[data-user-family-name]').forEach((elemento) => elemento.textContent = `${primeiroNome} (${nomeFamilia})`);
    document.querySelectorAll('[data-user-menu-name]').forEach((elemento) => elemento.textContent = nomeCompleto);
    document.querySelectorAll('[data-user-first-name]').forEach((elemento) => elemento.textContent = primeiroNome);
    document.querySelectorAll('[data-user-greeting]').forEach((elemento) => elemento.textContent = `Olá, ${primeiroNome}! 🌱`);
    document.querySelectorAll('[data-user-handle]').forEach((elemento) => elemento.textContent = nomeUsuario);
    document.querySelectorAll('[data-user-initials]').forEach((elemento) => elemento.textContent = iniciais);
    document.querySelectorAll('[data-current-member]').forEach((elemento) => {
      elemento.value = primeiroNome;
      elemento.textContent = `${nomeCompleto} (Guardiã)`;
    });
    document.querySelectorAll('[data-filter="Ana"], [data-member="Ana"]').forEach((elemento) => {
      elemento.dataset.filter = elemento.hasAttribute('data-filter') ? primeiroNome : elemento.dataset.filter;
      elemento.dataset.member = elemento.hasAttribute('data-member') ? primeiroNome : elemento.dataset.member;
    });
    document.querySelectorAll('button[data-filter="Ana"], button.hist-filter').forEach((botao) => {
      if (botao.textContent.trim() === 'Ana') {
        botao.textContent = primeiroNome;
        botao.dataset.filter = primeiroNome;
      }
    });
    document.querySelectorAll('.hist-card[data-member="Ana"], [data-member="Ana"]').forEach((card) => {
      card.dataset.member = primeiroNome;
    });
    document.querySelectorAll('.hist-card').forEach((card) => {
      card.querySelectorAll('span').forEach((span) => {
        if (/^Ana\s*·/.test(span.textContent.trim())) {
          span.textContent = span.textContent.trim().replace(/^Ana/, nomeCompleto);
        }
      });
    });
    document.querySelectorAll('header a[data-path="configuracoes-de-perfil"]').forEach((link) => {
      const nomeMenu = link.querySelector('.hidden.sm\\:flex span.font-label-md');
      if (nomeMenu) nomeMenu.textContent = nomeCompleto;
      link.querySelectorAll('span').forEach((span) => {
        if (span.textContent.trim() === 'Ana Carolina') span.textContent = nomeCompleto;
      });
    });

    const nomeExibicao = document.getElementById('display-name');
    if (nomeExibicao) nomeExibicao.value = nomeCompleto;

    const nomeFamiliaExibicao = document.getElementById('family-name');
    if (nomeFamiliaExibicao) nomeFamiliaExibicao.value = nomeFamilia;

    const campoUsuario = document.getElementById('username');
    if (campoUsuario) campoUsuario.value = nomeUsuario;

    const campoEmail = document.getElementById('email');
    if (campoEmail && usuario.email) campoEmail.value = usuario.email;

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const textos = [];
    let no;
    while ((no = walker.nextNode())) textos.push(no);
    textos.forEach((textNode) => {
      let texto = textNode.nodeValue;
      texto = texto.replace(/Ana Carolina/g, nomeCompleto);
      texto = texto.replace(/Ana Silva/g, nomeCompleto);
      texto = texto.replace(/Ana \(Sua Família\)/g, `${primeiroNome} (Sua Família)`);
      texto = texto.replace(/Olá,\s*Ana!/g, `Olá, ${primeiroNome}!`);
      texto = texto.replace(/<!--[\s\S]*?-->/g, '');
      texto = texto.replace(/1º Ana/g, `1º ${primeiroNome}`);
      texto = texto.replace(/Ana Carolina \(Guardiã Nível 14\)/g, `${nomeCompleto} (Guardiã)`);
      texto = texto.replace(/Família Silva/g, nomeFamilia);
      texto = texto.replace(/Família\s+Silva/g, nomeFamilia);
      texto = texto.replace(/Nível 14/g, `Nível ${nivel}`);
      texto = texto.replace(/1\.840 XP/g, `${pontos} XP`);
      texto = texto.replace(/7 dias de streak/g, `0 dias de streak`);
      texto = texto.replace(/7 dias 🔥/g, `0 dias 🔥`);
      texto = texto.replace(/\bAna\b/g, primeiroNome);
      textNode.nodeValue = texto;
    });

    document.querySelectorAll('h2, span').forEach((elemento) => {
      if (elemento.textContent.trim() === 'Ana Carolina') {
        elemento.textContent = nomeCompleto;
      }
    });
  };

  if (usuarioAutenticado) {
    aplicarNomeUsuario(usuarioAutenticado);
  }

  if (document.getElementById('profile-settings-form')) {
    window.handleSaveSettings = function () {
      const botao = document.getElementById('submit-btn');
      const status = document.getElementById('save-status');
      const novoNome = document.getElementById('display-name')?.value.trim();
      const novoNomeFamilia = document.getElementById('family-name')?.value.trim();
      if (!novoNome) return;

      const atualizado = {
        ...(usuarioAutenticado || {}),
        nome: novoNome,
        nomeFamilia: novoNomeFamilia || usuarioAutenticado?.nomeFamilia || 'Família EcoLoop'
      };
      usuarioAutenticado = atualizado;
      localStorage.setItem('user', JSON.stringify(atualizado));

      const usuarios = lerUsuariosLocais();
      const idx = usuarios.findIndex((u) => u.email?.toLowerCase() === atualizado.email?.toLowerCase());
      if (idx >= 0) {
        usuarios[idx] = { ...usuarios[idx], nome: atualizado.nome, nomeFamilia: atualizado.nomeFamilia };
        salvarUsuariosLocais(usuarios);
      }

      aplicarNomeUsuario(atualizado);

      if (botao && status) {
        const textoOriginal = botao.innerHTML;
        botao.disabled = true;
        botao.innerHTML = '<span class="material-symbols-outlined text-[20px] animate-spin">progress_activity</span> Gravando...';
        setTimeout(() => {
          botao.disabled = false;
          botao.innerHTML = textoOriginal;
          status.classList.remove('hidden');
          status.classList.add('flex');
          setTimeout(() => {
            status.classList.remove('flex');
            status.classList.add('hidden');
          }, 4000);
        }, 300);
      }
    };
  }

  const rotasNavegacao = {
    'dashboard-de-impacto': 'dashboard.html',
    'mapa-de-ecopontos': 'mapa_ecopontos.html',
    'registro-de-descarte': 'registro_descarte.html',
    'gamificacao-e-competicao': 'gamifica.html',
    'configuracoes-de-perfil': 'configuracoes_perfil.html'
  };

  document.querySelectorAll('a[data-path]').forEach((link) => {
    const destino = rotasNavegacao[link.dataset.path];
    if (destino) link.href = destino;
  });

  document.querySelectorAll('header nav[data-active-classes]').forEach((menu) => {
    menu.classList.remove('hidden');
    menu.classList.add('flex', 'items-center', 'flex-nowrap');
    menu.style.display = 'flex';
    menu.style.alignItems = 'center';
  });

  const barraNavegacao = document.querySelector('header .h-20 > div:last-child');
  if (barraNavegacao && !document.getElementById('logout-btn')) {
    const botaoSair = document.createElement('button');
    botaoSair.id = 'logout-btn';
    botaoSair.type = 'button';
    botaoSair.dataset.action = 'logout';
    botaoSair.className = 'inline-flex items-center gap-1 px-space-md py-space-xs rounded-full text-error hover:bg-error-container/40 font-label-md text-label-md font-semibold transition-colors';
    botaoSair.innerHTML = '<span class="material-symbols-outlined text-[18px]">logout</span><span>Sair</span>';
    barraNavegacao.appendChild(botaoSair);
  }

  const demoBtn = document.getElementById('demo-login-btn');
  if (demoBtn && demoBtn.dataset.bound !== 'true') {
    demoBtn.dataset.bound = 'true';
    demoBtn.addEventListener('click', () => entrarModoDemo());
  }

  const googleBtn = document.getElementById('google-login-btn');
  if (googleBtn && googleBtn.dataset.bound !== 'true') {
    googleBtn.dataset.bound = 'true';
    googleBtn.addEventListener('click', () => {
      alert('Neste modo frontend na Vercel, entre com e-mail e senha ou clique em "Explorar em Modo Demonstração".');
    });
  }

  const appleBtn = document.getElementById('apple-login-btn');
  if (appleBtn && appleBtn.dataset.bound !== 'true') {
    appleBtn.dataset.bound = 'true';
    appleBtn.addEventListener('click', () => {
      alert('Neste modo frontend na Vercel, entre com e-mail e senha ou clique em "Explorar em Modo Demonstração".');
    });
  }

  const formCadastro = document.getElementById('formCadastro');
  if (formCadastro && formCadastro.dataset.bound !== 'true') {
    formCadastro.dataset.bound = 'true';
    const campoNome = document.getElementById('nome');
    const campoNomeFamilia = document.getElementById('nome-familia');
    const campoEmail = document.getElementById('email');
    const campoNascimento = document.getElementById('data_nascimento');
    const campoSenha = document.getElementById('password');
    const campoConfirmacao = document.getElementById('confirm-password');

    const validarConfirmacao = () => {
      campoConfirmacao.setCustomValidity(
        campoConfirmacao.value && campoConfirmacao.value !== campoSenha.value
          ? 'As senhas não conferem.'
          : ''
      );
    };

    campoSenha.addEventListener('input', validarConfirmacao);
    campoConfirmacao.addEventListener('input', validarConfirmacao);

    formCadastro.addEventListener('submit', (event) => {
      event.preventDefault();

      if (campoSenha.value.length < 8) {
        campoSenha.setCustomValidity('A senha precisa ter pelo menos 8 caracteres.');
        campoSenha.reportValidity();
        campoSenha.setCustomValidity('');
        return;
      }

      validarConfirmacao();
      if (!campoConfirmacao.checkValidity()) {
        campoConfirmacao.reportValidity();
        return;
      }

      const nome = campoNome.value.trim();
      const email = campoEmail.value.trim();
      const nomeFamilia = campoNomeFamilia?.value.trim() || `Família ${nome.split(/\s+/).slice(-1)[0]}`;

      const usuarios = lerUsuariosLocais();
      if (usuarios.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
        alert('Já existe um cadastro salvo com este e-mail.');
        return;
      }

      usuarios.push({
        id: `local-${Date.now()}`,
        nome,
        nomeFamilia,
        email,
        senha: campoSenha.value,
        dataNascimento: campoNascimento.value || null,
        nivel: 1,
        pontos: 50
      });
      salvarUsuariosLocais(usuarios);

      alert('Cadastro realizado com sucesso! Agora faça login.');
      navegarPara('/login', 'login.html');
    });
  }

  const formLogin = document.getElementById('formLogin');
  if (!formLogin || formLogin.dataset.bound === 'true') return;
  formLogin.dataset.bound = 'true';

  const campoIdentificador = document.getElementById('login-identifier');
  const campoSenhaLogin = document.getElementById('login-password');

  const btnEsqueciSenha = document.getElementById('forgot-password-btn');
  const modalEsqueci = document.getElementById('forgot-password-modal');
  const btnFecharEsqueci = document.getElementById('forgot-close-btn');
  const formEsqueciEmail = document.getElementById('forgot-step-email');
  const formEsqueciReset = document.getElementById('forgot-step-reset');
  const feedbackEsqueci = document.getElementById('forgot-feedback');
  const campoEsqueciEmail = document.getElementById('forgot-email');
  const campoEsqueciCodigo = document.getElementById('forgot-code');
  const campoNovaSenha = document.getElementById('forgot-new-password');
  const campoConfirmarNovaSenha = document.getElementById('forgot-confirm-password');
  const btnReenviarCodigo = document.getElementById('forgot-resend-btn');

  if (btnEsqueciSenha && modalEsqueci && modalEsqueci.dataset.bound !== 'true') {
    modalEsqueci.dataset.bound = 'true';
    let emailRecuperacao = '';
    let codigoLocalGerado = '';

    const exibirFeedbackEsqueci = (mensagem, tipo = 'info') => {
      if (!feedbackEsqueci) return;
      feedbackEsqueci.className = tipo === 'erro'
        ? 'rounded-xl p-3 font-body-sm text-body-sm bg-error-container text-on-error-container'
        : 'rounded-xl p-3 font-body-sm text-body-sm bg-primary-fixed/40 text-on-primary-fixed';
      feedbackEsqueci.textContent = mensagem;
      feedbackEsqueci.classList.remove('hidden');
    };

    const abrirModalEsqueci = () => {
      feedbackEsqueci?.classList.add('hidden');
      formEsqueciEmail?.classList.remove('hidden');
      formEsqueciReset?.classList.add('hidden');
      formEsqueciReset?.classList.remove('flex');
      const valorAtual = campoIdentificador?.value.trim() || '';
      if (valorAtual.includes('@') && campoEsqueciEmail) {
        campoEsqueciEmail.value = valorAtual;
      }
      modalEsqueci.classList.remove('hidden');
    };

    const fecharModalEsqueci = () => {
      modalEsqueci.classList.add('hidden');
    };

    btnEsqueciSenha.addEventListener('click', abrirModalEsqueci);
    btnFecharEsqueci?.addEventListener('click', fecharModalEsqueci);
    modalEsqueci.addEventListener('click', (evento) => {
      if (evento.target === modalEsqueci) fecharModalEsqueci();
    });

    btnReenviarCodigo?.addEventListener('click', () => {
      formEsqueciReset?.classList.add('hidden');
      formEsqueciReset?.classList.remove('flex');
      formEsqueciEmail?.classList.remove('hidden');
      feedbackEsqueci?.classList.add('hidden');
    });

    formEsqueciEmail?.addEventListener('submit', (evento) => {
      evento.preventDefault();
      const email = campoEsqueciEmail?.value.trim() || '';
      const usuarios = lerUsuariosLocais();
      const existe = usuarios.some((u) => u.email.toLowerCase() === email.toLowerCase());
      if (!existe) {
        exibirFeedbackEsqueci('Nenhum cadastro local encontrado com este e-mail. Crie uma conta ou use o Modo Demonstração.', 'erro');
        return;
      }

      emailRecuperacao = email;
      codigoLocalGerado = String(Math.floor(100000 + Math.random() * 900000));
      formEsqueciEmail.classList.add('hidden');
      formEsqueciReset?.classList.remove('hidden');
      formEsqueciReset?.classList.add('flex');
      if (campoEsqueciCodigo) campoEsqueciCodigo.value = codigoLocalGerado;
      exibirFeedbackEsqueci(`Código gerado localmente: ${codigoLocalGerado}`);
    });

    formEsqueciReset?.addEventListener('submit', (evento) => {
      evento.preventDefault();
      const codigo = campoEsqueciCodigo?.value.trim() || '';
      const novaSenha = campoNovaSenha?.value || '';
      const confirmacao = campoConfirmarNovaSenha?.value || '';

      if (codigo !== codigoLocalGerado) {
        exibirFeedbackEsqueci('Código inválido.', 'erro');
        return;
      }
      if (novaSenha.length < 8) {
        exibirFeedbackEsqueci('A nova senha precisa ter pelo menos 8 caracteres.', 'erro');
        return;
      }
      if (novaSenha !== confirmacao) {
        exibirFeedbackEsqueci('As senhas não conferem.', 'erro');
        return;
      }

      const usuarios = lerUsuariosLocais();
      const idx = usuarios.findIndex((u) => u.email.toLowerCase() === emailRecuperacao.toLowerCase());
      if (idx >= 0) {
        usuarios[idx].senha = novaSenha;
        salvarUsuariosLocais(usuarios);
      }

      if (campoIdentificador && emailRecuperacao) {
        campoIdentificador.value = emailRecuperacao;
      }
      if (campoSenhaLogin) campoSenhaLogin.value = '';
      exibirFeedbackEsqueci('Senha redefinida com sucesso!');
      setTimeout(() => {
        fecharModalEsqueci();
        formEsqueciReset.reset();
      }, 1000);
    });
  }

  formLogin.addEventListener('submit', (event) => {
    event.preventDefault();
    const identificador = campoIdentificador.value.trim();
    const senha = campoSenhaLogin.value;

    const usuarios = lerUsuariosLocais();
    const encontrado = usuarios.find(
      (u) => u.email.toLowerCase() === identificador.toLowerCase() && u.senha === senha
    );

    if (encontrado) {
      entrarModoDemo({
        id: encontrado.id,
        nome: encontrado.nome,
        email: encontrado.email,
        nomeFamilia: encontrado.nomeFamilia,
        nivel: encontrado.nivel,
        pontos: encontrado.pontos
      });
      return;
    }

    if (usuarios.length > 0) {
      alert('E-mail ou senha incorretos.');
      return;
    }

    const nomeBase = identificador.includes('@') ? identificador.split('@')[0] : identificador;
    entrarModoDemo({
      id: 'demo-user',
      nome: nomeBase || 'Usuário EcoLoop',
      email: identificador.includes('@') ? identificador : `${nomeBase}@ecoloop.app`,
      nomeFamilia: 'Família EcoLoop',
      nivel: 14,
      pontos: 1840
    });
  });
}
