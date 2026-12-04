// fixed 1920x1080 16:9 tv stage with neon, classic and steampunk themes
// fits cleanly on any screen including phones during debug switch
import { useEffect, useMemo, useRef, useState } from 'react';
import {
Crown,
Maximize2,
Minimize2,
Trophy,
Volume2,
VolumeX
} from 'lucide-react';
import {
BANK_LADDER,
getSlotBounds,
MAX_CHAIN
} from '../game/engine';
import {
DICT,
getCardFact,
getCardTitle
} from '../game/i18n';
import { GameState } from '../game/types';
import { chronoSound } from '../utils/sound';
import { ChronoCanvas } from './ChronoCanvas';
import { ChronoDialEmblem, PurpleFoxMark } from './FoxLogo';
import { NeonTimeline } from './NeonTimeline';
import { Odometer } from './Odometer';

const DESIGN_W = 1920;
const DESIGN_H = 1080;
const SAFE = 0.97;

interface TvViewProps {
state: GameState;
onSecretHostOpen?: () => void;
embedded?: boolean;
topOffsetPx?: number;
}

// compute exact 16:9 fit scale inside any viewport
// guarantees full tv stage fits inside narrow mobile screens
function computeStageBox(vw: number, vh: number): {
scale: number;
left: number;
top: number;
} {
const safeW = Math.max(240, vw);
const safeH = Math.max(180, vh);
const scale = Math.min(safeW / DESIGN_W, safeH / DESIGN_H) * SAFE;
const left = (safeW - DESIGN_W * scale) / 2;
const top = (safeH - DESIGN_H * scale) / 2;
return { scale, left, top };
}

// toggle fullscreen with webkit fallback for android tv
function toggleTvFullscreen(): void {
const doc = document as Document & {
webkitFullscreenElement?: Element | null;
webkitExitFullscreen?: () => Promise<void> | void;
};
const el = document.documentElement as HTMLElement & {
webkitRequestFullscreen?: () => Promise<void> | void;
};
const active =
document.fullscreenElement || doc.webkitFullscreenElement;

if (!active) {
if (el.requestFullscreen) {
el.requestFullscreen().catch(() => {});
} else if (el.webkitRequestFullscreen) {
el.webkitRequestFullscreen();
}
} else {
if (document.exitFullscreen) {
document.exitFullscreen().catch(() => {});
} else if (doc.webkitExitFullscreen) {
doc.webkitExitFullscreen();
}
}
}

