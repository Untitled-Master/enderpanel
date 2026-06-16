import { Router } from 'express';
import * as processManager from '../services/processManager.js';

const router = Router();

router.get('/:id/console', (req, res) => {
  const serverId = req.params.id;
  const logs = processManager.getConsoleLogs(serverId);

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  let lastIndex = logs.length;

  const interval = setInterval(() => {
    const currentLogs = processManager.getConsoleLogs(serverId);
    const newLogs = currentLogs.slice(lastIndex);
    if (newLogs.length > 0) {
      for (const log of newLogs) {
        res.write(`data: ${JSON.stringify(log)}\n\n`);
      }
      lastIndex = currentLogs.length;
    }
  }, 200);

  req.on('close', () => {
    clearInterval(interval);
  });
});

export default router;
