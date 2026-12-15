import 'dotenv/config';
import os from 'node:os';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import deviceRoutes from './routes/deviceRoutes.js';
import locationRoutes from './routes/locationRoutes.js';
import simulationRoutes from './routes/simulationRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { resetSimulationFlags, stopAllSimulations } from './services/simulationService.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'replace_with_a_secure_secret') {
  console.error('JWT_SECRET is missing or still the placeholder. Set a long random value in backend/.env');
  process.exit(1);
}

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const isProduction = process.env.NODE_ENV === 'production';
// In development Vite may move to 5174, 5175… if 5173 is busy, so any localhost port is accepted.
const isLocalDevOrigin = (origin) => !isProduction && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);

app.disable('x-powered-by');
app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser clients (curl, ESP32 hardware) which send no Origin header.
      if (!origin || allowedOrigins.includes(origin) || isLocalDevOrigin(origin)) return callback(null, true);
      return callback(null, false);
    },
    allowedHeaders: ['Content-Type', 'Authorization', 'x-device-key'],
  })
);
// Student photos are sent as compressed data URLs, so allow a moderately sized body.
app.use(express.json({ limit: '2mb' }));

// Plain connectivity check for hardware (ESP32-C3) on the local network. No auth, no DB access.
app.get('/health', (_req, res) => {
  res.status(200).json({ success: true, message: 'Smart GPS Backend Connected' });
});

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    time: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/simulation', simulationRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use(notFound);
app.use(errorHandler);

async function start() {
  await connectDB();
  await resetSimulationFlags();
  // No host argument: Node binds to all interfaces (IPv4 0.0.0.0 and IPv6 ::), so both
  // localhost and the Mac's Wi-Fi IP work. Binding to '0.0.0.0' alone would drop IPv6 localhost (::1).
  const server = app.listen(PORT, () => {
    const devNote = isProduction ? '' : ' + any localhost port (development)';
    console.log(`API listening on http://localhost:${PORT}/api (CORS: ${allowedOrigins.join(', ')}${devNote})`);
    const lanUrls = Object.values(os.networkInterfaces())
      .flat()
      .filter((a) => a && a.family === 'IPv4' && !a.internal)
      .map((a) => `http://${a.address}:${PORT}/health`);
    if (lanUrls.length) console.log(`Reachable on the local network (for ESP32): ${lanUrls.join(', ')}`);
  });

  const shutdown = async (signal) => {
    console.log(`${signal} received – stopping simulations and shutting down`);
    await stopAllSimulations();
    server.close();
    await mongoose.disconnect();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start();
