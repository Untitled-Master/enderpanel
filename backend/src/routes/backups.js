import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import archiver from 'archiver';
import AdmZip from 'adm-zip';
import { getServer } from '../database.js';
import config from '../config.js';

const router = Router();

router.get('/:id/backups', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const backupDir = path.join(config.paths.backups, server.name);

    if (!fs.existsSync(backupDir)) {
      return res.json([]);
    }

    const files = fs.readdirSync(backupDir)
      .filter(f => f.endsWith('.zip'))
      .map(f => {
        const stat = fs.statSync(path.join(backupDir, f));
        return {
          name: f,
          size: stat.size,
          created: stat.birthtime.toISOString(),
          modified: stat.mtime.toISOString(),
        };
      })
      .sort((a, b) => new Date(b.created) - new Date(a.created));

    res.json(files);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/backup', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const backupName = `${server.name}-${timestamp}.zip`;
    const backupDir = path.join(config.paths.backups, server.name);
    const backupPath = path.join(backupDir, backupName);

    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    const output = fs.createWriteStream(backupPath);
    const archive = archiver('zip', { zlib: { level: 6 } });

    output.on('close', () => {
      res.json({ message: 'Backup created', name: backupName, size: archive.pointer() });
    });

    archive.on('error', (err) => {
      res.status(500).json({ error: err.message });
    });

    archive.pipe(output);
    archive.directory(server.path, false);
    archive.finalize();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/restore', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const { backup } = req.body;
    if (!backup) return res.status(400).json({ error: 'Backup name required' });

    const backupPath = path.join(config.paths.backups, server.name, backup);
    if (!fs.existsSync(backupPath)) {
      return res.status(404).json({ error: 'Backup not found' });
    }

    const zip = new AdmZip(backupPath);
    zip.extractAllOverwrite(server.path);
    res.json({ message: 'Backup restored' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id/backup', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const { backup } = req.body;
    if (!backup) return res.status(400).json({ error: 'Backup name required' });

    const backupPath = path.join(config.paths.backups, server.name, backup);

    if (fs.existsSync(backupPath)) {
      fs.unlinkSync(backupPath);
    }
    res.json({ message: 'Backup deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id/backup/download', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const backupName = req.query.name;
    if (!backupName) return res.status(400).json({ error: 'Backup name required' });

    const backupPath = path.join(config.paths.backups, server.name, backupName);
    if (!fs.existsSync(backupPath)) {
      return res.status(404).json({ error: 'Backup not found' });
    }

    res.download(backupPath, backupName);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
