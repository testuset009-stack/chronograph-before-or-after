// debug studio split showing passive tv beside host remote
// used strictly for single-screen development and testing
import { GameAction, GameState } from '../game/types';
import { HostView } from './HostView';
import { TvView } from './TvView';

interface StudioSplitViewProps {
state: GameState;
connected: boolean;
sendAction: (action: GameAction) => void;
hostIpInfo: { ip: string; port: number } | null;
}

export function StudioSplitView({
state,
connected,
sendAction,
hostIpInfo
}: StudioSplitViewProps) {
return (
<div className="grid min-h-screen w-full grid-cols-1 bg-[#08090E] xl:grid-cols-[1fr_420px]">
<div className="relative flex flex-col overflow-hidden border-b border-white/10 xl:border-b-0 xl:border-r">
<TvView
state={state}
hostIpInfo={hostIpInfo}
compactMode={true}
/>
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
