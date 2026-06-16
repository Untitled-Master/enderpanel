import fs from 'fs';
import path from 'path';
import { spawn, execSync } from 'child_process';
import config from '../config.js';
import { getServer, updateServerStatus } from '../database.js';

const processes = new Map();
const consoles = new Map();
const logWatchers = new Map();

function resolveJava() {
  // Cross-platform Java detection
  const isWin = process.platform === 'win32';
  const javaExe = isWin ? 'java.exe' : 'java';

  // Windows: prefer known JDK paths over Oracle javapath shim
  if (isWin) {
    const winPaths = [
      'C:\\Program Files\\Java\\jdk-23\\bin\\java.exe',
      'C:\\Program Files\\Java\\jdk-25\\bin\\java.exe',
      'C:\\Program Files\\Java\\jdk-21\\bin\\java.exe',
      'C:\\Program Files\\Java\\jdk-17\\bin\\java.exe',
      'C:\\Program Files\\Eclipse Adoptium\\jdk-*-hotspot\\bin\\java.exe',
      'C:\\Program Files\\Eclipse Foundation\\jdk-*-hotspot\\bin\\java.exe',
    ];
    for (const p of winPaths) {
      if (p.includes('*')) {
        const dir = path.dirname(p);
        if (fs.existsSync(dir)) {
          const items = fs.readdirSync(dir);
          for (const item of items) {
            const full = path.join(dir, item, 'bin', 'java.exe');
            if (fs.existsSync(full)) return full;
          }
        }
      } else if (fs.existsSync(p)) {
        return p;
      }
    }
  } else {
    // Linux: search common JDK locations
    const linuxPaths = [
      '/usr/lib/jvm/*/bin/java',
      '/usr/lib/jvm/java-*-openjdk-*/bin/java',
      '/usr/lib/jvm/java-*-oracle-*/bin/java',
      '/usr/local/lib/jvm/*/bin/java',
    ];
    for (const pattern of linuxPaths) {
      try {
        const dir = path.dirname(pattern);
        const base = path.basename(pattern);
        if (fs.existsSync(dir)) {
          const items = fs.readdirSync(dir);
          for (const item of items) {
            if (item.includes('jdk') || item.includes('java')) {
              const full = path.join(dir, item, 'bin', 'java');
              if (fs.existsSync(full)) return full;
            }
          }
        }
      } catch {}
    }
    // Check /usr/libexec on macOS
    const macPath = '/usr/libexec/java_home';
    if (fs.existsSync(macPath)) {
      try {
        const home = execSync(macPath, { encoding: 'utf-8' }).trim();
        const full = path.join(home, 'bin', 'java');
        if (fs.existsSync(full)) return full;
      } catch {}
    }
  }

  // Search PATH for java/java.exe (skip Oracle javapath on Windows)
  const dirs = (process.env.PATH || '').split(path.delimiter);
  for (const dir of dirs) {
    if (!dir) continue;
    const exe = path.join(dir, javaExe);
    if (fs.existsSync(exe)) {
      if (isWin && exe.includes('javapath')) continue;
      return exe;
    }
  }

  return javaExe;
}

const JAVA = resolveJava();

function startLogWatcher(serverId, serverPath) {
  const logPath = path.join(serverPath, 'logs', 'latest.log');
  let lastSize = 0;

  const interval = setInterval(() => {
    try {
      if (!fs.existsSync(logPath)) return;
      const stats = fs.statSync(logPath);
      if (stats.size <= lastSize) return;

      const fd = fs.openSync(logPath, 'r');
      const buf = Buffer.alloc(stats.size - lastSize);
      fs.readSync(fd, buf, 0, buf.length, lastSize);
      fs.closeSync(fd);

      const data = buf.toString('utf-8');
      const lines = data.split('\n').filter(Boolean);
      const logs = consoles.get(serverId);
      if (logs) {
        for (const line of lines) {
          logs.push({ timestamp: new Date().toISOString(), message: line.replace(/\r/g, '') });
          if (logs.length > 1000) logs.shift();
        }
      }

      lastSize = stats.size;
    } catch {}
  }, 500);

  logWatchers.set(serverId, interval);
}

