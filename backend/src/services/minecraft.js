import fs from 'fs';
import path from 'path';
import https from 'https';
import { spawnSync } from 'child_process';
import { updateServerStatus, getServer } from '../database.js';

const MANIFEST_URL = 'https://launchermeta.mojang.com/mc/game/version_manifest.json';
const installProgress = new Map();

let javaMajor = 0;

export function detectJavaVersion() {
  try {
    const result = spawnSync('java', ['-version'], { encoding: 'utf-8' });
    const stderr = result.stderr || '';
    const match = stderr.match(/version "(\d+)/);
    if (match) {
      javaMajor = parseInt(match[1], 10);
    }
  } catch {}
}

function isCompatible(minecraftVersion) {
  // Versions 26.x+ or 1.21.5+ require Java 25+
  const modern = minecraftVersion.match(/^(\d+)\./);
  const major = modern ? parseInt(modern[1], 10) : 0;
  if (javaMajor > 0 && major >= 26) return javaMajor >= 25;
  // 1.21.5 and later also need Java 25+ (they use the new bundler format)
  if (javaMajor > 0 && /^1\.21\.[5-9]/.test(minecraftVersion)) return javaMajor >= 25;
  if (javaMajor > 0 && /^1\.21\.1\d/.test(minecraftVersion)) return javaMajor >= 25;
  return true;
}

function fetch(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        fetch(res.headers.location).then(resolve).catch(reject);
        return;
      }
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { reject(new Error('Failed to parse JSON')); }
      });
    }).on('error', reject);
  });
}

function downloadFile(url, dest, onProgress) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        file.close();
        fs.unlinkSync(dest);
        downloadFile(res.headers.location, dest, onProgress).then(resolve).catch(reject);
        return;
      }
      const total = parseInt(res.headers['content-length'] || '0', 10);
      let downloaded = 0;
      res.on('data', (chunk) => {
        downloaded += chunk.length;
        if (total && onProgress) onProgress(downloaded, total);
      });
      res.pipe(file);
      file.on('finish', () => { file.close(); resolve(); });
    }).on('error', (err) => {
      file.close();
      try { fs.unlinkSync(dest); } catch {}
      reject(err);
    });
  });
}

function addInstallLog(serverId, message) {
  const p = installProgress.get(serverId);
  if (p) p.logs.push({ timestamp: new Date().toISOString(), message, type: 'install' });
}

export async function installServer(serverId) {
  installProgress.set(serverId, { logs: [], done: false, error: null });

  try {
    const server = await getServer(serverId);
    if (!server) throw new Error('Server not found');

    addInstallLog(serverId, `Starting installation for ${server.name}...`);
    addInstallLog(serverId, `Resolving Minecraft version: ${server.version}...`);

    const manifest = await fetch(MANIFEST_URL);
    let version = server.version === 'latest'
      ? manifest.latest.release
      : server.version;

    if (!isCompatible(version)) {
      addInstallLog(serverId, `Java ${javaMajor} is too old for Minecraft ${version} (requires Java 25+). Falling back to 1.21.4...`);
      version = '1.21.4';
    }

    addInstallLog(serverId, `Selected version: ${version}`);

    const versionInfo = manifest.versions.find(v => v.id === version);
    if (!versionInfo) throw new Error(`Version ${version} not found`);

    addInstallLog(serverId, 'Fetching version metadata...');
    const versionMeta = await fetch(versionInfo.url);
    const jarUrl = versionMeta.downloads?.server?.url;
    if (!jarUrl) throw new Error(`No download URL for ${version}`);

    const jarPath = path.join(server.path, 'server.jar');
    addInstallLog(serverId, `Downloading server.jar (${version})...`);

    await downloadFile(jarUrl, jarPath, (curr, total) => {
      addInstallLog(serverId, `Downloading... ${Math.round(curr / 1048576)}MB / ${Math.round(total / 1048576)}MB`);
    });

    addInstallLog(serverId, 'Download complete. Accepting EULA...');
    const eulaPath = path.join(server.path, 'eula.txt');
    if (!fs.existsSync(eulaPath)) {
      fs.writeFileSync(eulaPath, 'eula=true\n');
    }
    addInstallLog(serverId, 'EULA accepted.');

    addInstallLog(serverId, 'Installation complete. Server is ready to start.');

    await updateServerStatus(serverId, 'offline');
    const p = installProgress.get(serverId);
    if (p) p.done = true;

  } catch (err) {
    addInstallLog(serverId, `Error: ${err.message}`);
    const p = installProgress.get(serverId);
    if (p) { p.done = true; p.error = err.message; }
    try { await updateServerStatus(serverId, 'error'); } catch {}
  }
}

export function getInstallProgress(serverId) {
  return installProgress.get(serverId) || { logs: [], done: true, error: null };
}

export function clearInstallProgress(serverId) {
  installProgress.delete(serverId);
}

export async function getVersions() {
  const manifest = await fetch(MANIFEST_URL);
  const allReleases = manifest.versions
    .filter(v => v.type === 'release')
    .map(v => ({ id: v.id, releaseTime: v.releaseTime }));

  const latest = manifest.latest.release;
  // Modern Minecraft versions are 26.x+ (requires Java 25+), older are 1.x.x
  const modernMatch = latest.match(/^(\d+)\./);
  const modernMajor = modernMatch ? parseInt(modernMatch[1], 10) : 0;

  let effectiveLatest = latest;
  let capped = false;
  if (javaMajor > 0 && modernMajor >= 26 && javaMajor < 25) {
    // Fall back to 1.21.4 (last version compatible with Java 21+)
    for (const v of allReleases) {
      if (v.id === '1.21.4') {
        effectiveLatest = v.id;
        break;
      }
    }
    if (!effectiveLatest) effectiveLatest = latest;
    capped = true;
  }

  return {
    latest: effectiveLatest,
    javaVersion: javaMajor,
    capped,
    versions: allReleases.slice(0, 50),
  };
}
