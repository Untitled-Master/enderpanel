import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import config from '../config.js';
import { getServer, updateServer } from '../database.js';
import * as processManager from '../services/processManager.js';
import generateServerProperties from '../utils/serverProperties.js';

const router = Router();

function parseProperties(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const props = {};
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    props[key] = val;
  }
  return props;
}

router.get('/:id/settings', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const propsPath = path.join(config.paths.servers, server.name, 'server.properties');
    let properties = {};
    if (fs.existsSync(propsPath)) {
      properties = parseProperties(propsPath);
    }

    res.json({
      ram: server.ram,
      port: server.port,
      properties,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/settings', async (req, res) => {
  try {
    const server = await getServer(req.params.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });

    if (processManager.isRunning(server.id)) {
      return res.status(400).json({ error: 'Stop the server before changing settings' });
    }

    const { ram, port, properties } = req.body;

    if (ram) {
      const ramNum = parseInt(ram, 10);
      if (ramNum < 512 || ramNum > 32768) {
        return res.status(400).json({ error: 'RAM must be between 512 and 32768 MB' });
      }
      await updateServer(server.id, { ram: ramNum });
    }

    if (port) {
      const portNum = parseInt(port, 10);
      if (portNum < 1024 || portNum > 65535) {
        return res.status(400).json({ error: 'Port must be between 1024 and 65535' });
      }
      await updateServer(server.id, { port: portNum });
    }

    if (properties) {
      const propsPath = path.join(config.paths.servers, server.name, 'server.properties');
      const propsContent = generateServerProperties(
        port || server.port,
        ram || server.ram,
        properties.motd || 'An EnderHost Server',
        properties
      );
      fs.writeFileSync(propsPath, propsContent);
    }

    const updated = await getServer(server.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
