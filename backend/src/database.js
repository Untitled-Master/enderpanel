import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import config from './config.js';

let db = null;

function getDbDir() {
  return path.dirname(config.paths.db);
}

async function initDb() {
  const SQL = await initSqlJs();
  const dbDir = getDbDir();
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  if (fs.existsSync(config.paths.db)) {
    const buffer = fs.readFileSync(config.paths.db);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS servers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      path TEXT NOT NULL,
      ram INTEGER NOT NULL DEFAULT 1024,
      port INTEGER NOT NULL DEFAULT 25565,
      version TEXT NOT NULL DEFAULT 'latest',
      status TEXT NOT NULL DEFAULT 'offline',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  const cols = db.exec('PRAGMA table_info(servers)');
  const colNames = cols[0]?.values.map(v => v[1]) || [];
  if (!colNames.includes('version')) {
    db.run('ALTER TABLE servers ADD COLUMN version TEXT NOT NULL DEFAULT "latest"');
  }

  saveDb();
  return db;
}

export function saveDb() {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(config.paths.db, buffer);
}

export function getDb() {
  if (!db) throw new Error('Database not initialized');
  return db;
}

export async function getServer(id) {
  const d = getDb();
  const stmt = d.prepare('SELECT * FROM servers WHERE id = ?');
  stmt.bind([id]);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
}

export async function getAllServers() {
  const d = getDb();
  const results = d.exec('SELECT * FROM servers ORDER BY created_at DESC');
  if (results.length === 0) return [];
  const { columns, values } = results[0];
  return values.map(row => {
    const obj = {};
    columns.forEach((col, i) => { obj[col] = row[i]; });
    return obj;
  });
}

export async function runQuery(sql, params = []) {
  const d = getDb();
  d.run(sql, params);
  saveDb();
}

export async function insertServer(id, name, serverPath, ram, port, version = 'latest') {
  await runQuery(
    'INSERT INTO servers (id, name, path, ram, port, version, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, name, serverPath, ram, port, version, 'offline']
  );
}

export async function updateServerStatus(id, status) {
  await runQuery(
    'UPDATE servers SET status = ?, updated_at = datetime("now") WHERE id = ?',
    [status, id]
  );
}

export async function deleteServer(id) {
  await runQuery('DELETE FROM servers WHERE id = ?', [id]);
}

export async function serverExists(name) {
  const d = getDb();
  const stmt = d.prepare('SELECT id FROM servers WHERE name = ?');
  stmt.bind([name]);
  const exists = stmt.step();
  stmt.free();
  return exists;
}

export async function countServers(status = null) {
  const d = getDb();
  let sql = 'SELECT COUNT(*) as count FROM servers';
  if (status) {
    sql += ` WHERE status = '${status}'`;
  }
  const result = d.exec(sql);
  if (result.length > 0) {
    return result[0].values[0][0];
  }
  return 0;
}

export async function updateServer(id, fields) {
  const setClauses = [];
  const values = [];
  for (const [key, value] of Object.entries(fields)) {
    setClauses.push(`${key} = ?`);
    values.push(value);
  }
  if (setClauses.length === 0) return;
  values.push(id);
  await runQuery(
    `UPDATE servers SET ${setClauses.join(', ')}, updated_at = datetime("now") WHERE id = ?`,
    values
  );
}

export { initDb };
