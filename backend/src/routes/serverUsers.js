import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import config from '../config.js';
import { getServer } from '../database.js';
import * as processManager from '../services/processManager.js';

const router = Router();

function readJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return [];
    const content = fs.readFileSync(filePath, 'utf-8').trim();
    if (!content || content === '[]' || content === '') return [];
    return JSON.parse(content);
  } catch {
    return [];
  }
}

// ── Ops ──

router.get('/:id/ops', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });
    const opsPath = path.join(config.paths.servers, server.name, 'ops.json');
    res.json(readJsonSafe(opsPath));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/ops', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });
    const { player } = req.body;
    if (!player) return res.status(400).json({ error: 'Player name required' });

    if (processManager.isRunning(server.id)) {
      processManager.sendCommand(server.id, `op ${player}`);
    } else {
      const opsPath = path.join(config.paths.servers, server.name, 'ops.json');
      const ops = readJsonSafe(opsPath);
      if (!ops.find(o => o.name === player)) {
        ops.push({ name: player, uuid: '', level: 4, bypassesPlayerLimit: false });
        fs.writeFileSync(opsPath, JSON.stringify(ops, null, 2));
      }
    }
    res.json({ message: 'Operator added' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id/ops/:player', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });
    const { player } = req.params;

    if (processManager.isRunning(server.id)) {
      processManager.sendCommand(server.id, `deop ${player}`);
    } else {
      const opsPath = path.join(config.paths.servers, server.name, 'ops.json');
      const ops = readJsonSafe(opsPath).filter(o => o.name !== player);
      fs.writeFileSync(opsPath, JSON.stringify(ops, null, 2));
    }
    res.json({ message: 'Operator removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Whitelist ──

router.get('/:id/whitelist', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });
    const whitelistPath = path.join(config.paths.servers, server.name, 'whitelist.json');
    res.json(readJsonSafe(whitelistPath));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/whitelist', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });
    const { player } = req.body;
    if (!player) return res.status(400).json({ error: 'Player name required' });

    if (processManager.isRunning(server.id)) {
      processManager.sendCommand(server.id, `whitelist add ${player}`);
    } else {
      const whitelistPath = path.join(config.paths.servers, server.name, 'whitelist.json');
      const list = readJsonSafe(whitelistPath);
      if (!list.find(o => o.name === player)) {
        list.push({ name: player, uuid: '' });
        fs.writeFileSync(whitelistPath, JSON.stringify(list, null, 2));
      }
    }
    res.json({ message: 'Player whitelisted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id/whitelist/:player', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });
    const { player } = req.params;

    if (processManager.isRunning(server.id)) {
      processManager.sendCommand(server.id, `whitelist remove ${player}`);
    } else {
      const whitelistPath = path.join(config.paths.servers, server.name, 'whitelist.json');
      const list = readJsonSafe(whitelistPath).filter(o => o.name !== player);
      fs.writeFileSync(whitelistPath, JSON.stringify(list, null, 2));
    }
    res.json({ message: 'Player removed from whitelist' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Bans ──

router.get('/:id/bans', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });
    const bansPath = path.join(config.paths.servers, server.name, 'banned-players.json');
    res.json(readJsonSafe(bansPath));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/unban', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });
    const { player } = req.body;
    if (!player) return res.status(400).json({ error: 'Player name required' });

    if (processManager.isRunning(server.id)) {
      processManager.sendCommand(server.id, `pardon ${player}`);
    } else {
      const bansPath = path.join(config.paths.servers, server.name, 'banned-players.json');
      const bans = readJsonSafe(bansPath).filter(b => b.name !== player);
      fs.writeFileSync(bansPath, JSON.stringify(bans, null, 2));
    }
    res.json({ message: 'Player unbanned' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
