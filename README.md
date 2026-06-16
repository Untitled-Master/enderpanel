<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Untitled-Master/enderpanel/master/media/logo-dark.svg">
  <img alt="EnderPanel" src="https://raw.githubusercontent.com/Untitled-Master/enderpanel/master/media/logo-light.svg" width="400">
</picture>

**EnderPanel** is a portable, self-hosted Minecraft server management panel. Create, configure, and manage Minecraft servers from a clean web UI — no Docker, no Kubernetes, no bloat. Works on Windows and Linux.

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js" />
  <img src="https://img.shields.io/badge/Java-21%2B-ED8B00?logo=openjdk" />
  <img src="https://img.shields.io/badge/license-MIT-blue" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react" />
</p>

---

> **Screenshots coming soon.** If you'd like to contribute screenshots, open a PR replacing the placeholder images in `media/`.

---

## Features

| Category | Capabilities |
|----------|-------------|
| **Server Management** | Create, start, stop, restart, delete multiple Minecraft servers |
| **One-Click Install** | Auto-downloads server jars from Mojang with Java version compatibility checks |
| **Console** | Real-time log streaming, command input, full crash/chat/join output |
| **Player Management** | View online players, kill, feed, heal, kick, give items (with item search) |
| **Permissions** | Manage operators, whitelist, and bans — works online (via commands) and offline (JSON edit) |
| **File Manager** | Browse, edit with Monaco editor, upload, download, delete server files |
| **Backups** | One-click backup creation and restore with archive management |
| **Settings GUI** | Visual editor for all `server.properties` fields — Performance, Gameplay, Players, World, Server sections |
| **Cracked Client Support** | `online-mode=false` by default for TLauncher / offline clients |
| **Resource Configuration** | Per-server RAM allocation and port settings |
| **Dark Theme** | Neutral gray palette, no blue tint, CSS custom properties |

---

## Quick Start

```bash
# Requirements
node -v     # >= 20
java -version  # >= 21 (for Minecraft 1.21.4) or >= 25 (for Minecraft 1.21.5+)

# Clone
git clone https://github.com/Untitled-Master/enderpanel.git
cd enderpanel

# Setup (interactive — sets admin credentials, port, secret)
node setup.js

# Run (production — builds frontend + starts server)
npm start
```

Open **http://localhost:3001** and log in.

---

## VPS Deployment (Ubuntu / Debian)

```bash
# Install dependencies
sudo apt update
sudo apt install -y nodejs openjdk-21-jre-headless git

# Clone
git clone https://github.com/Untitled-Master/enderpanel.git
cd enderpanel

# Setup
node setup.js

# Run
npm start

# Optional — run as a service with PM2
npm install -g pm2
pm2 start backend/src/index.js --name enderpanel
pm2 save
pm2 startup
```

The panel will be available on `http://<your-vps-ip>:3001`.

> **Firewall:** Make sure port 3001 (or your configured port) is open:
> ```bash
> sudo ufw allow 3001/tcp
> ```

### Port Forwarding for Minecraft

For each server, allow the Minecraft port (default 25565) through the firewall:

```bash
sudo ufw allow 25565/tcp
```

---

## Configuration

All settings can be configured via environment variables or a `.env` file in the project root.

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Web panel HTTP port |
| `JWT_SECRET` | auto-generated | Secret key for auth tokens |
| `ADMIN_USERNAME` | `admin` | Panel login username |
| `ADMIN_PASSWORD` | `admin123` | Panel login password |
| `SERVERS_PATH` | `./servers` | Directory for Minecraft server files |
| `BACKUPS_PATH` | `./backups` | Directory for backup archives |

Example `.env`:

```env
PORT=8080
JWT_SECRET=your-strong-secret-here
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your-password
SERVERS_PATH=/data/minecraft/servers
```

---

## Development

```bash
npm run dev
```

This runs both the backend (`http://localhost:3001`) and the frontend dev server (`http://localhost:5173`) concurrently with hot module replacement.

### Project Structure

```
enderpanel/
├── backend/             # Express API server
│   └── src/
│       ├── routes/      # API route handlers
│       ├── services/    # Business logic (Minecraft, process manager)
│       ├── middleware/   # Auth middleware
│       ├── utils/       # Server properties generator
│       ├── config.js    # App configuration
│       ├── database.js  # SQLite database layer
│       └── index.js     # Entry point
├── frontend/            # React + Vite UI
│   └── src/
│       ├── components/  # Reusable UI components
│       ├── pages/       # Route pages
│       ├── services/    # API client
│       ├── contexts/    # React contexts (theme)
│       ├── layouts/     # Layout components
│       └── hooks/       # Custom hooks
├── servers/             # Minecraft server data (gitignored)
├── backups/             # Backup archives (gitignored)
├── package.json         # Root scripts
├── setup.js             # Interactive setup wizard
└── README.md
```

---

## API Overview

All API routes are prefixed with `/api` and require JWT authentication (except `/api/auth/login`).

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/login` | POST | Authenticate and get token |
| `/api/dashboard` | GET | Dashboard stats (online servers, player counts) |
| `/api/system` | GET | System info (local IP, public IP, hostname) |
| `/api/servers` | GET | List all servers with status |
| `/api/servers` | POST | Create a new server |
| `/api/servers/:id` | GET | Get server details |
| `/api/servers/:id` | DELETE | Delete a server |
| `/api/servers/:id/start` | POST | Start server |
| `/api/servers/:id/stop` | POST | Stop server |
| `/api/servers/:id/restart` | POST | Restart server |
| `/api/servers/:id/command` | POST | Send console command |
| `/api/servers/:id/console` | GET | SSE console log stream |
| `/api/servers/:id/progress` | GET | SSE install progress stream |
| `/api/servers/:id/players` | GET | List online players |
| `/api/servers/:id/settings` | GET | Get server properties |
| `/api/servers/:id/settings` | PUT | Update server properties |
| `/api/servers/:id/ops` | GET/POST | List/add operators |
| `/api/servers/:id/ops/:player` | DELETE | Remove operator |
| `/api/servers/:id/whitelist` | GET/POST | List/add whitelist entries |
| `/api/servers/:id/whitelist/:player` | DELETE | Remove whitelist entry |
| `/api/servers/:id/bans` | GET | List banned players |
| `/api/servers/:id/unban` | POST | Unban a player |
| `/api/servers/:id/files` | GET | List server files |
| `/api/servers/:id/file` | GET/PUT/DELETE | Read/write/delete file |
| `/api/servers/:id/upload` | POST | Upload file |
| `/api/servers/:id/backups` | GET | List backups |
| `/api/servers/:id/backup` | POST/DELETE | Create/delete backup |
| `/api/servers/:id/restore` | POST | Restore backup |
| `/api/servers/versions` | GET | Available Minecraft versions |

---

## Port Mapping

- **Panel:** `3001` (configurable via `PORT`)
- **Dev Frontend:** `5173` (Vite dev server)
- **Minecraft Servers:** `25565` and up (configurable per server)

## License

[MIT](LICENSE)
