import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import readline from 'readline';
import crypto from 'crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function ask(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

async function main() {
  console.log('');
  console.log('  ┌───────────────────────────────────────────┐');
  console.log('  │        EnderPanel Setup Wizard            │');
  console.log('  └───────────────────────────────────────────┘');
  console.log('');

  // Create required directories
  const dirs = [
    path.join(__dirname, 'servers'),
    path.join(__dirname, 'backups'),
    path.join(__dirname, 'backend', 'data'),
  ];
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`  ✓ Created: ${path.relative(__dirname, dir)}`);
    }
  }

  // Create .env file if not exists
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) {
    const adminUser = await ask('  Admin username [admin]: ') || 'admin';
    const adminPass = await ask('  Admin password [admin123]: ') || 'admin123';
    const port = await ask('  Panel port [3001]: ') || '3001';
    const jwtSecret = crypto.randomBytes(32).toString('hex');

    const env = `# EnderPanel Configuration
PORT=${port}
JWT_SECRET=${jwtSecret}
ADMIN_USERNAME=${adminUser}
ADMIN_PASSWORD=${adminPass}
SERVERS_PATH=${path.join(__dirname, 'servers')}
BACKUPS_PATH=${path.join(__dirname, 'backups')}
DB_PATH=${path.join(__dirname, 'backend', 'data', 'enderpanel.db')}
`;
    fs.writeFileSync(envPath, env);
    console.log('  ✓ Created .env with your settings');
  } else {
    console.log('  ✓ .env already exists');
  }

  // Install dependencies
  console.log('');
  console.log('  Installing backend dependencies...');
  const { execSync } = await import('child_process');
  try {
    execSync('npm install', { cwd: path.join(__dirname, 'backend'), stdio: 'inherit' });
  } catch {}

  console.log('  Installing frontend dependencies...');
  try {
    execSync('npm install', { cwd: path.join(__dirname, 'frontend'), stdio: 'inherit' });
  } catch {}

  // Build frontend
  console.log('');
  console.log('  Building frontend...');
  try {
    execSync('npm run build', { cwd: path.join(__dirname, 'frontend'), stdio: 'inherit' });
    console.log('  ✓ Frontend built');
  } catch {
    console.log('  ✗ Frontend build failed (you can run "npm run build" later)');
  }

  console.log('');
  console.log('  ┌───────────────────────────────────────────┐');
  console.log('  │        Setup complete!                    │');
  console.log('  │                                           │');
  console.log('  │   Run: npm start                          │');
  console.log('  │   Or:  node backend/src/index.js          │');
  console.log('  └───────────────────────────────────────────┘');
  console.log('');

  rl.close();
}

main().catch(err => {
  console.error('Setup failed:', err);
  process.exit(1);
});
