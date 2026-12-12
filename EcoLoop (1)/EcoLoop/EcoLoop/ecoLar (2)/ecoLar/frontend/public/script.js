document.addEventListener('DOMContentLoaded', () => {
  const estiloAbas = document.createElement('style');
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
    document.querySelectorAll('[data-user-family-name]').forEach((elemento) => elemento.textContent = `${primeiroNome} (${nomeFamilia})`);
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

    document.querySelectorAll('[data-member="Ana"]').forEach((elemento) => {
      elemento.dataset.member = primeiroNome;
    });
    document.querySelectorAll('[data-filter="Ana"]').forEach((elemento) => {
      elemento.dataset.filter = primeiroNome;
      if (elemento.textContent.trim() === 'Ana') elemento.textContent = primeiroNome;
    });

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

  const token = localStorage.getItem('token');
  if (token) {
    fetch('/api/usuarios/me', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((resposta) => resposta.ok ? resposta.json() : null)
      .then((usuario) => {
        if (usuario) {
          usuarioAutenticado = usuario;
          localStorage.setItem('user', JSON.stringify(usuario));
          aplicarNomeUsuario(usuario);
        }
      })
      .catch(() => {
        if (usuarioAutenticado) aplicarNomeUsuario(usuarioAutenticado);
      });
  } else if (usuarioAutenticado) {
    aplicarNomeUsuario(usuarioAutenticado);
  }

  if (document.getElementById('profile-settings-form')) {
    window.handleSaveSettings = async function() {
      const botao = document.getElementById('submit-btn');
      const status = document.getElementById('save-status');
      const novoNome = document.getElementById('display-name')?.value.trim();
      const novoNomeFamilia = document.getElementById('family-name')?.value.trim();
      if (!novoNome || !token) return;

      const textoOriginal = botao?.innerHTML;
      if (botao) {
        botao.disabled = true;
        botao.innerHTML = '<span class="material-symbols-outlined text-[20px] animate-spin">progress_activity</span> Gravando...';
      }

      try {
        const resposta = await fetch('/api/usuarios/me', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ nome: novoNome, nomeFamilia: novoNomeFamilia || null })
        });
        const resultado = await resposta.json();
        if (!resposta.ok) throw new Error(resultado.erro || 'Não foi possível salvar o nome.');

        usuarioAutenticado = resultado.usuario;
        localStorage.setItem('user', JSON.stringify(resultado.usuario));
        aplicarNomeUsuario(resultado.usuario);
        if (status) {
          status.classList.remove('hidden');
          status.classList.add('flex');
          setTimeout(() => {
            status.classList.remove('flex');
            status.classList.add('hidden');
          }, 4000);
        }
      } catch (erro) {
        alert(erro.message);
      } finally {
        if (botao) {
          botao.disabled = false;
          botao.innerHTML = textoOriginal;
        }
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

  document.addEventListener('click', (event) => {
    if (event.target.closest('#logout-btn, [data-action="logout"]')) {
      localStorage.clear();
      window.location.href = 'login.html';
    }
  });

  const formCadastro = document.getElementById('formCadastro');

  if (formCadastro) {
    const campoNome = document.getElementById('nome');
    const campoNomeFamilia = document.getElementById('nome-familia');
    const campoEmail = document.getElementById('email');
    const campoNascimento = document.getElementById('data_nascimento');
    const campoSenha = document.getElementById('password');
    const campoConfirmacao = document.getElementById('confirm-password');
    const botaoEnviar = formCadastro.querySelector('button[type="submit"]');
    let enviando = false;

    const validarConfirmacao = () => {
      campoConfirmacao.setCustomValidity(
        campoConfirmacao.value && campoConfirmacao.value !== campoSenha.value
          ? 'As senhas não conferem.'
          : ''
      );
    };

    campoSenha.addEventListener('input', validarConfirmacao);
    campoConfirmacao.addEventListener('input', validarConfirmacao);

    formCadastro.addEventListener('submit', async (event) => {
      event.preventDefault();

      if (enviando) return;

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

      const dados = {
        nome: campoNome.value.trim(),
        nomeFamilia: campoNomeFamilia?.value.trim() || null,
        email: campoEmail.value.trim(),
        senha: campoSenha.value,
        dataNascimento: campoNascimento.value || null
      };

      enviando = true;
      botaoEnviar.disabled = true;
      botaoEnviar.setAttribute('aria-busy', 'true');

      try {
        const resposta = await fetch('/api/usuarios', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(dados)
        });

        let resultado = null;
        try {
          resultado = await resposta.json();
        } catch {
          // A resposta pode não conter JSON, especialmente em erros do servidor.
        }

        if (resposta.status !== 200 && resposta.status !== 201) {
          const mensagemErro = resultado && typeof resultado.erro === 'string'
            ? resultado.erro
            : `Não foi possível concluir o cadastro (HTTP ${resposta.status}).`;
          alert(mensagemErro);
          return;
        }

        alert('Cadastro realizado com sucesso! Agora faça login.');
        window.location.href = 'login.html';
      } catch (erro) {
        console.error('Erro ao cadastrar usuário:', erro);
        alert(erro instanceof TypeError
          ? 'Não foi possível conectar ao servidor. Tente novamente.'
          : erro.message);
      } finally {
        enviando = false;
        botaoEnviar.disabled = false;
        botaoEnviar.removeAttribute('aria-busy');
      }
    });
  }

  const botoesGoogle = document.querySelectorAll('[data-google-auth="true"]');
  if (botoesGoogle.length) {
    let googleClientIdCache = null;

    const carregarScriptGoogle = () => new Promise((resolve, reject) => {
      if (window.google?.accounts?.oauth2) return resolve();
      const existente = document.querySelector('script[data-google-gsi="true"]');
      if (existente) {
        existente.addEventListener('load', () => resolve(), { once: true });
        existente.addEventListener('error', () => reject(new Error('Falha ao carregar Google Sign-In.')), { once: true });
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.setAttribute('data-google-gsi', 'true');
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Não foi possível carregar o serviço do Google.'));
      document.head.appendChild(script);
    });

    const autenticarComGoogleNoServidor = async (payload) => {
      const resposta = await fetch('/api/usuarios/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const resultado = await resposta.json().catch(() => null);
      if (!resposta.ok || !resultado?.token) {
        throw new Error(resultado?.erro || 'Não foi possível autenticar com o Google.');
      }
      localStorage.setItem('token', resultado.token);
      if (resultado.usuario) {
        localStorage.setItem('user', JSON.stringify(resultado.usuario));
      }
      window.location.href = 'dashboard.html';
    };

    const iniciarLoginGoogle = async (botao) => {
      if (botao.disabled) return;
      const textoOriginal = botao.innerHTML;
      botao.disabled = true;
      try {
        if (googleClientIdCache === null) {
          const configResp = await fetch('/api/usuarios/google-config');
          const config = await configResp.json().catch(() => ({}));
          googleClientIdCache = config?.clientId || '';
        }

        if (!googleClientIdCache) {
          alert('Para entrar com Google, configure GOOGLE_CLIENT_ID no arquivo .env do backend.');
          return;
        }

        await carregarScriptGoogle();
        const tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: googleClientIdCache,
          scope: 'openid email profile',
          callback: async (tokenResponse) => {
            if (tokenResponse?.error || !tokenResponse?.access_token) {
              alert('Autenticação com Google cancelada ou não autorizada.');
              return;
            }
            try {
              await autenticarComGoogleNoServidor({ accessToken: tokenResponse.access_token });
            } catch (erro) {
              alert(erro.message);
            }
          }
        });
        tokenClient.requestAccessToken({ prompt: 'select_account' });
      } catch (erro) {
        alert(erro.message || 'Erro ao iniciar login com Google.');
      } finally {
        botao.disabled = false;
        botao.innerHTML = textoOriginal;
      }
    };

    botoesGoogle.forEach((botao) => {
      if (botao.dataset.googleBound === 'true') return;
      botao.dataset.googleBound = 'true';
      botao.addEventListener('click', () => iniciarLoginGoogle(botao));
    });
  }

  const formLogin = document.getElementById('formLogin');
  if (!formLogin) return;

  const campoIdentificador = document.getElementById('login-identifier');
  const campoSenhaLogin = document.getElementById('login-password');
  const botaoLogin = formLogin.querySelector('button[type="submit"]');
  let autenticando = false;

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

    formEsqueciEmail?.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      const email = campoEsqueciEmail?.value.trim() || '';
      const btnSubmit = formEsqueciEmail.querySelector('button[type="submit"]');
      if (btnSubmit) btnSubmit.disabled = true;

      try {
        const resposta = await fetch('/api/usuarios/esqueci-senha', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        const resultado = await resposta.json().catch(() => ({}));
        if (!resposta.ok) {
          exibirFeedbackEsqueci(resultado.erro || 'Não foi possível solicitar o código.', 'erro');
          return;
        }

        emailRecuperacao = email;
        formEsqueciEmail.classList.add('hidden');
        formEsqueciReset?.classList.remove('hidden');
        formEsqueciReset?.classList.add('flex');

        if (resultado.codigoRecuperacao) {
          if (campoEsqueciCodigo) campoEsqueciCodigo.value = resultado.codigoRecuperacao;
          exibirFeedbackEsqueci(`Código gerado (modo local): ${resultado.codigoRecuperacao}. Válido por 15 minutos.`);
        } else {
          exibirFeedbackEsqueci(resultado.mensagem || 'Código enviado! Verifique seu e-mail.');
        }
      } catch {
        exibirFeedbackEsqueci('Erro de conexão ao solicitar recuperação de senha.', 'erro');
      } finally {
        if (btnSubmit) btnSubmit.disabled = false;
      }
    });

    formEsqueciReset?.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      const codigo = campoEsqueciCodigo?.value.trim() || '';
      const novaSenha = campoNovaSenha?.value || '';
      const confirmacao = campoConfirmarNovaSenha?.value || '';

      if (novaSenha.length < 8) {
        exibirFeedbackEsqueci('A nova senha precisa ter pelo menos 8 caracteres.', 'erro');
        return;
      }
      if (novaSenha !== confirmacao) {
        exibirFeedbackEsqueci('As senhas não conferem.', 'erro');
        return;
      }

      const btnSubmit = formEsqueciReset.querySelector('button[type="submit"]');
      if (btnSubmit) btnSubmit.disabled = true;

      try {
        const resposta = await fetch('/api/usuarios/redefinir-senha', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: emailRecuperacao || campoEsqueciEmail?.value.trim(),
            codigo,
            novaSenha
          })
        });
        const resultado = await resposta.json().catch(() => ({}));
        if (!resposta.ok) {
          exibirFeedbackEsqueci(resultado.erro || 'Não foi possível redefinir a senha.', 'erro');
          return;
        }

        if (campoIdentificador && emailRecuperacao) {
          campoIdentificador.value = emailRecuperacao;
        }
        if (campoSenhaLogin) campoSenhaLogin.value = '';
        exibirFeedbackEsqueci(resultado.mensagem || 'Senha redefinida com sucesso!');
        setTimeout(() => {
          fecharModalEsqueci();
          formEsqueciReset.reset();
        }, 1400);
      } catch {
        exibirFeedbackEsqueci('Erro de conexão ao redefinir a senha.', 'erro');
      } finally {
        if (btnSubmit) btnSubmit.disabled = false;
      }
    });
  }

  formLogin.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (autenticando) return;

    autenticando = true;
    botaoLogin.disabled = true;
    botaoLogin.setAttribute('aria-busy', 'true');

    try {
      const resposta = await fetch('/api/usuarios/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: campoIdentificador.value.trim(),
          senha: campoSenhaLogin.value
        })
      });

      let resultado = null;
      try {
        resultado = await resposta.json();
      } catch {
        // A resposta pode não conter JSON.
      }

      if (!resposta.ok || !resultado || !resultado.token) {
        alert(resultado && typeof resultado.erro === 'string'
          ? resultado.erro
          : 'E-mail ou senha incorretos. Verifique seus dados e tente novamente.');
        return;
      }

      localStorage.setItem('token', resultado.token);
      if (resultado.usuario) {
        localStorage.setItem('user', JSON.stringify(resultado.usuario));
      }
      window.location.href = 'dashboard.html';
    } catch (erro) {
      console.error('Erro ao fazer login:', erro);
      alert(erro instanceof TypeError
        ? 'Não foi possível conectar ao servidor. Tente novamente.'
        : 'Ocorreu um erro ao tentar entrar. Tente novamente.');
    } finally {
      autenticando = false;
      botaoLogin.disabled = false;
      botaoLogin.removeAttribute('aria-busy');
    }
  });
});
