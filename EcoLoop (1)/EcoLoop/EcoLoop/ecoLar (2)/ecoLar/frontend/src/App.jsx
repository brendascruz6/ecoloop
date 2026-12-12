import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';

const api = async (url, options = {}) => {
  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(url, { ...options, headers });
  let data = null;
  try { data = await response.json(); } catch {}
  if (!response.ok) throw new Error(data?.erro || `Erro HTTP ${response.status}`);
  return data;
};

function Icon({ name, size = 20 }) {
  return <span className="material-symbols-outlined" style={{ fontSize: size }}>{name}</span>;
}

function Header() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const logout = () => {
    localStorage.clear();
    navigate('/login');
  };
  const links = [
    ['/dashboard', 'dashboard', 'Painel'],
    ['/mapa', 'map', 'Ecopontos'],
    ['/registro', 'recycling', 'Registrar'],
    ['/gamificacao', 'emoji_events', 'Gamificação'],
    ['/perfil', 'person', 'Perfil']
  ];

  return (
    <header className="site-header">
      <Link className="brand" to="/dashboard"><span className="brand-mark"><Icon name="eco" size={24} /></span><b>EcoLoop</b></Link>
      <button className="menu-button" type="button" aria-label="Abrir menu" onClick={() => setOpen(!open)}>
        <Icon name={open ? 'close' : 'menu'} />
      </button>
      <nav className={open ? 'nav-open' : ''}>
        {links.map(([to, icon, label]) => (
          <Link key={to} to={to} className={location.pathname === to ? 'active' : ''} onClick={() => setOpen(false)}>
            <Icon name={icon} size={18} /> {label}
          </Link>
        ))}
        <button type="button" className="logout" onClick={logout}><Icon name="logout" size={18} /> Sair</button>
      </nav>
    </header>
  );
}

function PageShell({ children }) {
  return <><Header /><main className="page-shell">{children}</main><footer className="footer">EcoLoop · Reciclagem com impacto real</footer></>;
}

function Login() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const result = await api('/api/usuarios/login', {
        method: 'POST',
        body: JSON.stringify({ email: identifier, senha: password })
      });
      localStorage.setItem('token', result.token);
      localStorage.setItem('user', JSON.stringify(result.usuario));
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-story">
        <span className="eyebrow"><i /> Reciclagem · Comunidade · Impacto</span>
        <h1>Gamifique a reciclagem com sua família e condomínio.</h1>
        <p>Transforme pequenos hábitos em conquistas compartilhadas e acompanhe seu impacto em tempo real.</p>
        <div className="impact-card"><Icon name="recycling" size={28} /><div><small>Comunidade ativa</small><strong>Mais de 1.400 kg reciclados este mês</strong></div></div>
      </section>
      <section className="auth-card">
        <h2>Bem-vindo de volta!</h2>
        <p className="muted">Acesse sua conta para continuar reciclando.</p>
        {error && <div className="alert">{error}</div>}
        <form onSubmit={submit}>
          <label>E-mail</label>
          <input type="email" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="email@exemplo.com" required />
          <label>Senha</label>
          <div className="password-input">
            <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
            <button type="button" aria-label="Mostrar senha" onClick={() => setShowPassword(!showPassword)}><Icon name={showPassword ? 'visibility_off' : 'visibility'} /></button>
          </div>
          <button className="primary-button" type="submit" disabled={loading}>{loading ? 'Entrando...' : 'Acessar Conta'} <Icon name="arrow_forward" /></button>
        </form>
        <p className="auth-switch">Ainda não tem conta? <Link to="/cadastro">Cadastre-se grátis</Link></p>
      </section>
    </main>
  );
}

