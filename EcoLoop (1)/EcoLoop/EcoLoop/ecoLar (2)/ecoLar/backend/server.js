const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mqtt = require('mqtt');
const path = require('path');
const { sequelize } = require('./config/database');

// Modelos (garante a criação das tabelas no SQLite)
require('./models/Usuario');
require('./models/Material');
require('./models/PontoDescarte');
require('./models/Descarte');

// Rotas
const usuarioRoutes = require('./routes/usuarioRoutes');
const materialRoutes = require('./routes/materialRoutes');
const pontoDescarteRoutes = require('./routes/pontoDescarteRoutes');
const descarteRoutes = require('./routes/descarteRoutes');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = 3000;
const MQTT_URL = process.env.MQTT_URL || 'mqtt://broker.hivemq.com:1883';
const MQTT_TOPIC = process.env.MQTT_TOPIC || 'reciclagem/salvador/teste123';
const MQTT_LEGACY_TOPIC = process.env.MQTT_LEGACY_TOPIC || 'ecocasa/residuos/peso';
const MQTT_DETECTION_TOPIC = process.env.MQTT_DETECTION_TOPIC || 'visao_do_lixo';

// Middlewares para leitura de JSON e formulários
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const rotasHtmlReact = {
  '/login.html': '/login',
  '/cadastro.html': '/cadastro',
  '/dashboard.html': '/dashboard',
  '/mapa_ecopontos.html': '/mapa',
  '/registro_descarte.html': '/registro',
  '/gamifica.html': '/gamificacao',
  '/configuracoes_perfil.html': '/perfil'
};

app.get(Object.keys(rotasHtmlReact), (req, res) => {
  res.redirect(302, rotasHtmlReact[req.path]);
});

// Interface React compilada
app.use(express.static(path.join(__dirname, 'dist')));
// Compatibilidade temporária com arquivos estáticos antigos
app.use(express.static(path.join(__dirname, 'public')));

// Armazena a última leitura recebida do ESP32
let ultimaLeitura = {
  dispositivo: 'ecocasa-esp32-01',
  peso: null,
  unidade: 'g',
  tipo_residuo: 'nao_identificado',
  atualizado_em: '--:--:--',
  recebida: false
};
let statusMqtt = 'connecting';
let ultimaDeteccaoObjeto = null;

// Endpoints da API
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/materiais', materialRoutes);
app.use('/api/pontoDescarte', pontoDescarteRoutes);
app.use('/api/descartes', descarteRoutes);

// Rota de teste
app.get('/api/teste', (req, res) => {
  res.json({ mensagem: 'Servidor EcoLar funcionando com sucesso!' });
});

// Rota para o frontend consultar o último peso via HTTP (opcional)
app.get('/api/peso', (req, res) => {
  res.json(ultimaLeitura);
});

app.post('/api/deteccoes', (req, res) => {
  const objeto = typeof req.body?.objeto_pt === 'string'
    ? req.body.objeto_pt.trim()
    : (typeof req.body?.objeto === 'string' ? req.body.objeto.trim() : '');
  const confianca = Number(req.body?.confianca);

  if (!objeto) {
    return res.status(400).json({ erro: 'Objeto não informado.' });
  }

  const payload = {
    objeto_pt: objeto,
    confianca: Number.isFinite(confianca) ? confianca : null,
    atualizado_em: new Date().toLocaleTimeString('pt-BR')
  };

  mqttClient.publish(MQTT_DETECTION_TOPIC, JSON.stringify(payload), { qos: 1 }, (error) => {
    if (error) {
      console.error('Erro ao publicar detecção:', error);
      return res.status(502).json({ erro: 'Não foi possível enviar a detecção ao MQTT.' });
    }
    res.status(201).json(payload);
  });
});

