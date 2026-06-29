'use strict';
require('dotenv').config();

const http         = require('http');
const express      = require('express');
const { Server }   = require('socket.io');
const helmet       = require('helmet');
const cors         = require('cors');
const morgan       = require('morgan');
const connectDB    = require('./src/config/db');
const logger       = require('./src/utils/logger');
const errorHandler = require('./src/middleware/errorHandler');

const authRoutes       = require('./src/routes/auth.routes');
const menuRoutes       = require('./src/routes/menu.routes');
const orderRoutes      = require('./src/routes/order.routes');
const userRoutes       = require('./src/routes/user.routes');
const restaurantRoutes = require('./src/routes/restaurant.routes');

const app        = express();
const httpServer = http.createServer(app);
const PORT       = process.env.PORT || 5000;

// ── Socket.io ─────────────────────────────────────────────────────────────────
const allowedOriginsForSocket = (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',');
const io = new Server(httpServer, {
  cors: {
    origin:      allowedOriginsForSocket,
    credentials: true,
  },
});

// Expose io to controllers via req.app.get('io')
app.set('io', io);

io.on('connection', (socket) => {
  logger.info(`[socket] connected: ${socket.id}`);

  // Customer joins their order tracking room
  socket.on('join_order_room', (orderId) => {
    if (typeof orderId !== 'string' || !orderId.trim()) return;
    socket.join(`order_${orderId.trim()}`);
    logger.info(`[socket] ${socket.id} joined order_${orderId}`);
  });

  // Restaurant dashboard joins the kitchen room
  socket.on('join_restaurant_room', (restaurantId) => {
    if (typeof restaurantId !== 'string' || !restaurantId.trim()) return;
    socket.join(`restaurant_${restaurantId.trim()}`);
    logger.info(`[socket] ${socket.id} joined restaurant_${restaurantId}`);
  });

  socket.on('disconnect', () => {
    logger.info(`[socket] disconnected: ${socket.id}`);
  });
});

// ── Security headers

// CORS — allow configured origin (or all in dev)
const allowedOrigins = allowedOriginsForSocket;
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error(`CORS: origin ${origin} not allowed`));
  },
  credentials: true,
}));

// Request logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Body parsing
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check — no auth, no rate limit
app.get('/health', (_req, res) => res.json({ status: 'ok', env: process.env.NODE_ENV }));

// API routes
app.use('/api/auth',   authRoutes);
app.use('/api/menu',   menuRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/users',      userRoutes);
app.use('/api/restaurant', restaurantRoutes);

// 404
app.use((_req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

// Centralised error handler
app.use(errorHandler);

// Start
async function start() {
  await connectDB();
  httpServer.listen(PORT, () => {
    logger.info(`Meen Kudam API + Socket.io running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
  });
}

start();

module.exports = app;