function Cadastro() {
  const [form, setForm] = useState({ nome: '', email: '', senha: '', confirmacao: '', dataNascimento: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();
  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (form.senha.length < 8) return setError('A senha precisa ter pelo menos 8 caracteres.');
    if (form.senha !== form.confirmacao) return setError('As senhas não conferem.');
    try {
      await api('/api/usuarios', { method: 'POST', body: JSON.stringify({ nome: form.nome, email: form.email, senha: form.senha, dataNascimento: form.dataNascimento || null }) });
      setSuccess('Cadastro realizado com sucesso!');
      setTimeout(() => navigate('/login'), 700);
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <main className="auth-page compact">
      <section className="auth-card wide">
        <h1>Crie sua conta EcoLoop</h1>
        {error && <div className="alert">{error}</div>}
        {success && <div className="success">{success}</div>}
        <form onSubmit={submit}>
          <label>Nome completo</label><input name="nome" value={form.nome} onChange={update} required />
          <label>E-mail</label><input name="email" type="email" value={form.email} onChange={update} required />
          <label>Data de nascimento</label><input name="dataNascimento" type="date" value={form.dataNascimento} onChange={update} />
          <label>Senha</label><input name="senha" type="password" value={form.senha} onChange={update} minLength={8} required />
          <label>Confirmar senha</label><input name="confirmacao" type="password" value={form.confirmacao} onChange={update} required />
          <button className="primary-button" type="submit">Criar conta <Icon name="arrow_forward" /></button>
        </form>
        <p className="auth-switch">Já possui conta? <Link to="/login">Entrar</Link></p>
      </section>
    </main>
  );
}

function RequireAuth({ children }) {
  return localStorage.getItem('token') ? children : <Navigate to="/login" replace />;
}

function ReactPage({ page }) {
  const [content, setContent] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    const executarInline = (scripts) => {
      scripts.forEach((script) => {
        if (!script.textContent.trim()) return;
        const executavel = document.createElement('script');
        executavel.textContent = script.textContent;
        document.body.appendChild(executavel);
        executavel.remove();
      });
    };

    fetch(`/${page}`)
      .then((response) => {
        if (!response.ok) throw new Error('Não foi possível carregar a página.');
        return response.text();
      })
      .then((html) => {
        if (!active) return;
        const parsed = new DOMParser().parseFromString(html, 'text/html');
        document.title = parsed.title || 'EcoLoop';

        parsed.head.querySelectorAll('link, style').forEach((elemento) => {
          const novo = elemento.cloneNode(true);
          const chave = novo.getAttribute('href') || novo.textContent;
          if (!chave || !document.head.querySelector(`[data-react-page="${CSS.escape(chave)}"]`)) {
            novo.setAttribute('data-react-page', chave);
            document.head.appendChild(novo);
          }
        });

        parsed.head.querySelectorAll('script[src*="tailwindcss"]').forEach((script) => {
          if (!document.querySelector('script[data-react-tailwind]')) {
            const tailwind = document.createElement('script');
            tailwind.src = script.src;
            tailwind.setAttribute('data-react-tailwind', 'true');
            document.head.appendChild(tailwind);
          }
        });

        const tailwindConfig = parsed.head.querySelector('script#tailwind-config');
        if (tailwindConfig && !document.querySelector('script#tailwind-config')) {
          const config = document.createElement('script');
          config.id = 'tailwind-config';
          config.textContent = tailwindConfig.textContent;
          document.head.appendChild(config);
        }

        const scriptsInline = Array.from(parsed.body.querySelectorAll('script:not([src])'))
          .map((script) => script.cloneNode(true));
        parsed.body.querySelectorAll('script').forEach((script) => script.remove());

        setContent(parsed.body.innerHTML);
        window.requestAnimationFrame(() => {
          executarInline(scriptsInline);
          document.querySelectorAll('script[data-react-script="true"]').forEach((script) => script.remove());
          const script = document.createElement('script');
          script.src = '/script.js?v=react20261211';
          script.setAttribute('data-react-script', 'true');
          script.onload = () => document.dispatchEvent(new Event('DOMContentLoaded'));
          document.body.appendChild(script);
        });
      })
      .catch(() => setContent('<main style="padding:48px;text-align:center"><h1>Página indisponível</h1></main>'));

    return () => {
      active = false;
    };
  }, [page]);

  useEffect(() => {
    const interceptarNavegacao = (evento) => {
      const link = evento.target.closest('a[data-path], a[href]');
      if (!link) return;
      const destino = link.getAttribute('href');
      const rotas = {
        'login.html': '/login',
        'cadastro.html': '/cadastro',
        'dashboard.html': '/dashboard',
        'mapa_ecopontos.html': '/mapa',
        'registro_descarte.html': '/registro',
        'gamifica.html': '/gamificacao',
        'configuracoes_perfil.html': '/perfil'
      };
      if (rotas[destino]) {
        evento.preventDefault();
        navigate(rotas[destino]);
      }
    };

    const container = document.getElementById('legacy-page');
    container?.addEventListener('click', interceptarNavegacao);
    return () => container?.removeEventListener('click', interceptarNavegacao);
  }, [content, navigate]);

  return <div id="legacy-page" dangerouslySetInnerHTML={{ __html: content }} />;
}

