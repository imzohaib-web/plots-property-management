# Property Desk — Seller Operations

Local Windows deployment for daily single-computer use. React frontend, Express backend, and MongoDB Atlas database `property_management`.

The Express backend serves both the API and the built React app from one local URL: **http://localhost:5001**.

> **Internal use only:** Property Desk has no login or user roles. It binds to `127.0.0.1` for local access only. Do not expose it to the internet or share it as a multi-user system without adding authentication and authorization.

---

## 1. Requirements

- **Windows 10 or Windows 11**
- **Node.js 18 or newer** (includes npm; tested with Node.js 24.11.0)
- **Google Chrome** (recommended; the launcher falls back to the default browser)
- **MongoDB Atlas** cluster (replica set, required for sale/update transactions)
- Internet access from the office computer to MongoDB Atlas
- The computer's IP allowed in the Atlas project IP Access List

No other runtime software is required.

---

## 2. What Is in This Folder

```text
property-management/
├─ backend/                  Express API + serves frontend/dist
│  ├─ .env                   Local secrets and config (never commit)
│  ├─ .env.example           Template
│  └─ server.js
├─ frontend/                 React + Vite app
│  ├─ .env                   Development API URL (localhost:5173 dev only)
│  ├─ .env.production        Production API URL: /api (same origin)
│  └─ dist/                  Production build served by the backend
├─ scripts/                  PowerShell launcher scripts
├─ logs/                     Backend log files (created at runtime)
├─ Start-PropertyDesk.cmd    One-click start
├─ Stop-PropertyDesk.cmd     Stop the running app
├─ Setup-PropertyDesk.cmd    First-time install and build
├─ Update-PropertyDesk.cmd   Stop, update dependencies, rebuild, start
└─ README.md
```

---

## 3. Environment Configuration

### Backend: `backend/.env`

Keep MongoDB credentials only here. Never copy them into frontend files, scripts, or Git.

```dotenv
NODE_ENV=development
PORT=5001
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-host>/property_management?retryWrites=true&w=majority
CORS_ORIGIN=http://localhost:5173
```

| Variable | Required | Notes |
| --- | --- | --- |
| `MONGO_URI` | Yes | **Must include `/property_management`** before the `?` query string. Without a database name, MongoDB defaults to `test`. |
| `PORT` | No | Defaults to `5001`. If changed, the launcher uses the new port automatically. |
| `NODE_ENV` | No | The launcher starts the backend with `NODE_ENV=production`, overriding this value only for the launched process. |
| `CORS_ORIGIN` | No for local | Local production is same-origin, so cross-origin access is not needed. Leave as-is. |

The launcher starts the backend in production mode on `127.0.0.1` and opens `http://localhost:5001`. The backend serves the built frontend and the API from the same origin; the production frontend calls `/api` (relative URL), so there is no localhost port/host mismatch.

Create `backend/.env` from `backend/.env.example` if it is missing. Replace the placeholders with your real Atlas credentials.

### Frontend: `frontend/.env.production`

```dotenv
VITE_API_BASE_URL=/api
```

This file contains no secrets. `frontend/.env` (`VITE_API_BASE_URL=http://localhost:5001/api`) is only for `npm run dev` on port 5173. Production builds always use the same-origin `/api` path.

---

## 4. First-Time Installation

1. Install Node.js 18+ (LTS) from <https://nodejs.org>. Confirm in Command Prompt:

   ```cmd
   node -v
   npm -v
   ```

2. Confirm `backend\.env` exists and has a valid `MONGO_URI` containing `/property_management`.

3. Open Command Prompt in the project folder (the folder containing `Setup-PropertyDesk.cmd`).

4. Run:

   ```cmd
   Setup-PropertyDesk.cmd
   ```

   This installs backend production dependencies, installs frontend dependencies, and builds `frontend\dist`.

5. Start the app:

   ```cmd
   Start-PropertyDesk.cmd
   ```

If `backend\.env` is missing, the setup script creates it from `.env.example` and stops so you can fill in the credentials. Run setup again after editing.

Optional manual backend test run (uses Atlas and creates/removes temporary test records):

```cmd
cd backend
npm test
```

---

## 5. Starting Property Desk

**One-click start:** double-click `Start-PropertyDesk.cmd`, or run it from Command Prompt.

```cmd
Start-PropertyDesk.cmd
```

What it does:

