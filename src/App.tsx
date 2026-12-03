// root router connecting tv screen host phone and studio
// shares one live websocket sync state across routes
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

export default function App() {
const [route, setRoute] = useState<AppRoute>(resolveRoute);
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
window.history.pushState({}, '', next);
setRoute(next);
}, []);

if (route === '/host') {
return (
<HostView
state={state}
connected={connected}
sendAction={sendAction}
onOpenRoute={navigate}
/>
);
}

if (route === '/studio') {
return (
<StudioSplitView
state={state}
connected={connected}
sendAction={sendAction}
hostIpInfo={hostIpInfo}
onOpenRoute={navigate}
/>
);
}

return (
<TvView
state={state}
sendAction={sendAction}
hostIpInfo={hostIpInfo}
onOpenRoute={navigate}
/>
);
}
