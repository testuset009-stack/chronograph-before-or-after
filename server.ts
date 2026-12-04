// full-stack express and websocket server
// syncs host smartphone and big tv on port 3000
import express from 'express';
import http from 'http';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
applyGameAction,
createInitialState,
TEAM_COLORS
} from './src/game/engine';
import { GameAction, GameState, ThemeId } from './src/game/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// disk path for saving live show state
// keeps custom cards safe across restarts
const DATA_DIR = path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

if (!fs.existsSync(DATA_DIR)) {
try {
fs.mkdirSync(DATA_DIR, { recursive: true });
} catch {
// skip if read-only container fs
}
}

// load saved state or fall back to fresh show
// guards against broken json files
function loadState(): GameState {
const fresh = createInitialState();
try {
if (fs.existsSync(STATE_FILE)) {
const raw = fs.readFileSync(STATE_FILE, 'utf8');
const parsed = JSON.parse(raw) as Partial<GameState>;
if (
parsed &&
Array.isArray(parsed.teams) &&
parsed.teams.length > 0
) {
const rawTheme = parsed.settings?.theme;
const validTheme: ThemeId =
rawTheme === 'classic' ||
rawTheme === 'neon' ||
rawTheme === 'steampunk'
? rawTheme
: 'neon';

// assign clean palette colors so legacy saves never collide
// team 1 is always purple and team 2 is always blue
const cleanTeams = parsed.teams.map((tm, idx) => ({
id: tm.id,
name: tm.name,
color: TEAM_COLORS[idx % TEAM_COLORS.length],
score: tm.score || 0,
bestStreak: tm.bestStreak || 0
}));

const merged: GameState = {
...fresh,
...parsed,
teams: cleanTeams,
soloRecord:
typeof parsed.soloRecord === 'number'
? parsed.soloRecord
: 0,
newRecordBroken: Boolean(parsed.newRecordBroken),
settings: {
...fresh.settings,
...(parsed.settings || {}),
theme: validTheme
}
};
// recover if server stopped mid odometer spin
if (merged.phase === 'REVEALING') {
return applyGameAction(merged, {
type: 'complete_reveal'
});
}
return merged;
}
}
} catch {
// fall back to fresh initial state
}
return fresh;
}

// write current game state to json file
// runs async so requests stay instant
function saveState(state: GameState): void {
try {
fs.writeFile(
STATE_FILE,
JSON.stringify(state, null, 2),
() => {}
);
} catch {
// ignore non-fatal disk write errors
}
}

// find local lan ipv4 address for host qr url
// skips link-local 169.254 interfaces
function getLocalIp(): string {
const nets = os.networkInterfaces();
for (const name of Object.keys(nets)) {
const list = nets[name] || [];
for (const net of list) {
if (
net.family === 'IPv4' &&
!net.internal &&
!net.address.startsWith('169.254.')
) {
return net.address;
}
}
}
return '127.0.0.1';
}

let gameState: GameState = loadState();
let revealTimer: ReturnType<typeof setTimeout> | null =
null;

const app = express();
app.use(express.json({ limit: '2mb' }));

const httpServer = http.createServer(app);
const wss = new WebSocketServer({
server: httpServer,
path: '/ws'
});

// push latest state to every connected socket
// tv and phone update within milliseconds
function broadcastState(): void {
const payload = JSON.stringify({
type: 'state',
state: gameState
});
wss.clients.forEach((client) => {
if (client.readyState === WebSocket.OPEN) {
client.send(payload);
}
});
}

// apply action on server and broadcast result
// schedules reveal completion after odometer spin
function dispatchServerAction(
action: GameAction
): GameState {
const wasRevealing = gameState.phase === 'REVEALING';
const next = applyGameAction(gameState, action);
if (next === gameState) {
return gameState;
}
gameState = next;
saveState(gameState);
broadcastState();

if (
!wasRevealing &&
gameState.phase === 'REVEALING'
) {
if (revealTimer) {
clearTimeout(revealTimer);
}
// finish odometer roll after 2.35s on server
// works for both early reveal and auto-reveal at 0s
revealTimer = setTimeout(() => {
revealTimer = null;
if (gameState.phase === 'REVEALING') {
dispatchServerAction({ type: 'complete_reveal' });
}
}, 2350);
}

if (
action.type === 'reset_game' ||
action.type === 'start_game'
) {
if (revealTimer) {
clearTimeout(revealTimer);
revealTimer = null;
}
}

return gameState;
}

// run authoritative 1-second timer tick loop
// only ticks while active team is placing card
const tickInterval = setInterval(() => {
if (
gameState.status === 'PLAYING' &&
gameState.phase === 'PLACING' &&
gameState.timerRunning
) {
dispatchServerAction({ type: 'tick_timer' });
}
}, 1000);

// websocket connection listener for tv and host
// sends full state immediately upon joining
wss.on('connection', (ws) => {
ws.send(
JSON.stringify({
type: 'state',
state: gameState
})
);

ws.on('message', (raw) => {
try {
const msg = JSON.parse(String(raw));
if (msg && msg.type === 'action' && msg.action) {
dispatchServerAction(msg.action as GameAction);
}
} catch {
// skip malformed socket messages
}
});
});

// starterkit-compatible rest state endpoint
// lets polling clients read authoritative state
// serve scripted 75s hd demo on /demo
// keeps standalone canvas recorder page
app.get('/demo', (_req, res) => {
res.sendFile(
path.join(__dirname, 'public', 'demo.html')
);
});

app.get('/demo.js', (_req, res) => {
res.sendFile(
path.join(__dirname, 'public', 'demo.js')
);
});

app.get('/api/state', (_req, res) => {
res.json(gameState);
});

// return lan ip and port for host url banner
// helps connect phone on local wifi
app.get('/api/ip', (_req, res) => {
res.json({
ip: getLocalIp(),
port: PORT
});
});

// starterkit-compatible action endpoint
// supports http fallback when socket drops
app.post('/api/action', (req, res) => {
const action = req.body as GameAction;
if (!action || typeof action.type !== 'string') {
res.status(400).json({ ok: false, error: 'Bad action' });
return;
}
const updated = dispatchServerAction(action);
res.json({ ok: true, state: updated });
});

async function startServer(): Promise<void> {
if (!IS_PROD) {
const { createServer: createViteServer } = await import(
'vite'
);
const vite = await createViteServer({
server: { middlewareMode: true },
appType: 'spa'
});
app.use(vite.middlewares);
} else {
const distDir = path.join(__dirname, 'dist');
app.use(express.static(distDir));
app.get('*', (_req, res) => {
res.sendFile(path.join(distDir, 'index.html'));
});
}

httpServer.listen(PORT, '0.0.0.0', () => {
console.log(
`Chronograph server ready on http://0.0.0.0:${PORT}`
);
});
}

startServer();

function stopServer(): void {
clearInterval(tickInterval);
if (revealTimer) clearTimeout(revealTimer);
wss.close();
httpServer.close(() => {
process.exit(0);
});
}

process.on('SIGINT', stopServer);
process.on('SIGTERM', stopServer);
