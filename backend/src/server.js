require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');

const authRoutes = require('./routes/authRoutes');
const stockRoutes = require('./routes/stockRoutes');
const tacheRoutes = require('./routes/tacheRoutes');

const app = express();
const server = http.createServer(app);

const allowedOrigins = [
  process.env.FRONTEND_URL,
  process.env.CLIENT_URL,
  'https://taftaf-wms-fullstack.vercel.app',
  'http://localhost:5173',
]
  .filter(Boolean)
  .map((origin) => origin.replace(/\/$/, ''));

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ''))) {
      return callback(null, true);
    }
    return callback(new Error(`Origine non autorisée par CORS : ${origin}`));
  },
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  credentials: true,
};

const io = new Server(server, {
  cors: corsOptions,
});

app.set('io', io);

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json());

// Route de santé simple
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'TAF-TAF WMS API' });
});

// Routes API
app.use('/api/auth', authRoutes);
app.use('/api', stockRoutes);
app.use('/api', tacheRoutes);

// Gestion des connexions temps réel Socket.io
io.on('connection', (socket) => {
  console.log(`Client Socket.io connecté : ${socket.id}`);

  socket.on('disconnect', () => {
    console.log(`Client Socket.io déconnecté : ${socket.id}`);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Serveur TAF-TAF WMS démarré sur http://localhost:${PORT}`);
});
