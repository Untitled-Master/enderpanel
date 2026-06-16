import { Router } from 'express';
import si from 'systeminformation';
import { getAllServers } from '../database.js';
import * as processManager from '../services/processManager.js';
import { getInstallProgress } from '../services/minecraft.js';

const router = Router();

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

    const total = servers.length;
    const online = enriched.filter(s => s.running).length;
    const offline = total - online;

    const [cpu, mem, disk] = await Promise.all([
      si.currentLoad(),
      si.mem(),
      si.fsSize(),
    ]);

    res.json({
      servers: { total, online, offline, list: enriched },
      cpu: {
        usage: Math.round(cpu.currentLoad * 100) / 100,
        cores: cpu.cpus.length,
      },
      memory: {
        total: mem.total,
        used: mem.used,
        free: mem.free,
        usagePercent: Math.round((mem.used / mem.total) * 10000) / 100,
      },
      disk: disk.map(d => ({
        mount: d.mount,
        total: d.size,
        used: d.used,
        free: d.available,
        usagePercent: Math.round((d.used / d.size) * 10000) / 100,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