// Conexão em tempo real com o Frontend (Socket.io)
io.on('connection', (socket) => {
  console.log('Frontend conectado em tempo real! ID:', socket.id);
  socket.emit('mqtt-status', statusMqtt);
  if (ultimaLeitura.recebida) {
    socket.emit('dados-ecocasa', ultimaLeitura);
  }
  if (ultimaDeteccaoObjeto) {
    socket.emit('objeto-detectado', ultimaDeteccaoObjeto);
  }
});

// Conexão com o Broker MQTT (mesmo do ESP32)
const mqttClient = mqtt.connect(MQTT_URL);

function atualizarStatusMqtt(status) {
  statusMqtt = status;
  io.emit('mqtt-status', status);
}

mqttClient.on('connect', () => {
  console.log('Backend conectado ao Broker MQTT!');

  const topics = [...new Set([MQTT_TOPIC, MQTT_LEGACY_TOPIC, MQTT_DETECTION_TOPIC])];
  mqttClient.subscribe(topics, { qos: 1 }, (err) => {
    if (err) {
      console.error(`Erro ao assinar tópicos MQTT (${topics.join(', ')}):`, err);
      atualizarStatusMqtt('error');
      return;
    }
    console.log(`Escutando tópicos: ${topics.join(', ')}`);
    atualizarStatusMqtt('connected');
  });
});

mqttClient.on('reconnect', () => atualizarStatusMqtt('connecting'));
mqttClient.on('offline', () => atualizarStatusMqtt('disconnected'));
mqttClient.on('close', () => atualizarStatusMqtt('disconnected'));
mqttClient.on('error', (error) => {
  console.error('Erro na conexão MQTT:', error);
  atualizarStatusMqtt('error');
});

// Recebe o peso da balança e as detecções de objeto e envia ao Frontend.
mqttClient.on('message', (topic, message) => {
  try {
    const dados = JSON.parse(message.toString());

    if (topic === MQTT_DETECTION_TOPIC) {
      const mensagem = dados && dados.mensagem;
      const objeto = typeof dados === 'string'
        ? dados
        : (dados && (dados.objeto_pt || dados.objeto
          || (mensagem && (mensagem.objeto_pt || mensagem.objeto))));

      if (typeof objeto !== 'string' || !objeto.trim()) {
        console.warn('Detecção MQTT ignorada: objeto ausente no payload.');
        return;
      }

      const confiancaRecebida = dados && dados.confianca !== undefined
        ? dados.confianca
        : (mensagem && mensagem.confianca);
      const confianca = Number(confiancaRecebida);
      ultimaDeteccaoObjeto = {
        objeto: objeto.trim(),
        confianca: Number.isFinite(confianca) && confianca >= 0 && confianca <= 1
          ? confianca
          : null,
        atualizado_em: new Date().toLocaleTimeString('pt-BR')
      };
      io.emit('objeto-detectado', ultimaDeteccaoObjeto);
      console.log('Objeto recebido do serviço Visão do Lixo:', ultimaDeteccaoObjeto);
      return;
    }

    if (topic === MQTT_TOPIC) {
      const peso = Number(dados && dados.peso_kg);
      const material = dados && dados.material;

      if (!dados || typeof dados !== 'object' || !Number.isFinite(peso) || peso < 0
        || typeof material !== 'string' || !material.trim()) {
        console.warn('Leitura MQTT do ESP32 ignorada: material ou peso inválido.');
        return;
      }

      ultimaLeitura = {
        dispositivo: 'reciclagem-esp32',
        peso,
        unidade: 'kg',
        material: material.trim(),
        tipo_residuo: material.trim(),
        atualizado_em: new Date().toLocaleTimeString('pt-BR'),
        recebida: true
      };

      console.log('Novo registro recebido do ESP32:', ultimaLeitura);
      io.emit('dados-ecocasa', ultimaLeitura);
      return;
    }

    if (topic !== MQTT_LEGACY_TOPIC) return;
    const peso = Number(dados && dados.peso);
    const unidade = String((dados && dados.unidade) || 'g').toLowerCase();

    if (!dados || typeof dados !== 'object' || !Number.isFinite(peso) || peso < 0) {
      console.warn('Leitura MQTT ignorada: payload sem peso válido.');
      return;
    }

    if (unidade !== 'g' && unidade !== 'kg') {
      console.warn(`Leitura MQTT ignorada: unidade inválida (${unidade}).`);
      return;
    }

    ultimaLeitura = {
      dispositivo: dados.dispositivo || 'ecocasa-esp32-01',
      peso,
      unidade,
      material: dados.material || dados.tipo_residuo || 'nao_identificado',
      tipo_residuo: dados.tipo_residuo || 'nao_identificado',
      atualizado_em: new Date().toLocaleTimeString('pt-BR'),
      recebida: true
    };

    console.log('Novo registro recebido do ESP32:', ultimaLeitura);

    // Envia em tempo real para todas as telas abertas no navegador
    io.emit('dados-ecocasa', ultimaLeitura);

  } catch (error) {
    console.error('Erro ao processar mensagem MQTT:', error);
  }
});

