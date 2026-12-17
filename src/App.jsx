import React, { Component, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { initEcoLoopPage } from './legacy/script.js';

const PAGE_LOADERS = {
  'login.html': () => import('./legacy/login.html?raw'),
  'cadastro.html': () => import('./legacy/cadastro.html?raw'),
  'dashboard.html': () => import('./legacy/dashboard.html?raw'),
  'mapa_ecopontos.html': () => import('./legacy/mapa_ecopontos.html?raw'),
  'registro_descarte.html': () => import('./legacy/registro_descarte.html?raw'),
  'gamifica.html': () => import('./legacy/gamifica.html?raw'),
  'configuracoes_perfil.html': () => import('./legacy/configuracoes_perfil.html?raw')
};

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Erro inesperado ao renderizar a página.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen flex flex-col items-center justify-center p-8 text-center bg-surface text-on-surface">
          <h1 className="text-2xl font-bold mb-2">Algo deu errado</h1>
          <p className="text-on-surface-variant mb-4">{this.state.message}</p>
          <button
            type="button"
            className="px-6 py-2.5 rounded-full bg-primary text-on-primary font-bold"
            onClick={() => window.location.assign('/login')}
          >
            Recarregar EcoLoop
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}

function RequireAuth({ children }) {
  return localStorage.getItem('token') ? children : <Navigate to="/login" replace />;
}

function ReactPage({ page }) {
  const navigate = useNavigate();
  const [pageState, setPageState] = useState({ title: 'EcoLoop', html: '', bodyClass: '', scripts: [] });

  useEffect(() => {
    window.__ECOLOOP_NAVIGATE__ = navigate;
    window.initEcoLoopPage = initEcoLoopPage;
  }, [navigate]);

  useEffect(() => {
    let active = true;
    const loader = PAGE_LOADERS[page];
    if (!loader) {
      setPageState({
        title: 'EcoLoop',
        html: '<main style="padding:48px;text-align:center"><h1>Página indisponível</h1></main>',
        bodyClass: '',
        scripts: []
      });
      return () => {
        active = false;
      };
    }

    loader()
      .then((mod) => {
        if (!active) return;
        const parsed = new DOMParser().parseFromString(mod.default, 'text/html');
        const scriptsInline = Array.from(parsed.body.querySelectorAll('script:not([src])'))
          .map((script) => script.textContent)
          .filter((text) => text && text.trim());
        parsed.body.querySelectorAll('script').forEach((script) => script.remove());

        setPageState({
          title: parsed.title || 'EcoLoop',
          html: parsed.body.innerHTML,
          bodyClass: parsed.body.className || '',
          scripts: scriptsInline
        });
      })
      .catch(() => {
        if (!active) return;
        setPageState({
          title: 'EcoLoop',
          html: '<main style="padding:48px;text-align:center"><h1>Página indisponível</h1></main>',
          bodyClass: '',
          scripts: []
        });
      });

    return () => {
      active = false;
    };
  }, [page]);

  useEffect(() => {
    if (!pageState.html) return;
    document.title = pageState.title;
    document.body.className = pageState.bodyClass;

    const executaveis = [];
    pageState.scripts.forEach((code) => {
      const executavel = document.createElement('script');
      const precisaEscopo = /(?:^|\n)\s*(?:const|let)\s+/.test(code)
        && !/\bfunction\s+(?:updatePasswordStrength|togglePasswordVisibility|handleGroupTypeChange|switchMainTab)\b/.test(code);
      executavel.textContent = precisaEscopo ? `(function(){${code}\n})();` : code;
      document.body.appendChild(executavel);
      executaveis.push(executavel);
    });

    initEcoLoopPage();

    return () => {
      executaveis.forEach((el) => el.remove());
    };
  }, [pageState]);

  useEffect(() => {
    const interceptarNavegacao = (evento) => {
      const link = evento.target.closest('a[data-path], a[href]');
      if (!link) return;
      const destino = link.getAttribute('href');
      const rotas = {
        'login.html': '/login',
        '/login.html': '/login',
        'cadastro.html': '/cadastro',
        '/cadastro.html': '/cadastro',
        'dashboard.html': '/dashboard',
        '/dashboard.html': '/dashboard',
        'mapa_ecopontos.html': '/mapa',
        '/mapa_ecopontos.html': '/mapa',
        'registro_descarte.html': '/registro',
        '/registro_descarte.html': '/registro',
        'gamifica.html': '/gamificacao',
        '/gamifica.html': '/gamificacao',
        'configuracoes_perfil.html': '/perfil',
        '/configuracoes_perfil.html': '/perfil'
      };
      if (rotas[destino]) {
        evento.preventDefault();
        navigate(rotas[destino]);
      }
    };

    const container = document.getElementById('legacy-page');
    container?.addEventListener('click', interceptarNavegacao);
    return () => container?.removeEventListener('click', interceptarNavegacao);
  }, [pageState.html, navigate]);

  return <div id="legacy-page" className={pageState.bodyClass} dangerouslySetInnerHTML={{ __html: pageState.html }} />;
}

export default function App() {
  return (
    <ErrorBoundary>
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
    </ErrorBoundary>
  );
}