function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/api/descartes/dashboard').then(setSummary).catch((err) => setError(err.message));
  }, []);

  return (
    <PageShell>
      <div className="page-heading"><div><span className="eyebrow">Visão geral</span><h1>Painel de sustentabilidade</h1></div></div>
      {error && <div className="alert">{error}</div>}
      <section className="stat-grid">
        <article className="stat-card"><Icon name="emoji_events" size={28} /><div><small>Pontos</small><strong>{summary?.pontos ?? '--'}</strong></div></article>
        <article className="stat-card"><Icon name="recycling" size={28} /><div><small>Resíduos</small><strong>{summary?.pesoTotalKg ?? '--'} kg</strong></div></article>
        <article className="stat-card"><Icon name="inventory_2" size={28} /><div><small>Descartes</small><strong>{summary?.totalDescartes ?? '--'}</strong></div></article>
      </section>
      <section className="content-grid">
        <article className="panel"><h2>Impacto por material</h2>
          {(summary?.porMaterial || []).map((item) => <div className="progress-row" key={item.material}><div><b>{item.material}</b><span>{item.pesoKg} kg</span></div><div className="progress"><i style={{ width: `${Math.min(100, item.pesoKg * 8)}%` }} /></div></div>)}
          {!summary?.porMaterial?.length && <p className="muted">Nenhum descarte registrado ainda.</p>}
        </article>
        <article className="panel highlight"><Icon name="volunteer_activism" size={32} /><h2>Continue fazendo a diferença</h2><p>Registre seus próximos resíduos e transforme cada ação em pontos.</p><Link className="primary-button" to="/registro">Registrar descarte</Link></article>
      </section>
    </PageShell>
  );
}

function Mapa() {
  const [pontos, setPontos] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/api/pontoDescarte').then(setPontos).catch((err) => setError(err.message));
  }, []);
  return (
    <PageShell>
      <div className="page-heading"><div><span className="eyebrow">Rede circular</span><h1>Ecopontos próximos</h1></div></div>
      {error && <div className="alert">{error}</div>}
      <section className="ecopoint-grid">
        {pontos.map((ponto) => (
          <article className="ecopoint-card" key={ponto.id}>
            <span className="ecopoint-icon"><Icon name="location_on" size={26} /></span>
            <h2>{ponto.nome}</h2><p>{ponto.endereco || 'Endereço não informado'}</p>
            <span className="status"><i /> Disponível</span>
          </article>
        ))}
        {!pontos.length && !error && <p className="muted">Nenhum ecoponto cadastrado.</p>}
      </section>
    </PageShell>
  );
}

function Registro() {
  const [materiais, setMateriais] = useState([]);
  const [pontos, setPontos] = useState([]);
  const [history, setHistory] = useState([]);
  const [materialId, setMaterialId] = useState('');
  const [pontoId, setPontoId] = useState('');
  const [peso, setPeso] = useState('');
  const [message, setMessage] = useState('');
  const [mqttStatus, setMqttStatus] = useState('Conectando...');
  const [mqttReading, setMqttReading] = useState(null);

  useEffect(() => {
    api('/api/materiais').then((data) => { setMateriais(data); if (data[0]) setMaterialId(String(data[0].id)); }).catch(() => {});
    api('/api/pontoDescarte').then(setPontos).catch(() => {});
    api('/api/descartes').then(setHistory).catch(() => {});
  }, []);

  useEffect(() => {
    const socket = io();
    socket.on('mqtt-status', (status) => setMqttStatus(status === 'connected' ? 'Balança conectada' : 'Conectando à balança...'));
    socket.on('dados-ecocasa', (data) => setMqttReading(data));
    return () => socket.disconnect();
  }, []);

  useEffect(() => {
    if (mqttReading?.peso !== undefined && mqttReading?.recebida) setPeso(String(mqttReading.peso));
  }, [mqttReading]);

  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    try {
      const result = await api('/api/descartes', { method: 'POST', body: JSON.stringify({ materialId: Number(materialId), pesoKg: Number(peso), pontoDescarteId: pontoId ? Number(pontoId) : null }) });
      setMessage(`${result.mensagem} Você ganhou ${result.descarte.pontosGanhos} pontos.`);
      setHistory(await api('/api/descartes'));
    } catch (err) {
      setMessage(err.message);
    }
  };

  return (
    <PageShell>
      <div className="page-heading"><div><span className="eyebrow">Nova coleta</span><h1>Registrar descarte</h1></div><span className="mqtt-status"><i className={mqttStatus.includes('conectada') ? 'on' : ''} /> {mqttStatus}</span></div>
      <section className="content-grid registration-grid">
        <article className="panel">
          {mqttReading?.recebida && <div className="reading"><Icon name="scale" /><div><small>Leitura da balança</small><strong>{mqttReading.peso} {mqttReading.unidade}</strong></div></div>}
          <form onSubmit={submit}>
            <label>Material</label><select value={materialId} onChange={(e) => setMaterialId(e.target.value)} required><option value="">Selecione</option>{materiais.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}</select>
            <label>Peso (kg)</label><input type="number" min="0.01" step="0.01" value={peso} onChange={(e) => setPeso(e.target.value)} required />
            <label>Ponto de descarte</label><select value={pontoId} onChange={(e) => setPontoId(e.target.value)}><option value="">Não informar</option>{pontos.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}</select>
            <button className="primary-button" type="submit"><Icon name="add_circle" /> Registrar descarte</button>
          </form>
          {message && <div className="alert">{message}</div>}
        </article>
        <article className="panel"><h2>Histórico recente</h2>{history.length ? history.map((item) => <div className="history-row" key={item.id}><span><Icon name="recycling" /></span><div><b>{item.Material?.nome || 'Material'}</b><small>{item.pesoKg} kg · {item.pontosGanhos} pontos</small></div></div>) : <p className="muted">Ainda não há descartes.</p>}</article>
      </section>
    </PageShell>
  );
}

