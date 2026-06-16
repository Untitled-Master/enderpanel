import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { getServer } from '../database.js';

const router = Router();

const TEXT_EXTENSIONS = ['.txt', '.properties', '.json', '.yml', '.yaml', '.js', '.html', '.css', '.xml', '.log', '.cfg', '.conf'];

const upload = multer({ dest: 'C:\\Users\\belma\\ep\\uploads\\', preservePath: true });

router.get('/:id/files', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const dirPath = req.query.path
      ? path.join(server.path, req.query.path)
      : server.path;

    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    const files = entries
      .map(entry => {
        const fullPath = path.join(dirPath, entry.name);
        const stat = fs.statSync(fullPath);
        return {
          name: entry.name,
          path: path.relative(server.path, fullPath).replace(/\\/g, '/'),
          directory: entry.isDirectory(),
          size: entry.isFile() ? stat.size : null,
          modified: stat.mtime.toISOString(),
          editable: entry.isFile() && TEXT_EXTENSIONS.includes(path.extname(entry.name).toLowerCase()),
        };
      })
      .sort((a, b) => {
        if (a.directory && !b.directory) return -1;
        if (!a.directory && b.directory) return 1;
        return a.name.localeCompare(b.name);
      });

    res.json(files);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id/file', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const filePath = req.query.path
      ? path.join(server.path, req.query.path)
      : null;

    if (!filePath) return res.status(400).json({ error: 'File path required' });

    const content = fs.readFileSync(filePath, 'utf-8');
    res.json({ content, path: req.query.path });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/file', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const filePath = req.body.path
      ? path.join(server.path, req.body.path)
      : null;
    const { content } = req.body;

    if (!filePath) return res.status(400).json({ error: 'File path required' });

    fs.writeFileSync(filePath, content, 'utf-8');
    res.json({ message: 'File saved' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/upload', upload.single('file'), async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: 'Server not found' });
    }

    const uploadDir = req.query.path
      ? path.join(server.path, req.query.path)
      : server.path;

    const destPath = path.join(uploadDir, req.file.originalname);
    fs.renameSync(req.file.path, destPath);
    res.json({ message: 'File uploaded', file: req.file.originalname });
  } catch (err) {
    if (req.file) {
      try { fs.unlinkSync(req.file.path); } catch {}
    }
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id/file', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const filePath = req.query.path
      ? path.join(server.path, req.query.path)
      : null;

    if (!filePath) return res.status(400).json({ error: 'File path required' });

    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      fs.rmSync(filePath, { recursive: true, force: true });
    } else {
      fs.unlinkSync(filePath);
    }
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