function stopLogWatcher(serverId) {
  const interval = logWatchers.get(serverId);
  if (interval) {
    clearInterval(interval);
    logWatchers.delete(serverId);
  }
}

export async function startServer(serverId) {
  const server = await getServer(serverId);
  if (!server) throw new Error('Server not found');
  if (processes.has(serverId)) throw new Error('Server is already running');

  const serverPath = path.join(config.paths.servers, server.name);
  const jarFile = findJar(serverPath);
  if (!jarFile) throw new Error('No server.jar found. Upload a Minecraft server jar via File Manager first.');

  const proc = spawn(JAVA, [
    `-Xmx${server.ram}M`,
    '-jar', jarFile,
    'nogui',
  ], {
    cwd: serverPath,
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, TERM: 'xterm' },
  });

  processes.set(serverId, {
    proc,
    pid: proc.pid,
    startTime: Date.now(),
  });

  const logs = [];
  const maxLogs = 3000;

  const onData = (data) => {
    const text = data.toString();
    const lines = text.split('\n').filter(Boolean);
    for (const line of lines) {
      logs.push({ timestamp: new Date().toISOString(), message: line.replace(/\r/g, '') });
      if (logs.length > maxLogs) logs.shift();
    }
  };

  proc.stdout.on('data', onData);
  proc.stderr.on('data', onData);

  consoles.set(serverId, logs);

  // Also tail the log file for complete output (connections, chat, etc.)
  startLogWatcher(serverId, serverPath);

  proc.on('exit', async (code, signal) => {
    stopLogWatcher(serverId);
    const crashedLogs = consoles.get(serverId);
    if (crashedLogs) {
      crashedLogs.push({ timestamp: new Date().toISOString(), message: `Process exited (code: ${code}, signal: ${signal})` });
    }
    processes.delete(serverId);
    await updateServerStatus(serverId, 'offline');
  });

  proc.on('error', async (err) => {
    stopLogWatcher(serverId);
    const crashedLogs = consoles.get(serverId);
    if (crashedLogs) {
      crashedLogs.push({ timestamp: new Date().toISOString(), message: `Process error: ${err.message}` });
    }
    processes.delete(serverId);
    await updateServerStatus(serverId, 'offline');
  });

  await updateServerStatus(serverId, 'running');
  return { pid: proc.pid };
}

export function stopServer(serverId) {
  const procData = processes.get(serverId);
  if (!procData) throw new Error('Server is not running');

  try {
    procData.proc.stdin.write('stop\n');
  } catch {
    procData.proc.kill();
  }

  setTimeout(() => {
    if (processes.has(serverId)) {
      try {
        processes.get(serverId).proc.kill();
      } catch {}
      processes.delete(serverId);
    }
  }, 10000);
}

export async function killServer(serverId) {
  const procData = processes.get(serverId);
  if (!procData) return;

  try {
    procData.proc.kill();
  } catch {}
  stopLogWatcher(serverId);
  processes.delete(serverId);

  await updateServerStatus(serverId, 'offline');
}

export function sendCommand(serverId, command) {
  const procData = processes.get(serverId);
  if (!procData) throw new Error('Server is not running');

  const logs = consoles.get(serverId);
  if (logs) {
    logs.push({ timestamp: new Date().toISOString(), message: `> ${command}` });
    if (logs.length > 1000) logs.shift();
  }

  procData.proc.stdin.write(command + '\n');
}

export function getConsoleLogs(serverId) {
  return consoles.get(serverId) || [];
}

export function isRunning(serverId) {
  return processes.has(serverId);
}

export function getProcessInfo(serverId) {
  const data = processes.get(serverId);
  if (!data) return null;
  return {
    pid: data.pid,
    uptime: Date.now() - data.startTime,
  };
}

function findJar(dir) {
  try {
    const files = fs.readdirSync(dir);
    return files.find(f => f === 'server.jar')
      || files.find(f => f.endsWith('.jar'));
  } catch {
    return null;
  }
}
