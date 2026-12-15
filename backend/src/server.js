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

const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173';

const io = new Server(server, {
  cors: {
    origin: allowedOrigin,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
  },
});

app.set('io', io);

app.use(cors({ origin: allowedOrigin }));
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
