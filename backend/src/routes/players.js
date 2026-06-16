import { Router } from 'express';
import * as processManager from '../services/processManager.js';

const router = Router();

function parsePlayersFromLogs(logs) {
  const players = { all: [], online: [] };
  for (let i = logs.length - 1; i >= 0; i--) {
    const msg = logs[i].message;
    const match = msg.match(/There are (\d+) of a max of \d+ players online: (.+)/);
    if (match) {
      const count = parseInt(match[1], 10);
      const names = match[2].trim();
      players.all = count > 0 ? names.split(/,\s*/).filter(Boolean) : [];
      players.online = [...players.all];
      break;
    }
  }
  return players;
}

router.get('/:id/players', async (req, res) => {
  try {
    const serverId = req.params.id;

    if (!processManager.isRunning(serverId)) {
      return res.json({ all: [], online: [] });
    }

    processManager.sendCommand(serverId, 'list');

    await new Promise(r => setTimeout(r, 800));

    const logs = processManager.getConsoleLogs(serverId);
    const players = parsePlayersFromLogs(logs);

    res.json(players);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
