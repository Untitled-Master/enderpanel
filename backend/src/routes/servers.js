import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import config from '../config.js';
import generateServerProperties from '../utils/serverProperties.js';
import * as processManager from '../services/processManager.js';
import { installServer, getInstallProgress, clearInstallProgress, getVersions } from '../services/minecraft.js';
import { getServer, getAllServers, insertServer, deleteServer, serverExists, updateServerStatus } from '../database.js';

const router = Router();

router.get('/versions', async (req, res) => {
  try {
    const data = await getVersions();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const servers = await getAllServers();
    const enriched = servers.map(s => {
      const proc = processManager.getProcessInfo(s.id);
      const install = getInstallProgress(s.id);
      return {
        ...s,
        running: processManager.isRunning(s.id),
        pid: proc?.pid || null,
        uptime: proc?.uptime || null,
        installing: s.status === 'installing' || (!install.done && s.status !== 'running'),
        installDone: install.done,
      };
    });
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const proc = processManager.getProcessInfo(server.id);
    const install = getInstallProgress(server.id);
    res.json({
      ...server,
      running: processManager.isRunning(server.id),
      pid: proc?.pid || null,
      uptime: proc?.uptime || null,
      installing: server.status === 'installing' || !install.done,
      installDone: install.done,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id/progress', (req, res) => {
  const serverId = req.params.id;
  const initial = getInstallProgress(serverId);

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  let lastIndex = initial.logs.length;

  const interval = setInterval(() => {
    const current = getInstallProgress(serverId);
    const newLogs = current.logs.slice(lastIndex);
    if (newLogs.length > 0) {
      for (const log of newLogs) {
        res.write(`data: ${JSON.stringify(log)}\n\n`);
      }
      lastIndex = current.logs.length;
    }
    if (current.done) {
      res.write(`data: ${JSON.stringify({ type: 'done', message: current.error ? 'Installation failed' : 'Installation complete' })}\n\n`);
      clearInterval(interval);
      res.end();
    }
  }, 200);

  req.on('close', () => {
    clearInterval(interval);
  });
});

router.post('/', async (req, res) => {
  try {
    const { name, ram = 1024, port = 25565, version = 'latest', settings = {} } = req.body;

    if (!name || !name.match(/^[a-zA-Z0-9_-]+$/)) {
      return res.status(400).json({ error: 'Invalid server name. Use letters, numbers, hyphens, underscores.' });
    }

    const exists = await serverExists(name);
    if (exists) return res.status(409).json({ error: 'Server name already exists' });

    const id = uuidv4();
    const serverPath = path.join(config.paths.servers, name);

    fs.mkdirSync(serverPath, { recursive: true });

    const props = generateServerProperties(port, ram, name, settings);
    fs.writeFileSync(path.join(serverPath, 'server.properties'), props);

    const resolvedVersion = version === 'latest'
      ? (await getVersions()).latest
      : version;

    await insertServer(id, name, serverPath, ram, port, resolvedVersion);

    installServer(id);

    const server = await getServer(id);
    res.status(201).json(server);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });

    if (processManager.isRunning(server.id)) {
      return res.status(400).json({ error: 'Stop the server before deleting' });
    }

    try { fs.rmSync(server.path, { recursive: true, force: true }); } catch {}
    await deleteServer(server.id);
    clearInstallProgress(server.id);
    res.json({ message: 'Server deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/start', async (req, res) => {
  try {
    const info = await processManager.startServer(req.params.id);
    res.json({ message: 'Server started', pid: info.pid });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/:id/stop', async (req, res) => {
  try {
    processManager.stopServer(req.params.id);
    res.json({ message: 'Server stopping' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/:id/restart', async (req, res) => {
  try {
    const id = req.params.id;
    processManager.stopServer(id);
    setTimeout(async () => {
      try { await processManager.startServer(id); } catch {}
    }, 3000);
    res.json({ message: 'Server restarting' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/:id/command', (req, res) => {
  const { command } = req.body;
  if (!command) return res.status(400).json({ error: 'Command required' });

  try {
    processManager.sendCommand(req.params.id, command);
    res.json({ message: 'Command sent' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
