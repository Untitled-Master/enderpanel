import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..', '..');

export default {
  port: parseInt(process.env.PORT || '3001', 10),
  jwtSecret: process.env.JWT_SECRET || 'enderpanel-secret-change-me',
  jwtExpiresIn: '24h',
  admin: {
    username: process.env.ADMIN_USERNAME || 'admin',
    password: process.env.ADMIN_PASSWORD || 'admin123',
  },
  paths: {
    servers: process.env.SERVERS_PATH || path.join(root, 'servers'),
    backups: process.env.BACKUPS_PATH || path.join(root, 'backups'),
    db: process.env.DB_PATH || path.join(root, 'backend', 'data', 'enderpanel.db'),
  },
};