// Tratamento de erro para JSON malformatado
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido no corpo da requisição' });
  }
  console.error(err);
  res.status(err.status || 500).json({ erro: 'Erro interno do servidor' });
});

// SPA React: envia a aplicação para rotas não relacionadas à API
app.use((req, res) => {
  if (req.method === 'GET' && req.accepts('html')) {
    return res.sendFile(path.join(__dirname, 'dist', 'index.html'), (error) => {
      if (error) {
        res.status(404).json({ erro: 'Interface React não encontrada. Execute npm run build.' });
      }
    });
  }
  res.status(404).json({ erro: 'Rota não encontrada' });
});

async function migrarPerfis() {
  const queryInterface = sequelize.getQueryInterface();
  const colunas = await queryInterface.describeTable('Usuarios');

  if (!colunas.nivel) {
    await queryInterface.addColumn('Usuarios', 'nivel', {
      type: require('sequelize').INTEGER,
      allowNull: false,
      defaultValue: 1
    });
  }
  if (!colunas.nomeFamilia) {
    await queryInterface.addColumn('Usuarios', 'nomeFamilia', {
      type: require('sequelize').STRING,
      allowNull: true
    });
  }
  if (!colunas.googleId) {
    await queryInterface.addColumn('Usuarios', 'googleId', {
      type: require('sequelize').STRING,
      allowNull: true
    });
  }
  if (!colunas.resetTokenHash) {
    await queryInterface.addColumn('Usuarios', 'resetTokenHash', {
      type: require('sequelize').STRING,
      allowNull: true
    });
  }
  if (!colunas.resetTokenExpira) {
    await queryInterface.addColumn('Usuarios', 'resetTokenExpira', {
      type: require('sequelize').DATE,
      allowNull: true
    });
  }

  const Usuario = require('./models/Usuario');
  const usuarios = await Usuario.findAll();
  for (const usuario of usuarios) {
    const partes = usuario.nome.trim().split(/\s+/).filter(Boolean);
    const sobrenome = partes.length > 1 ? partes[partes.length - 1] : partes[0];
    usuario.nivel = usuario.nivel || 1;
    usuario.nomeFamilia = usuario.nomeFamilia || `Família ${sobrenome}`;

    if (usuario.nome.trim().toLowerCase() === 'brenda santos') {
      usuario.nivel = 14;
      usuario.pontos = 1840;
      usuario.nomeFamilia = 'Família Santos';
    }
    await usuario.save();
  }

  console.log('Perfis e níveis dos usuários atualizados!');
}

// Sincronização do Banco de Dados e Inicialização do Servidor (HTTP + Socket.io)
migrarPerfis()
  .then(() => sequelize.sync())
  .then(() => {
    console.log('Base de dados SQLite sincronizada com sucesso!');
    server.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
  })
  .catch((error) => console.error('Erro ao conectar no banco de dados:', error));