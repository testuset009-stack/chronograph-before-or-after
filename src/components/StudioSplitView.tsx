// studio split screen showing live tv and phone remote
// lets host rehearse or play from a single laptop
import { ArrowLeft } from 'lucide-react';
import { DICT } from '../game/i18n';
import { GameAction, GameState } from '../game/types';
import { HostView } from './HostView';
import { TvView } from './TvView';

interface StudioSplitViewProps {
state: GameState;
connected: boolean;
sendAction: (action: GameAction) => void;
hostIpInfo: { ip: string; port: number } | null;
onOpenRoute: (route: '/' | '/host' | '/studio') => void;
}

export function StudioSplitView({
state,
connected,
sendAction,
hostIpInfo,
onOpenRoute
}: StudioSplitViewProps) {
const t = DICT[state.settings.lang];

return (
<div className="grid min-h-screen w-full grid-cols-1 bg-[#08090E] xl:grid-cols-[1fr_420px]">
<div className="relative flex flex-col border-b border-white/10 xl:border-b-0 xl:border-r">
<div className="flex items-center justify-between bg-[#0D101B] px-4 py-2 text-xs text-[#94A3B8]">
<button
type="button"
onClick={() => onOpenRoute('/')}
className="inline-flex items-center gap-1.5 font-semibold text-[#F8F6F0] hover:text-[#E6B85C]"
>
<ArrowLeft className="h-3.5 w-3.5" />
{t.tvScreen}
</button>
<span className="font-semibold text-[#E6B85C]">
{t.studioSplit}
</span>
</div>
<div className="relative flex-1 overflow-hidden">
<TvView
state={state}
sendAction={sendAction}
hostIpInfo={hostIpInfo}
onOpenRoute={onOpenRoute}
compactMode={true}
/>
</div>
</div>

<div className="h-screen overflow-y-auto bg-[#0A0C14]">
<HostView
state={state}
connected={connected}
sendAction={sendAction}
embedded={true}
/>
</div>
</div>
);
}
