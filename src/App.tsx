// strict route separation between 16:9 smart tv and phone host
// includes invisible top-right triple tap and opt-in debug bar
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

const navigate = useCallback(
(next: AppRoute) => {
const suffix = debugBar ? '?debug=1' : '';
window.history.pushState({}, '', `${next}${suffix}`);
window.scrollTo(0, 0);
setRoute(next);
},
[debugBar]
);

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
<div className="relative min-h-screen w-full bg-[#060911]">
{/* debug-only switcher bar hidden on normal tv and phone */}
{debugBar && (
<div
data-testid="debug-switcher"
className="sticky top-0 z-50 flex h-[38px] items-center justify-between border-b border-[#1E293B] bg-[#131C2E] px-3 text-xs"
>
<div className="flex items-center gap-1.5">
<span className="font-mono-num font-extrabold text-[#38BDF8]">
DEBUG
</span>
{(
[
['/', 'TV 16:9'],
['/host', 'Host Phone'],
['/studio', 'Split']
] as [AppRoute, string][]
).map(([path, label]) => (
<button
key={path}
type="button"
onClick={() => navigate(path)}
className={`rounded px-2.5 py-1 font-bold ${
route === path
? 'bg-[#2563EB] text-white'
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
hostIpInfo={hostIpInfo}
onBackToTv={() => navigate('/')}
/>
) : route === '/studio' ? (
<StudioSplitView
state={state}
connected={connected}
sendAction={sendAction}
hostIpInfo={hostIpInfo}
/>
) : (
<TvView
state={state}
topOffsetPx={debugBar ? 38 : 0}
onSecretHostOpen={() => navigate('/host')}
/>
)}

{/* tiny whisper-subtle debug toggle when bar is closed */}
{!debugBar && (
<button
type="button"
data-testid="debug-open-btn"
onClick={() => setDebugBar(true)}
className="fixed bottom-1.5 right-2 z-40 rounded px-1.5 py-0.5 font-mono-num text-[10px] text-white/20 transition-opacity hover:bg-white/10 hover:text-white/80"
>
debug
</button>
)}
</div>
);
}
