import { Router } from 'express';
import si from 'systeminformation';
import https from 'https';
import os from 'os';
import config from '../config.js';

const router = Router();

let cachedIp = null;
let lastFetch = 0;

function fetchPublicIp() {
  return new Promise((resolve, reject) => {
    if (cachedIp && Date.now() - lastFetch < 300000) {
      return resolve(cachedIp);
    }
    https.get('https://api.ipify.org?format=json', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          cachedIp = JSON.parse(data).ip;
          lastFetch = Date.now();
          resolve(cachedIp);
        } catch { resolve(null); }
      });
    }).on('error', () => resolve(null));
  });
}

router.get('/', async (req, res) => {
  try {
    const publicIp = await fetchPublicIp();

    const nets = os.networkInterfaces();
    let localIp = '127.0.0.1';
    for (const name of Object.keys(nets)) {
      for (const net of nets[name]) {
        if (net.family === 'IPv4' && !net.internal) {
          localIp = net.address;
          break;
        }
      }
    }

    const hostname = os.hostname();

    res.json({
      publicIp,
      localIp,
      hostname,
      port: config.port,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
