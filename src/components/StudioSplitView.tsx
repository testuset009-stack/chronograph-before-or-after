// debug split showing 16:9 scaled tv beside phone remote
// lets developer test host and tv together on one screen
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
<div className="grid h-[calc(100vh-38px)] w-full grid-cols-1 bg-[#060911] xl:grid-cols-[1fr_430px]">
<div className="relative h-full w-full overflow-hidden border-b border-[#1E293B] xl:border-b-0 xl:border-r">
<TvView state={state} hostIpInfo={hostIpInfo} />
</div>

<div className="h-full overflow-y-auto bg-[#090D16]">
<HostView
state={state}
connected={connected}
sendAction={sendAction}
hostIpInfo={hostIpInfo}
embedded={true}
/>
</div>
</div>
);
}