- Verifies Node.js, `backend\.env`, dependencies, and the frontend build.
- Starts the backend in production mode on `http://localhost:5001` in the background.
- Serves the built frontend and API from that single URL.
- Checks `/api/health` and waits until the database connection is confirmed.
- Opens Chrome to **http://localhost:5001**.
- If Property Desk is already running, it does not start a second instance; it opens the existing app.
- If startup or the database fails, it shows a useful error and writes details to `logs\backend.out.log` and `logs\backend.err.log`.

Useful commands:

```cmd
Start-PropertyDesk.cmd
Stop-PropertyDesk.cmd
```

To start without opening a browser:

```cmd
Start-PropertyDesk.cmd -NoBrowser
```

Health check: <http://localhost:5001/api/health> returns `200` with `"database":"connected"`, or `503` when the database is unavailable.

---

## 6. Stopping Property Desk

Run:

```cmd
Stop-PropertyDesk.cmd
```

Wait for any in-progress save to finish before stopping. The script stops only the backend process recorded in `.runtime\backend.pid`, then removes the PID file. Closing the browser does not stop the server; use `Stop-PropertyDesk.cmd`.

---

## 7. Updating the Application

1. Back up the database first (see Section 8), especially before major changes.
2. Replace/update the project files as needed, keeping `backend\.env` intact.
3. Run:

   ```cmd
   Update-PropertyDesk.cmd
   ```

The update script stops Property Desk, runs `npm ci` for backend production dependencies, runs `npm ci` and `npm run build` for the frontend, and starts the app again. It does **not** touch MongoDB data, run migrations, or run the seed script. If setup or build fails, the app is left stopped so a broken build is not served.

After an update, verify the health check and section counts in the app.

---

## 8. Backing Up the Database

The live database is MongoDB Atlas, database name **`property_management`**. No backup is automatic from these scripts.

**Recommended: Atlas Cloud Backup**

1. Sign in to MongoDB Atlas and open the cluster.
2. Enable **Continuous Cloud Backup** (or take an on-demand snapshot) and set a retention policy.
3. Before updates or risky changes, create an on-demand snapshot.

**Manual export (optional):** install MongoDB Database Tools and run from Command Prompt. Store the backup in a secure location; it contains business data and should not be committed to Git.

```cmd
mongodump --uri="mongodb+srv://<username>:<password>@<cluster-host>/property_management" --archive=property_management_backup.archive
```

Restore only deliberately, with the app stopped and Atlas access verified. Never run `npm run seed` as part of backup, restore, or routine updates.

---

## 9. Database and Data Safety

- Database name is explicitly **`property_management`** in `backend\.env`.
- Startup and update scripts never reset, reseed, migrate, or delete records.
- `backend\scripts\seedPlots.js` (`npm run seed`) is for initial provisioning only; do not run it against the live database.
- The existing baseline dataset is 3 projects and 35 plots (33 Available, 2 Sold).
- In `frontend`, never place MongoDB credentials or other server secrets in `.env` files; Vite exposes `VITE_*` variables to the browser.
- `.env` files are ignored by Git. Do not commit secrets.

---

## 10. API and Routes

- Frontend URL: `http://localhost:5001/` (routes `/plots`, `/plots/:id`, `/expenses` work on refresh via SPA fallback).
- API base: `http://localhost:5001/api`
- Health: `GET http://localhost:5001/api/health`
- Main API groups: `/api/plots`, `/api/expenses`, `/api/dashboard`.

Errors return `{ "success": false, "message": "..." }` without stack traces or internal MongoDB details.

---

## 11. Troubleshooting

| Symptom | What to check |
| --- | --- |
| `Node.js was not found` | Install Node.js 18+ and reopen Command Prompt. |
| `backend\.env is missing` or `MONGO_URI` error | Confirm `backend\.env` exists and `MONGO_URI` includes `/property_management` and valid credentials. |
| Backend fails its health check | Check internet access, Atlas IP Access List, Atlas cluster status, and `logs\backend.err.log`. |
| `Port 5001 is already in use` | Close the other program, or change `PORT` in `backend\.env` and start again. |
| Blank page or stale UI | Stop, run `Setup-PropertyDesk.cmd` (or `Update-PropertyDesk.cmd`), then start again. |
| App already running message | That is expected protection against duplicate instances; use `Stop-PropertyDesk.cmd` first if you need a fresh start. |
