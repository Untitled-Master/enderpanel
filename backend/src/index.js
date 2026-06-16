import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import config from './config.js';
import { initDb } from './database.js';
import authMiddleware from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import dashboardRoutes from './routes/dashboard.js';
import systemRoutes from './routes/system.js';
import serverRoutes from './routes/servers.js';
import consoleRoutes from './routes/console.js';
import fileRoutes from './routes/files.js';
import backupRoutes from './routes/backups.js';
import playerRoutes from './routes/players.js';
import settingsRoutes from './routes/settings.js';
import serverUsersRoutes from './routes/serverUsers.js';
import { detectJavaVersion } from './services/minecraft.js';

async function main() {
  detectJavaVersion();
  await initDb();

  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '50mb' }));

  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', authMiddleware, dashboardRoutes);
  app.use('/api/system', authMiddleware, systemRoutes);
  app.use('/api/servers', authMiddleware, serverRoutes);
  app.use('/api/servers', authMiddleware, consoleRoutes);
  app.use('/api/servers', authMiddleware, fileRoutes);
  app.use('/api/servers', authMiddleware, backupRoutes);
  app.use('/api/servers', authMiddleware, playerRoutes);
  app.use('/api/servers', authMiddleware, settingsRoutes);
  app.use('/api/servers', authMiddleware, serverUsersRoutes);

  // Serve built frontend in production
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const distPath = path.resolve(__dirname, '..', '..', 'frontend', 'dist');
  if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api')) return;
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  const port = config.port;
  app.listen(port, '0.0.0.0', () => {
    console.log(`EnderPanel running on port ${port}`);
    if (fs.existsSync(distPath)) {
      console.log(`Frontend: http://localhost:${port}`);
    }
    console.log(`API:      http://localhost:${port}/api`);
  });
}

main().catch(console.error);