function Gamificacao() {
  const [ranking, setRanking] = useState([]);
  useEffect(() => { api('/api/usuarios/ranking').then(setRanking).catch(() => setRanking([])); }, []);
  return (
    <PageShell>
      <div className="page-heading"><div><span className="eyebrow">Temporada de bairros</span><h1>Gamificação e competição</h1></div></div>
      <section className="content-grid">
        <article className="panel"><h2>Ranking da comunidade</h2>{ranking.map((item) => <div className="rank-row" key={item.id}><span className="rank">{item.posicao}</span><b>{item.nome}</b><strong>{item.pontos} XP</strong></div>)}{!ranking.length && <p className="muted">Faça login para visualizar o ranking.</p>}</article>
        <article className="panel highlight"><Icon name="workspace_premium" size={36} /><h2>Próxima conquista</h2><p>Complete 10 descartes para desbloquear o selo Guardião Verde.</p><div className="progress"><i style={{ width: '60%' }} /></div></article>
      </section>
    </PageShell>
  );
}

function Perfil() {
  const stored = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; } })();
  const [nome, setNome] = useState(stored.nome || '');
  const [dataNascimento, setDataNascimento] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => {
    api('/api/usuarios/me').then((profile) => { setNome(profile.nome || ''); setDataNascimento(profile.dataNascimento ? String(profile.dataNascimento).slice(0, 10) : ''); }).catch((err) => setMessage(err.message));
  }, []);
  const submit = async (event) => {
    event.preventDefault();
    try {
      const result = await api('/api/usuarios/me', { method: 'PUT', body: JSON.stringify({ nome, dataNascimento: dataNascimento || null }) });
      localStorage.setItem('user', JSON.stringify(result.usuario));
      setMessage(result.mensagem);
    } catch (err) {
      setMessage(err.message);
    }
  };
  return (
    <PageShell>
      <div className="page-heading"><div><span className="eyebrow">Conta</span><h1>Configurações do perfil</h1></div></div>
      <section className="profile-layout">
        <article className="profile-card"><div className="avatar"><Icon name="person" size={32} /></div><h2>{nome || 'Usuário EcoLoop'}</h2><p>{stored.email || ''}</p></article>
        <article className="panel"><form onSubmit={submit}><label>Nome</label><input value={nome} onChange={(e) => setNome(e.target.value)} required /><label>Data de nascimento</label><input type="date" value={dataNascimento} onChange={(e) => setDataNascimento(e.target.value)} /><button className="primary-button" type="submit">Salvar alterações</button></form>{message && <div className="alert">{message}</div>}</article>
      </section>
    </PageShell>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<ReactPage page="login.html" />} />
      <Route path="/cadastro" element={<ReactPage page="cadastro.html" />} />
      <Route path="/dashboard" element={<RequireAuth><ReactPage page="dashboard.html" /></RequireAuth>} />
      <Route path="/mapa" element={<RequireAuth><ReactPage page="mapa_ecopontos.html" /></RequireAuth>} />
      <Route path="/registro" element={<RequireAuth><ReactPage page="registro_descarte.html" /></RequireAuth>} />
      <Route path="/gamificacao" element={<RequireAuth><ReactPage page="gamifica.html" /></RequireAuth>} />
      <Route path="/perfil" element={<RequireAuth><ReactPage page="configuracoes_perfil.html" /></RequireAuth>} />
      <Route path="/login.html" element={<Navigate to="/login" replace />} />
      <Route path="/cadastro.html" element={<Navigate to="/cadastro" replace />} />
      <Route path="/dashboard.html" element={<Navigate to="/dashboard" replace />} />
      <Route path="/mapa_ecopontos.html" element={<Navigate to="/mapa" replace />} />
      <Route path="/registro_descarte.html" element={<Navigate to="/registro" replace />} />
      <Route path="/gamifica.html" element={<Navigate to="/gamificacao" replace />} />
      <Route path="/configuracoes_perfil.html" element={<Navigate to="/perfil" replace />} />
      <Route path="*" element={<Navigate to={localStorage.getItem('token') ? '/dashboard' : '/login'} replace />} />
    </Routes>
  );
}
