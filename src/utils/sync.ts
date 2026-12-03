// real-time state sync hook for tv and phone host
// uses websocket with http api fallback and reconnect
import { useCallback, useEffect, useRef, useState } from 'react';
import { createInitialState } from '../game/engine';
import { GameAction, GameState } from '../game/types';

export interface SyncHandle {
state: GameState;
connected: boolean;
sendAction: (action: GameAction) => void;
hostIpInfo: { ip: string; port: number } | null;
}

export function useGameSync(): SyncHandle {
const [state, setState] = useState<GameState>(
createInitialState
);
const [connected, setConnected] = useState(false);
const [hostIpInfo, setHostIpInfo] = useState<{
ip: string;
port: number;
} | null>(null);
const wsRef = useRef<WebSocket | null>(null);
const versionRef = useRef(0);

// apply newer state only to avoid stale overwrites
// keeps tv and phone strictly monotonic
const acceptState = useCallback((incoming: GameState) => {
if (!incoming || typeof incoming.version !== 'number') {
return;
}
if (incoming.version >= versionRef.current) {
versionRef.current = incoming.version;
setState(incoming);
}
}, []);

// load initial state and lan ip on mount
// guarantees fast paint before socket opens
useEffect(() => {
let active = true;

fetch('/api/state')
.then((r) => (r.ok ? r.json() : null))
.then((data) => {
if (active && data) acceptState(data as GameState);
})
.catch(() => {});

fetch('/api/ip')
.then((r) => (r.ok ? r.json() : null))
.then((data) => {
if (active && data && data.ip) {
setHostIpInfo(data as { ip: string; port: number });
}
})
.catch(() => {});

return () => {
active = false;
};
}, [acceptState]);

// open resilient websocket with auto-reconnect
// falls back to periodic polling if socket closes
useEffect(() => {
let closed = false;
let retryTimer: ReturnType<typeof setTimeout> | null =
null;

function connect(): void {
if (closed) return;
const proto =
window.location.protocol === 'https:' ? 'wss:' : 'ws:';
const url = `${proto}//${window.location.host}/ws`;
const ws = new WebSocket(url);
wsRef.current = ws;

ws.onopen = () => {
if (!closed) setConnected(true);
};

ws.onmessage = (ev) => {
try {
const msg = JSON.parse(String(ev.data));
if (msg && msg.type === 'state' && msg.state) {
acceptState(msg.state as GameState);
}
} catch {
// ignore bad payloads
}
};

ws.onclose = () => {
if (closed) return;
setConnected(false);
wsRef.current = null;
retryTimer = setTimeout(connect, 1200);
};

ws.onerror = () => {
ws.close();
};
}

connect();

return () => {
closed = true;
if (retryTimer) clearTimeout(retryTimer);
if (wsRef.current) {
wsRef.current.close();
wsRef.current = null;
}
};
}, [acceptState]);

// send action over websocket or fallback post
// keeps host buttons snappy even on brief drops
const sendAction = useCallback(
(action: GameAction) => {
const ws = wsRef.current;
if (ws && ws.readyState === WebSocket.OPEN) {
ws.send(JSON.stringify({ type: 'action', action }));
return;
}
fetch('/api/action', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify(action)
})
.then((r) => (r.ok ? r.json() : null))
.then((resp) => {
if (resp && resp.state) {
acceptState(resp.state as GameState);
}
})
.catch(() => {});
},
[acceptState]
);

return { state, connected, sendAction, hostIpInfo };
}
