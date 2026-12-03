// strict route separation between smart tv and host phone
// optional debug bar toggles views via ?debug=1 or corner trigger
import { useCallback, useEffect, useState } from 'react';
import { HostView } from './components/HostView';
import { StudioSplitView } from './components/StudioSplitView';
import { TvView } from './components/TvView';
import { useGameSync } from './utils/sync';

type AppRoute = '/' | '/host' | '/studio';

function resolveRoute(): AppRoute {
const path = window.location.pathname.toLowerCase();
const params = new URLSearchParams(window.location.search);
const view = params.get('view');
if (path.startsWith('/host') || view === 'host') {
return '/host';
}
if (path.startsWith('/studio') || view === 'studio') {
return '/studio';
}
return '/';
}

function hasDebugQuery(): boolean {
const params = new URLSearchParams(window.location.search);
return (
params.get('debug') === '1' ||
window.location.pathname.toLowerCase().startsWith('/studio')
);
}

export default function App() {
const [route, setRoute] = useState<AppRoute>(resolveRoute);
const [debugBar, setDebugBar] = useState<boolean>(
hasDebugQuery
);
const { state, connected, sendAction, hostIpInfo } =
useGameSync();

useEffect(() => {
function onPop(): void {
setRoute(resolveRoute());
}
window.addEventListener('popstate', onPop);
return () => window.removeEventListener('popstate', onPop);
}, []);

const navigate = useCallback((next: AppRoute) => {
const suffix = debugBar ? '?debug=1' : '';
window.history.pushState({}, '', `${next}${suffix}`);
setRoute(next);
}, [debugBar]);

// keyboard shortcut D toggles debug switcher on desktop
useEffect(() => {
function onKey(e: KeyboardEvent): void {
const tag = (e.target as HTMLElement | null)?.tagName;
if (tag === 'INPUT' || tag === 'TEXTAREA') return;
if (e.key === 'd' || e.key === 'D') {
setDebugBar((prev) => !prev);
}
}
window.addEventListener('keydown', onKey);
return () => window.removeEventListener('keydown', onKey);
}, []);

return (
<div className="relative min-h-screen w-full bg-[#08090E]">
{/* debug-only switcher bar hidden on normal tv and phone */}
{debugBar && (
<div
data-testid="debug-switcher"
className="sticky top-0 z-50 flex items-center justify-between border-b border-amber-500/30 bg-[#14110B] px-3 py-1.5 text-xs"
>
<div className="flex items-center gap-1.5">
<span className="font-mono-num font-bold text-[#E6B85C]">
DEBUG
</span>
{(
[
['/', 'TV'],
['/host', 'Host'],
['/studio', 'Split']
] as [AppRoute, string][]
).map(([path, label]) => (
<button
key={path}
type="button"
onClick={() => navigate(path)}
className={`rounded-md px-2.5 py-1 font-semibold ${
route === path
? 'bg-[#E6B85C] text-[#08090E]'
: 'text-[#CBD5E1] hover:bg-white/10'
}`}
>
{label}
</button>
))}
</div>
<button
type="button"
onClick={() => setDebugBar(false)}
className="text-[#94A3B8] hover:text-white"
>
×
</button>
</div>
)}

{route === '/host' ? (
<HostView
state={state}
connected={connected}
sendAction={sendAction}
/>
) : route === '/studio' ? (
<StudioSplitView
state={state}
connected={connected}
sendAction={sendAction}
hostIpInfo={hostIpInfo}
/>
) : (
<TvView state={state} hostIpInfo={hostIpInfo} />
)}

{/* tiny unobtrusive debug toggle only when bar is hidden */}
{!debugBar && (
<button
type="button"
data-testid="debug-open-btn"
onClick={() => setDebugBar(true)}
className="fixed bottom-2 right-2 z-40 rounded px-2 py-1 font-mono-num text-[10px] text-white/25 transition-opacity hover:bg-white/10 hover:text-white/80"
>
debug
</button>
)}
</div>
);
}