export function TvView({
state,
onSecretHostOpen,
embedded = false,
topOffsetPx = 0
}: TvViewProps) {
const t = DICT[state.settings.lang];
const theme = state.settings.theme;
const isNeon = theme === 'neon';
const isSteam = theme === 'steampunk';
const isSolo = state.teams.length === 1;
const wrapRef = useRef<HTMLDivElement | null>(null);

// compute initial box synchronously so mobile never flashes clipped corner
const [stageBox, setStageBox] = useState(() => {
const vw =
typeof window !== 'undefined'
? window.visualViewport?.width || window.innerWidth
: DESIGN_W;
const vh =
typeof window !== 'undefined'
? (window.visualViewport?.height || window.innerHeight) -
topOffsetPx
: DESIGN_H;
return computeStageBox(vw, vh);
});

const lastSoundRef = useRef(0);
const secretTapsRef = useRef<number[]>([]);
const [soundUnlocked, setSoundUnlocked] = useState(false);
const [localMuted, setLocalMuted] = useState(false);
const [isFullscreen, setIsFullscreen] = useState(false);
const [flashKind, setFlashKind] = useState<
'none' | 'win' | 'loss'
>('none');
const [burstInfo, setBurstInfo] = useState<{
seq: number;
kind: 'none' | 'win' | 'jackpot' | 'loss';
}>({ seq: 0, kind: 'none' });
const [shakeKey, setShakeKey] = useState(0);

// compute uniform 16:9 tv scale on resize and orientation change
// clamps to real visualViewport so mobile always sees entire tv screen
useEffect(() => {
const el = wrapRef.current;
if (!el) return;

function rescale(): void {
if (!el) return;
const vpW = window.visualViewport?.width || window.innerWidth;
const vpH =
(window.visualViewport?.height || window.innerHeight) -
(embedded ? 0 : topOffsetPx);
const rect = el.getBoundingClientRect();
const vw = embedded
? rect.width || vpW
: Math.min(rect.width || vpW, vpW);
const vh = embedded
? rect.height || vpH
: Math.min(rect.height || vpH, vpH);
setStageBox(computeStageBox(vw, vh));
}

rescale();
const raf = requestAnimationFrame(rescale);
const ro = new ResizeObserver(rescale);
ro.observe(el);
window.addEventListener('resize', rescale);
window.addEventListener('orientationchange', rescale);
window.visualViewport?.addEventListener('resize', rescale);

return () => {
cancelAnimationFrame(raf);
ro.disconnect();
window.removeEventListener('resize', rescale);
window.removeEventListener('orientationchange', rescale);
window.visualViewport?.removeEventListener('resize', rescale);
};
}, [embedded, topOffsetPx]);

// mirror game status and theme onto body attributes
useEffect(() => {
const mapped =
state.status === 'LOBBY'
? 'title'
: state.status === 'PLAYING'
? 'playing'
: state.status === 'PAUSED'
? 'paused'
: 'gameover';
document.body.dataset.state = mapped;
document.body.dataset.theme = theme;
}, [state.status, theme]);

// track fullscreen state for start button highlight
useEffect(() => {
function onFs(): void {
const doc = document as Document & {
webkitFullscreenElement?: Element | null;
};
setIsFullscreen(
Boolean(
document.fullscreenElement ||
doc.webkitFullscreenElement
)
);
}
document.addEventListener('fullscreenchange', onFs);
document.addEventListener('webkitfullscreenchange', onFs);
return () => {
document.removeEventListener('fullscreenchange', onFs);
document.removeEventListener(
'webkitfullscreenchange',
onFs
);
};
}, []);

const effectiveMuted =
localMuted || state.settings.soundMuted;

// play procedural web audio cues and canvas bursts
useEffect(() => {
chronoSound.setMuted(effectiveMuted);
if (
state.soundSeq > lastSoundRef.current &&
state.soundCue !== 'none'
) {
lastSoundRef.current = state.soundSeq;
chronoSound.playCue(state.soundCue);

if (
state.soundCue === 'win' ||
state.soundCue === 'jackpot'
) {
setFlashKind('win');
setBurstInfo((b) => ({
seq: b.seq + 1,
kind:
state.soundCue === 'jackpot' ? 'jackpot' : 'win'
}));
} else if (
state.soundCue === 'loss' ||
state.soundCue === 'timeup'
) {
setFlashKind('loss');
setShakeKey((k) => k + 1);
setBurstInfo((b) => ({
seq: b.seq + 1,
kind: 'loss'
}));
}
}
}, [state.soundSeq, state.soundCue, effectiveMuted]);

useEffect(() => {
if (flashKind === 'none') return;
const id = setTimeout(() => setFlashKind('none'), 760);
return () => clearTimeout(id);
}, [flashKind]);

// unlock web audio on smart tv waiting screen tap
function onToggleTvSound(): void {
chronoSound.unlock();
if (!soundUnlocked) {
setSoundUnlocked(true);
setLocalMuted(false);
chronoSound.setMuted(false);
chronoSound.playSlot();
return;
}
setLocalMuted((m) => !m);
}

// invisible top-right triple tap opens host remote
function onSecretTap(): void {
const now = Date.now();
const recent = secretTapsRef.current.filter(
(ts) => now - ts < 900
);
recent.push(now);
secretTapsRef.current = recent;
if (recent.length >= 3 && onSecretHostOpen) {
secretTapsRef.current = [];
onSecretHostOpen();
}
}

const activeTeam =
state.teams[state.activeTeamIdx] || state.teams[0];

// reference anchor card shown as current starting point
const referenceCard = useMemo(() => {
if (state.lastResolvedCard) {
return state.lastResolvedCard;
}
const anchor = state.timeline.find((c) => c.isAnchor);
return anchor ? anchor.event : null;
}, [state.lastResolvedCard, state.timeline]);

// compute corridor text for selected or revealing slot
const corridorText = useMemo(() => {
const slotIdx =
state.phase === 'REVEALING' && state.revealResult
? state.revealResult.chosenSlot
: state.selectedSlot;
if (
slotIdx === null ||
slotIdx < 0 ||
state.timeline.length === 0
) {
return null;
}
const b = getSlotBounds(state.timeline, slotIdx);
if (b.minYear === null && b.maxYear !== null) {
return `${t.before} ${b.maxYear}`;
}
if (b.minYear !== null && b.maxYear === null) {
return `${t.after} ${b.minYear}`;
}
return `${b.minYear} — ${b.maxYear}`;
}, [
state.phase,
state.revealResult,
state.selectedSlot,
state.timeline,
t
]);

const timerRatio =
state.settings.timerDuration > 0
? Math.max(
0,
Math.min(1, state.timer / state.settings.timerDuration)
)
: 1;

const sortedWinners = useMemo(() => {
return [...state.teams].sort((a, b) => b.score - a.score);
}, [state.teams]);

const compactTeams = state.teams.length >= 4;

return (
<div
ref={wrapRef}
data-testid="tv-viewport-frame"
style={
embedded
? { contain: 'layout size style' }
: {
position: 'fixed',
left: 0,
right: 0,
bottom: 0,
top: `${topOffsetPx}px`,
contain: 'layout size style'
}
}
className={`${
embedded ? 'relative h-full w-full' : ''
} overflow-hidden ${
isNeon
? 'bg-[#030109]'
: isSteam
? 'bg-[#090503]'
: 'bg-[#060911]'
}`}
>
{/* invisible top-right triple tap shortcut */}
{onSecretHostOpen && (
<button
type="button"
aria-hidden="true"
tabIndex={-1}
onClick={onSecretTap}
className="fixed right-0 top-0 z-50 h-[110px] w-[110px] cursor-default opacity-0"
/>
)}

{/* fixed 1920x1080 16:9 tv broadcast stage */}
<div
id="tvStage"
key={shakeKey}
data-testid="tv-stage-16x9"
data-theme={theme}
style={{
width: `${DESIGN_W}px`,
height: `${DESIGN_H}px`,
position: 'absolute',
left: `${stageBox.left}px`,
top: `${stageBox.top}px`,
transform: `scale(${stageBox.scale})`,
transformOrigin: 'top left'
}}
className={`overflow-hidden rounded-[14px] border-2 text-[#F1F5F9] shadow-2xl ${
isNeon
? 'border-[#22D3EE]/50 bg-[#04020B] shadow-[0_0_50px_rgba(168,85,247,0.28)]'
: isSteam
? 'border-[#C87544]/75 bg-[#0F0805] shadow-[0_0_40px_rgba(200,117,68,0.2)]'
: 'border-[#1E293B] bg-[#090D16]'
} ${
shakeKey > 0 && state.phase === 'RESULT_LOSS'
? 'animate-chrono-shake'
: ''
}`}
>
<ChronoCanvas
burstSeq={burstInfo.seq}
burstKind={burstInfo.kind}
theme={theme}
/>

{flashKind !== 'none' && (
<div
aria-hidden="true"
className={`animate-flash-fade pointer-events-none absolute inset-0 z-30 ${
flashKind === 'win'
? isNeon
? 'bg-[#22D3EE]/30'
: isSteam
? 'bg-[#2DD4BF]/30'
: 'bg-emerald-400/35'
: 'bg-rose-500/40'
}`}
/>
)}

{/* waiting / lobby tv screen without any host address or mentions */}
{state.status === 'LOBBY' && (
<div className="relative z-10 flex h-full w-full flex-col justify-between p-[28px]">
<div className="flex items-center justify-between">
<div className="flex items-center gap-4">
{state.branding.showPurpleFox && (
<PurpleFoxMark size={86} />
)}
<div>
<div className="text-[26px] font-extrabold tracking-wide text-[#F8FAFC]">
{state.branding.brandName}
</div>
<div
className={`text-[17px] font-medium ${
isNeon
? 'text-[#A5B4FC]'
: isSteam
? 'text-[#D6B8A3]'
: 'text-[#94A3B8]'
}`}
>
{state.branding.tagline}
</div>
</div>
</div>

<div className="flex items-center gap-3">
{isSolo && (
<div
data-testid="tv-lobby-record"
className={`flex items-center gap-2 rounded-lg border-2 px-5 py-2 font-mono-num text-[20px] font-extrabold ${
isNeon
? 'border-[#EC4899]/75 bg-[#1C0A33] text-[#F9A8D4] shadow-[0_0_20px_rgba(236,72,153,0.3)]'
: isSteam
? 'border-[#2DD4BF]/70 bg-[#122622] text-[#99F6E4]'
: 'border-[#A855F7] bg-[#1E1B4B] text-[#E9D5FF]'
}`}
>
<Crown className="h-5 w-5" />
{t.soloRecordLabel.toUpperCase()}: {state.soloRecord}
</div>
)}
<div
className={`rounded-lg border-2 px-5 py-2 font-mono-num text-[20px] font-extrabold ${
isNeon
? 'border-[#22D3EE]/60 bg-[#0B0824] text-[#67E8F9] shadow-[0_0_20px_rgba(34,211,238,0.22)]'
: isSteam
? 'border-[#C87544]/80 bg-[#1B100B] text-[#F3E8DC]'
: 'border-[#1E293B] bg-[#131C2E] text-[#38BDF8]'
}`}
>
{t.round} 1–
{state.settings.targetRounds > 0
? state.settings.targetRounds
: '∞'}{' '}
·{' '}
{isSolo
? t.soloModeTag.toUpperCase()
: `${state.teams.length} ${
state.settings.lang === 'uk'
? state.teams.length <= 4
? 'КОМАНДИ'
: 'КОМАНД'
: 'TEAMS'
}`}
</div>
</div>
</div>

{/* centered title hero */}
<div className="flex flex-1 flex-col items-center justify-center gap-9">
<h1
className="font-display text-center text-[88px] font-black leading-none tracking-[3px] text-[#F8FAFC]"
style={{
textShadow: isNeon
? '0 0 28px rgba(34,211,238,0.55), 0 8px 0 #04020B'
: isSteam
? '0 6px 0 #0A0604, 0 12px 24px rgba(0,0,0,0.8)'
: '0 6px 0 #060911, 0 12px 28px rgba(6,9,17,0.75)'
}}
>
{t.gameTitle}{' '}
<span
className={
isNeon
? 'text-[#22D3EE]'
: isSteam
? 'text-[#E0915E]'
: 'text-[#38BDF8]'
}
style={
isNeon
? {
textShadow:
'0 0 32px rgba(236,72,153,0.85), 0 0 16px rgba(34,211,238,0.8)'
}
: undefined
}
>
{t.gameSubtitle}
</span>
</h1>

{/* central studio plaque with dial and teams */}
<div
className={`flex items-center gap-12 rounded-[26px] border-3 px-14 py-9 ${
isNeon
? 'border-[#22D3EE]/70 bg-[#0B0722] shadow-[0_0_48px_rgba(34,211,238,0.22),0_16px_0_rgba(4,2,11,0.75)]'
: isSteam
? 'border-[#C87544] bg-[#1A100B] shadow-[0_14px_0_rgba(10,6,4,0.8)]'
: 'border-[#1E293B] bg-[#111827] shadow-[0_14px_0_rgba(6,9,17,0.55)]'
}`}
>
<div className="relative">
{isNeon && (
<div
aria-hidden="true"
className="animate-neon-spin pointer-events-none absolute -inset-3 rounded-full border-2 border-dashed border-[#EC4899]/45"
/>
)}
{isSteam && (
<div
aria-hidden="true"
className="animate-gear-spin pointer-events-none absolute -inset-3 rounded-full border-2 border-dashed border-[#C87544]/60"
/>
)}
<ChronoDialEmblem size={210} theme={theme} />
</div>
<div
className={`h-[180px] w-[2px] ${
isNeon
? 'bg-gradient-to-b from-[#22D3EE] via-[#A855F7] to-[#EC4899]'
: isSteam
? 'bg-gradient-to-b from-[#C87544] via-[#2DD4BF] to-[#9A5B36]'
: 'bg-[#1E293B]'
}`}
/>
<div
className={`grid min-w-[460px] gap-3.5 ${
state.teams.length >= 4 ? 'grid-cols-2' : 'grid-cols-1'
}`}
>
{state.teams.map((tm) => (
<div
key={tm.id}
className={`flex items-center gap-4 rounded-xl border-2 px-6 py-3.5 ${
isNeon
? 'border-[#A855F7]/55 bg-[#060314]'
: isSteam
? 'border-[#9A5B36]/80 bg-[#120B08]'
: 'border-[#1E293B] bg-[#090D16]'
}`}
>
<span
className="h-5 w-5 shrink-0 rounded-md"
style={{
backgroundColor: tm.color,
boxShadow: isNeon
? `0 0 14px ${tm.color}`
: undefined
}}
/>
<span className="truncate text-[26px] font-extrabold text-[#F8FAFC]">
{tm.name}
</span>
</div>
))}

{isSolo && (
<div
className={`flex items-center justify-between rounded-xl border-2 px-6 py-3 ${
isNeon
? 'border-[#EC4899]/70 bg-[#1B0930] text-[#F9A8D4]'
: isSteam
? 'border-[#2DD4BF]/70 bg-[#112420] text-[#99F6E4]'
: 'border-[#A855F7]/70 bg-[#1E1B4B] text-[#E9D5FF]'
}`}
>
<span className="flex items-center gap-2 text-[22px] font-extrabold">
<Crown className="h-6 w-6" />
{t.soloModeTag}
</span>
<span className="font-mono-num text-[26px] font-black">
{state.soloRecord} {t.pts}
</span>
</div>
)}
</div>
</div>

{/* two giant smart tv remote-friendly buttons only */}
<div className="flex items-center justify-center gap-9">
<button
type="button"
data-testid="tv-fullscreen-btn"
onClick={toggleTvFullscreen}
className={`flex h-[92px] min-w-[440px] cursor-pointer items-center justify-center gap-4 rounded-[18px] border-3 px-9 text-[32px] font-black tracking-[1.5px] transition-transform active:translate-y-1 ${
isFullscreen
? 'border-[#34D399] bg-[#065F46] text-white shadow-[0_0_28px_rgba(52,211,153,0.4)]'
: isNeon
? 'border-[#22D3EE] bg-[#0B122C] text-[#E0F2FE] shadow-[0_0_28px_rgba(34,211,238,0.35)] hover:bg-[#131D42]'
: isSteam
? 'border-[#C87544] bg-[#24150E] text-[#F3E8DC] hover:bg-[#311D13]'
: 'border-[#38BDF8] bg-[#0F172A] text-[#F8FAFC] shadow-[0_10px_0_rgba(6,9,17,0.65)] hover:bg-[#1E293B]'
}`}
>
{isFullscreen ? (
<Minimize2 className="h-9 w-9" />
) : (
<Maximize2 className="h-9 w-9" />
)}
{isFullscreen ? t.exitFullscreen : t.fullscreen}
</button>

<button
type="button"
data-testid="tv-sound-btn"
onClick={onToggleTvSound}
className={`flex h-[92px] min-w-[440px] cursor-pointer items-center justify-center gap-4 rounded-[18px] border-3 px-9 text-[32px] font-black tracking-[1.5px] transition-transform active:translate-y-1 ${
effectiveMuted
? 'border-[#F43F5E] bg-[#4C0519] text-[#FFE4E6]'
: soundUnlocked
? 'border-[#34D399] bg-[#065F46] text-white shadow-[0_0_28px_rgba(52,211,153,0.4)]'
: isNeon
? 'border-[#EC4899] bg-[#1C0B36] text-[#FCE7F3] shadow-[0_0_28px_rgba(236,72,153,0.35)] hover:bg-[#2A114F]'
: isSteam
? 'border-[#2DD4BF] bg-[#112622] text-[#CCFBF1] hover:bg-[#16332D]'
: 'border-[#A855F7] bg-[#1E1B4B] text-[#F8FAFC] shadow-[0_10px_0_rgba(6,9,17,0.65)] hover:bg-[#2E296B]'
}`}
>
{effectiveMuted ? (
<VolumeX className="h-9 w-9" />
) : (
<Volume2 className="h-9 w-9" />
)}
{effectiveMuted
? t.soundOff
: soundUnlocked
? t.soundReady
: t.enableSound}
</button>
</div>
</div>
</div>
)}

{/* active 1920x1080 broadcast gameplay stage */}
{state.status !== 'LOBBY' && (
<div className="relative z-10 flex h-full w-full flex-col justify-between p-[24px]">
{/* top 116px broadcast scoreboard and bank header */}
<header
className={`flex h-[116px] items-center justify-between gap-4 rounded-2xl border-2 px-6 ${
isNeon
? 'border-[#22D3EE]/50 bg-[#0B0722] shadow-[0_0_30px_rgba(34,211,238,0.16)]'
: isSteam
? 'border-[#C87544]/80 bg-[#1B100B]'
: 'border-[#1E293B] bg-[#111827]'
}`}
>
<div className="flex shrink-0 items-center gap-3">
{state.branding.showPurpleFox && (
<PurpleFoxMark size={74} />
)}
<div>
<div className="text-[20px] font-extrabold leading-tight text-[#F8FAFC]">
{state.branding.brandName}
</div>
<div
className={`font-mono-num text-[17px] font-bold ${
isNeon
? 'text-[#22D3EE]'
: isSteam
? 'text-[#E0915E]'
: 'text-[#38BDF8]'
}`}
>
{t.round} {state.round}
{state.settings.targetRounds > 0
? ` / ${state.settings.targetRounds}`
: ''}
</div>
</div>
</div>

{/* team scoreboard strip or solo vs record strip */}
<div className="flex min-w-0 flex-1 items-center justify-center gap-3 overflow-hidden">
{state.teams.map((tm, idx) => {
const isActive = idx === state.activeTeamIdx;
return (
<div
key={tm.id}
className={`flex items-center rounded-xl border-2 transition-all ${
compactTeams ? 'gap-3 px-3.5 py-2' : 'gap-5 px-5 py-2.5'
} ${
isActive
? isNeon
? 'border-[#22D3EE] bg-[#13123A] shadow-[0_0_24px_rgba(34,211,238,0.35)]'
: isSteam
? 'border-[#2DD4BF] bg-[#132622] shadow-[0_0_18px_rgba(45,212,191,0.28)]'
: 'border-[#38BDF8] bg-[#172554] shadow-[0_0_24px_rgba(56,189,248,0.22)]'
: isNeon
? 'border-[#A855F7]/30 bg-[#070416] opacity-70'
: isSteam
? 'border-[#9A5B36]/55 bg-[#120B08] opacity-75'
: 'border-[#1E293B] bg-[#090D16] opacity-75'
}`}
>
<div className="flex items-center gap-2.5">
<span
className="h-4 w-4 shrink-0 rounded-sm"
style={{
backgroundColor: tm.color,
boxShadow: isNeon
? `0 0 10px ${tm.color}`
: undefined
}}
/>
<span
className={`whitespace-nowrap font-extrabold text-[#F8FAFC] ${
compactTeams ? 'max-w-[140px] truncate text-[17px]' : 'text-[21px]'
}`}
>
{tm.name}
</span>
</div>
<div
className={`font-mono-num font-black leading-none text-[#F8FAFC] ${
compactTeams ? 'text-[30px]' : 'text-[38px]'
}`}
>
{tm.score}
</div>
</div>
);
})}

{/* solo vs record target card when 1 team plays */}
{isSolo && (
<div
data-testid="tv-solo-record-badge"
className={`flex items-center gap-4 rounded-xl border-2 px-5 py-2.5 ${
state.newRecordBroken
? 'border-[#34D399] bg-[#063226] shadow-[0_0_26px_rgba(52,211,153,0.45)]'
: isNeon
? 'border-[#EC4899]/80 bg-[#1F0936] shadow-[0_0_22px_rgba(236,72,153,0.3)]'
: isSteam
? 'border-[#C87544] bg-[#24150E]'
: 'border-[#A855F7] bg-[#1E1B4B]'
}`}
>
<div>
<div
className={`flex items-center gap-2 text-[17px] font-extrabold uppercase tracking-wider ${
state.newRecordBroken
? 'text-[#6EE7B7]'
: isNeon
? 'text-[#F9A8D4]'
: isSteam
? 'text-[#E0915E]'
: 'text-[#C4B5FD]'
}`}
>
<Crown className="h-5 w-5" />
{state.newRecordBroken
? t.newRecordBanner
: t.soloRecordLabel}
</div>
<div className="text-[14px] font-bold text-[#94A3B8]">
{t.soloModeTag}
</div>
</div>
<div
className={`font-mono-num text-[38px] font-black leading-none ${
state.newRecordBroken
? 'text-[#6EE7B7]'
: isNeon
? 'text-[#F472B6]'
: isSteam
? 'text-[#F3E8DC]'
: 'text-[#38BDF8]'
}`}
>
{state.soloRecord}
</div>
</div>
)}
</div>

{/* bank ladder and big digital timer */}
<div className="flex shrink-0 items-center gap-5">
<div className="flex flex-col items-end gap-1.5">
<div className="flex items-center gap-2.5">
<span className="text-[16px] font-bold text-[#94A3B8]">
{t.roundBank}:
</span>
<span
data-testid="tv-round-bank"
className={`font-mono-num text-[30px] font-black leading-none ${
isNeon
? 'text-[#22D3EE]'
: isSteam
? 'text-[#2DD4BF]'
: 'text-[#38BDF8]'
}`}
>
{state.roundBank}
</span>
</div>
<div className="flex items-center gap-1.5">
{BANK_LADDER.slice(1).map((pts, i) => {
const stepNum = i + 1;
const reached = state.streak >= stepNum;
const isNext = state.streak + 1 === stepNum;
return (
<div
key={pts}
className={`rounded-md border px-2.5 py-0.5 font-mono-num text-[15px] font-extrabold ${
reached
? 'border-[#34D399] bg-[#065F46] text-white'
: isNext
? isNeon
? 'border-[#EC4899] bg-[#290E47] text-[#F9A8D4]'
: isSteam
? 'border-[#C87544] bg-[#2B1910] text-[#F3E8DC]'
: 'border-[#A855F7] bg-[#1E1B4B] text-[#E9D5FF]'
: isNeon
? 'border-[#A855F7]/30 bg-[#060314] text-[#64748B]'
: isSteam
? 'border-[#9A5B36]/40 bg-[#120B08] text-[#8C705E]'
: 'border-[#1E293B] bg-[#090D16] text-[#64748B]'
}`}
>
{pts}
</div>
);
})}
</div>
</div>

{/* giant broadcast timer box */}
<div
className={`flex h-[76px] min-w-[126px] items-center justify-center rounded-xl border-2 px-4 font-mono-num text-[42px] font-black ${
state.timer <= 5
? 'border-[#F43F5E] bg-[#4C0519] text-[#FDA4AF]'
: state.timer <= 8
? 'border-[#EC4899] bg-[#3B0A2B] text-[#FBCFE8]'
: isNeon
? 'border-[#22D3EE]/70 bg-[#060314] text-[#67E8F9] shadow-[0_0_18px_rgba(34,211,238,0.3)]'
: isSteam
? 'border-[#C87544] bg-[#120B08] text-[#F3E8DC]'
: 'border-[#38BDF8]/60 bg-[#090D16] text-[#F8FAFC]'
}`}
>
{state.settings.timerDuration > 0 ? (
<span data-testid="tv-timer">{state.timer}s</span>
) : (
<span>∞</span>
)}
</div>
</div>
</header>

{/* sleek full-width timer bar */}
{state.settings.timerDuration > 0 && (
<div
className={`mt-2 h-[8px] w-full overflow-hidden rounded-full ${
isNeon
? 'bg-[#190F36]'
: isSteam
? 'bg-[#26160E]'
: 'bg-[#1E293B]'
}`}
>
<div
className={`h-full origin-left transition-transform duration-700 ease-linear ${
state.timer <= 5
? 'bg-[#F43F5E]'
: state.timer <= 8
? 'bg-[#EC4899]'
: isNeon
? 'bg-gradient-to-r from-[#22D3EE] via-[#A855F7] to-[#EC4899]'
: isSteam
? 'bg-gradient-to-r from-[#C87544] via-[#E0915E] to-[#2DD4BF]'
: 'bg-gradient-to-r from-[#38BDF8] to-[#A855F7]'
}`}
style={{
transform: `scaleX(${timerRatio})`
}}
/>
</div>
)}

{/* center event & odometer showcase arena */}
<main className="flex flex-1 flex-col items-center justify-center gap-4 py-2">
{state.currentCard && (
<div
className={`animate-card-drop relative flex w-[1360px] flex-col items-center rounded-[24px] border-2 px-12 py-6 text-center ${
isNeon
? 'border-[#22D3EE]/75 bg-[#0C0824] shadow-[0_0_46px_rgba(34,211,238,0.2),0_14px_38px_rgba(4,2,11,0.85)]'
: isSteam
? 'border-[#C87544] bg-[#1C110C] shadow-[0_14px_36px_rgba(8,4,2,0.85)]'
: 'border-[#2563EB]/60 bg-[#111827] shadow-[0_14px_36px_rgba(6,9,17,0.75)]'
}`}
>
{isNeon && (
<div
aria-hidden="true"
className="pointer-events-none absolute inset-x-10 top-0 h-[3px] rounded-b-full"
style={{
background:
'linear-gradient(90deg, rgba(34,211,238,0), #22D3EE 25%, #EC4899 75%, rgba(236,72,153,0))'
}}
/>
)}
{isSteam && (
<>
<span className="absolute left-3.5 top-3.5 h-2.5 w-2.5 rounded-full bg-[#C87544]" />
<span className="absolute right-3.5 top-3.5 h-2.5 w-2.5 rounded-full bg-[#C87544]" />
<span className="absolute bottom-3.5 left-3.5 h-2.5 w-2.5 rounded-full bg-[#C87544]" />
<span className="absolute bottom-3.5 right-3.5 h-2.5 w-2.5 rounded-full bg-[#C87544]" />
</>
)}

{/* top meta row: reference anchor */}
<div className="mb-2.5 flex flex-wrap items-center justify-center gap-5 text-[20px] font-bold">
{referenceCard && (
<span
className={
isSteam ? 'text-[#C9B3A3]' : 'text-[#94A3B8]'
}
>
{t.referencePoint}:{' '}
<strong
className={`font-mono-num ${
isNeon
? 'text-[#22D3EE]'
: isSteam
? 'text-[#2DD4BF]'
: 'text-[#38BDF8]'
}`}
>
{referenceCard.year}
</strong>{' '}
— {getCardTitle(referenceCard, state.settings.lang)}
</span>
)}
</div>

{/* corridor readout when slot selected */}
{corridorText &&
(state.phase === 'PLACING' ||
state.phase === 'REVEALING') && (
<div
className={`mb-2 text-[24px] font-extrabold ${
isNeon
? 'text-[#F472B6]'
: isSteam
? 'text-[#2DD4BF]'
: 'text-[#C4B5FD]'
}`}
>
{t.targetCorridor}: {corridorText}
</div>
)}

{/* giant 10-foot readable event title */}
<h2
data-testid="tv-current-card-title"
className="font-display max-w-[1220px] text-[46px] font-bold leading-[1.15] text-[#F8FAFC]"
>
{getCardTitle(state.currentCard, state.settings.lang)}
</h2>

{state.phase === 'PLACING' && (
<div className="mt-4 flex items-center gap-6">
<div
className={`rounded-2xl border-3 px-10 py-3 font-mono-num text-[50px] font-black leading-none tracking-[8px] ${
isNeon
? 'border-[#EC4899] bg-[#060314] text-[#67E8F9] shadow-[0_0_28px_rgba(236,72,153,0.45)]'
: isSteam
? 'border-[#C87544] bg-[#120B08] text-[#F3E8DC]'
: 'border-[#A855F7] bg-[#060911] text-[#38BDF8]'
}`}
>
???
</div>
<div className="text-left text-[22px] font-semibold text-[#94A3B8]">
<div className="text-[#F8FAFC]">
{activeTeam.name}
</div>
<div
className={`text-[18px] ${
isSteam ? 'text-[#C9B3A3]' : 'text-[#94A3B8]'
}`}
>
{t.mysteryHint}
</div>
</div>
</div>
)}

{state.phase === 'REVEALING' && state.revealResult && (
<div className="mt-4">
<Odometer
startYear={state.revealResult.odometerStartYear}
targetYear={state.revealResult.card.year}
spinning={true}
outcome="spinning"
theme={theme}
/>
</div>
)}

{state.phase === 'RESULT_WIN' && state.revealResult && (
<div className="mt-4 flex flex-col items-center gap-2.5">
<Odometer
startYear={state.revealResult.card.year}
targetYear={state.revealResult.card.year}
spinning={false}
outcome="win"
theme={theme}
/>
<div className="text-[28px] font-black text-[#34D399]">
{state.revealResult.autoBanked
? `${t.jackpotTitle} · ${t.jackpotSub}`
: `${t.hitTitle} · ${t.roundBank}: ${state.roundBank} ${t.pts}`}
</div>
{getCardFact(
state.revealResult.card,
state.settings.lang
) && (
<p className="max-w-[1140px] text-[21px] leading-snug text-[#CBD5E1]">
{getCardFact(
state.revealResult.card,
state.settings.lang
)}
</p>
)}
</div>
)}

{state.phase === 'RESULT_LOSS' && state.revealResult && (
<div className="mt-4 flex flex-col items-center gap-2.5">
<Odometer
startYear={state.revealResult.card.year}
targetYear={state.revealResult.card.year}
spinning={false}
outcome="loss"
theme={theme}
/>
<div
data-testid="tv-loss-banner"
className="text-[28px] font-black text-[#FB7185]"
>
{state.revealResult.timedOut
? t.timeOutTitle
: t.missTitle}{' '}
· {t.bankBurned}
{state.revealResult.burnedPoints > 0
? ` (-${state.revealResult.burnedPoints})`
: ''}
</div>
{getCardFact(
state.revealResult.card,
state.settings.lang
) && (
<p className="max-w-[1140px] text-[21px] leading-snug text-[#CBD5E1]">
{getCardFact(
state.revealResult.card,
state.settings.lang
)}
</p>
)}
</div>
)}
</div>
)}

{/* living animated horizontal timeline with visible slots */}
<NeonTimeline state={state} t={t} />
</main>

{/* compact 54px bottom broadcast footer strip */}
<footer
className={`flex h-[54px] items-center justify-between rounded-xl border-2 px-6 text-[19px] font-bold text-[#94A3B8] ${
isNeon
? 'border-[#A855F7]/45 bg-[#0B0722]'
: isSteam
? 'border-[#9A5B36]/80 bg-[#1B100B] text-[#D6C3B3]'
: 'border-[#1E293B] bg-[#111827]'
}`}
>
<div>
{t.activeTurn}:{' '}
<span className="text-[#F8FAFC]">{activeTeam.name}</span>
</div>
<div
className={`font-mono-num ${
isNeon
? 'text-[#22D3EE]'
: isSteam
? 'text-[#2DD4BF]'
: 'text-[#38BDF8]'
}`}
>
{state.streak} / {MAX_CHAIN}{' '}
{state.settings.lang === 'uk'
? 'У ПОТОЧНІЙ СЕРІЇ'
: 'IN CURRENT CHAIN'}
</div>
<div className="font-mono-num text-[17px]">
{effectiveMuted ? t.tvSoundOff : t.tvSoundOn}
</div>
</footer>
</div>
)}

{/* passive pause overlay without any mention of remote */}
{state.status === 'PAUSED' && (
<div className="absolute inset-0 z-40 flex items-center justify-center bg-[#060911]/88 p-8">
<div
className={`w-[720px] rounded-[24px] border-4 p-12 text-center shadow-2xl ${
isNeon
? 'border-[#22D3EE] bg-[#0C0824] shadow-[0_0_54px_rgba(34,211,238,0.35)]'
: isSteam
? 'border-[#C87544] bg-[#1C110C]'
: 'border-[#38BDF8] bg-[#111827]'
}`}
>
<h2 className="font-display text-[64px] font-black text-[#F8FAFC]">
{t.paused}
</h2>
</div>
</div>
)}

{/* passive final podium without any mention of remote */}
{state.status === 'GAME_OVER' && (
<div className="absolute inset-0 z-40 flex items-center justify-center bg-[#060911]/90 p-8">
<div
className={`w-[920px] rounded-[26px] border-4 p-12 text-center shadow-2xl ${
isNeon
? 'border-[#EC4899] bg-[#0C0824] shadow-[0_0_60px_rgba(236,72,153,0.35)]'
: isSteam
? 'border-[#C87544] bg-[#1C110C]'
: 'border-[#A855F7] bg-[#111827]'
}`}
>
<div
className={`mx-auto flex h-20 w-20 items-center justify-center rounded-2xl ${
isNeon
? 'bg-[#EC4899]/20 text-[#F472B6]'
: isSteam
? 'bg-[#C87544]/20 text-[#E0915E]'
: 'bg-[#A855F7]/20 text-[#C4B5FD]'
}`}
>
<Trophy className="h-12 w-12" />
</div>
<h2 className="font-display mt-5 text-[62px] font-black leading-none text-[#F8FAFC]">
{t.gameOver}
</h2>
<p
className={`mt-3 text-[28px] font-bold ${
isNeon
? 'text-[#22D3EE]'
: isSteam
? 'text-[#2DD4BF]'
: 'text-[#38BDF8]'
}`}
>
{isSolo
? state.newRecordBroken
? `${t.newRecordBanner} · ${state.soloRecord} ${t.pts}`
: `${t.soloRecordLabel}: ${state.soloRecord} ${t.pts}`
: `${t.winner}: ${sortedWinners[0]?.name}`}
</p>

<div className="mt-8 space-y-3.5 text-left">
{sortedWinners.map((tm, idx) => (
<div
key={tm.id}
className={`flex items-center justify-between rounded-2xl border-2 px-7 py-4 ${
idx === 0
? isNeon
? 'border-[#22D3EE] bg-[#14123D]'
: isSteam
? 'border-[#2DD4BF] bg-[#132622]'
: 'border-[#38BDF8] bg-[#172554]'
: isNeon
? 'border-[#A855F7]/40 bg-[#060314]'
: isSteam
? 'border-[#9A5B36]/60 bg-[#120B08]'
: 'border-[#1E293B] bg-[#090D16]'
}`}
>
<div className="flex items-center gap-5">
<span className="font-mono-num text-[26px] font-black text-[#94A3B8]">
#{idx + 1}
</span>
<span
className="h-4 w-4 rounded-sm"
style={{ backgroundColor: tm.color }}
/>
<div>
<div className="text-[28px] font-extrabold text-[#F8FAFC]">
{tm.name}
</div>
<div className="text-[17px] font-semibold text-[#94A3B8]">
{t.bestStreak}: {tm.bestStreak}/{MAX_CHAIN}
</div>
</div>
</div>
<div
className={`font-mono-num text-[42px] font-black ${
isNeon
? 'text-[#67E8F9]'
: isSteam
? 'text-[#E0915E]'
: 'text-[#38BDF8]'
}`}
>
{tm.score}
</div>
</div>
))}
</div>
</div>
</div>
)}
</div>
</div>
);
}
