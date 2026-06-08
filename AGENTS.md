# AGENTS.md

## Cursor Cloud specific instructions

RestoPOS is a two-process JavaScript monorepo: **backend** (`server/`) and **frontend** (`client/`). There is no root `package.json`, database, or Docker setup.

### Services

| Service | Directory | Default port | Start command |
|---------|-----------|--------------|---------------|
| Backend (Express + Socket.IO) | `server/` | 3001 | `node index.js` |
| Frontend (Vite + React) | `client/` | 5173 | `npm run dev` |

Both must run for end-to-end testing. State is in-memory on the server; restarting the backend clears orders and inventory.

### Common commands

See `client/package.json` and `server/package.json` for scripts:

- **Lint** (client only): `cd client && npm run lint` — may report pre-existing ESLint issues; not a blocker for running the app.
- **Build** (client): `cd client && npm run build`
- **Tests**: `server/npm test` is a placeholder (`exit 1`); no automated test suite exists.

### Environment variables

- `PORT` — backend listen port (default `3001`)
- `VITE_SOCKET_URL` — optional build-time override for Socket.IO URL when frontend is hosted separately (e.g. Vercel)

### PINs (seeded in server)

- Admin: `1234`
- Kitchen: `1111`
- Cashier: `2222`

### Hello-world E2E check

1. Start backend and frontend (use separate tmux sessions).
2. Open `http://localhost:5173/menu/1` — add a dish and submit order.
3. Open `http://localhost:5173/garzon` — select a waiter; confirm the order appears on Mesa 1.

### Gotchas

- Tables 1–5 have waiter assignments; other table IDs may show "MESA CERRADA".
- Only one browser session can claim a table at a time (`claim_table`); use different tables for parallel customer demos.
- Frontend connects to `http://<hostname>:3001` by default (`client/src/hooks/useSocket.js`).
