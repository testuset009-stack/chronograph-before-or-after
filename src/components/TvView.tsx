// fixed 1920x1080 16:9 television stage with switchable themes
// neon default plus locked classic mode and solo-vs-record hud
import { useEffect, useMemo, useRef, useState } from 'react';
import {
Crown,
Maximize2,
Minimize2,
Snowflake,
Trophy,
Volume2,
VolumeX,
Zap
} from 'lucide-react';
import {
BANK_LADDER,
getSlotBounds,
MAX_CHAIN,
TIME_MARGIN_YEARS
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
hostIpInfo: { ip: string; port: number } | null;
onSecretHostOpen?: () => void;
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
hostIpInfo,
onSecretHostOpen
}: TvViewProps) {
const t = DICT[state.settings.lang];
const isNeon = state.settings.theme !== 'classic';
const isSolo = state.teams.length === 1;
const wrapRef = useRef<HTMLDivElement | null>(null);
const [stageBox, setStageBox] = useState({
scale: 0.72,
left: 0,
top: 0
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

// compute uniform 16:9 tv scale on container resize
// matches knight-tournament tvscale.js exact formula
useEffect(() => {
const el = wrapRef.current;
if (!el) return;

function rescale(): void {
if (!el) return;
const vw = el.clientWidth || window.innerWidth || DESIGN_W;
const vh =
el.clientHeight || window.innerHeight || DESIGN_H;
const scale = Math.min(vw / DESIGN_W, vh / DESIGN_H) * SAFE;
const left = (vw - DESIGN_W * scale) / 2;
const top = (vh - DESIGN_H * scale) / 2;
setStageBox({ scale, left, top });
}

rescale();
const ro = new ResizeObserver(rescale);
ro.observe(el);
window.addEventListener('resize', rescale);
return () => {
ro.disconnect();
window.removeEventListener('resize', rescale);
};
}, []);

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
document.body.dataset.theme = state.settings.theme;
}, [state.status, state.settings.theme]);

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
// matches knight-tournament secretHostBtn behavior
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
const b = getSlotBounds(
state.timeline,
slotIdx,
state.phase === 'REVEALING' && state.revealResult
? state.revealResult.marginUsed
: state.marginActive
);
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
state.marginActive,
t
]);

const isLocalHost =
window.location.hostname === 'localhost' ||
window.location.hostname === '127.0.0.1';
const hostUrl =
isLocalHost &&
hostIpInfo &&
hostIpInfo.ip !== '127.0.0.1'
? `http://${hostIpInfo.ip}:${hostIpInfo.port}/host`
: `${window.location.origin}/host`;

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

return (
<div
ref={wrapRef}
data-testid="tv-viewport-frame"
className={`relative h-full min-h-screen w-full overflow-hidden ${
isNeon ? 'bg-[#030109]' : 'bg-[#060911]'
}`}
>
{/* invisible top-right triple tap shortcut to host */}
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
data-theme={state.settings.theme}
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
frozen={state.timerFrozen}
theme={state.settings.theme}
/>

{flashKind !== 'none' && (
<div
aria-hidden="true"
className={`animate-flash-fade pointer-events-none absolute inset-0 z-30 ${
flashKind === 'win'
? isNeon
? 'bg-[#22D3EE]/30'
: 'bg-emerald-400/35'
: 'bg-rose-500/40'
}`}
/>
)}

{/* waiting / lobby tv screen */}
{/* giant title plaque plus only fullscreen and sound btns */}
{state.status === 'LOBBY' && (
<div className="relative z-10 flex h-full w-full flex-col justify-between p-[28px]">
<div className="flex items-center justify-between">
<div className="flex items-center gap-4">
{state.branding.showPurpleFox && (
<PurpleFoxMark size={52} />
)}
<div>
<div className="text-[24px] font-extrabold tracking-wide text-[#F8FAFC]">
{state.branding.brandName}
</div>
<div
className={`text-[16px] font-medium ${
isNeon ? 'text-[#A5B4FC]' : 'text-[#94A3B8]'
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
: 'border-[#E6B85C] bg-[#131C2E] text-[#FDE68A]'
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

{/* centered hero */}
<div className="flex flex-col items-center justify-center gap-8">
<h1
className="font-display text-center text-[86px] font-black leading-none tracking-[3px] text-[#F8FAFC]"
style={{
textShadow: isNeon
? '0 0 28px rgba(34,211,238,0.55), 0 8px 0 #04020B'
: '0 6px 0 #060911, 0 12px 28px rgba(6,9,17,0.75)'
}}
>
{t.gameTitle}{' '}
<span
className={
isNeon ? 'text-[#22D3EE]' : 'text-[#E6B85C]'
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
<ChronoDialEmblem size={210} />
</div>
<div
className={`h-[180px] w-[2px] ${
isNeon
? 'bg-gradient-to-b from-[#22D3EE] via-[#A855F7] to-[#EC4899]'
: 'bg-[#1E293B]'
}`}
/>
<div className="flex min-w-[450px] flex-col gap-3.5">
{state.teams.map((tm) => (
<div
key={tm.id}
className={`flex items-center justify-between rounded-xl border-2 px-6 py-3.5 ${
isNeon
? 'border-[#A855F7]/55 bg-[#060314]'
: 'border-[#1E293B] bg-[#090D16]'
}`}
>
<div className="flex items-center gap-4">
<span
className="h-4 w-4 rounded-sm"
style={{
backgroundColor: tm.color,
boxShadow: isNeon
? `0 0 12px ${tm.color}`
: undefined
}}
/>
<span className="text-[26px] font-extrabold text-[#F8FAFC]">
{tm.name}
</span>
</div>
<span className="font-mono-num text-[20px] font-bold text-[#94A3B8]">
±3×{tm.jokers.margin} · ❄×{tm.jokers.freeze}
</span>
</div>
))}

{isSolo && (
<div
className={`flex items-center justify-between rounded-xl border-2 px-6 py-3 ${
isNeon
? 'border-[#EC4899]/70 bg-[#1B0930] text-[#F9A8D4]'
: 'border-[#E6B85C]/70 bg-[#1E1B12] text-[#FDE68A]'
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
: 'border-[#38BDF8] bg-[#0F172A] text-[#F8FAFC] shadow-[0_10px_0_rgba(6,9,17,0.65)] hover:bg-[#1E293B]'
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

{/* bottom broadcast bar with host phone url */}
<div
className={`flex items-center justify-between rounded-xl border-2 px-7 py-3.5 ${
isNeon
? 'border-[#A855F7]/50 bg-[#0B0722]'
: 'border-[#1E293B] bg-[#111827]'
}`}
>
<div className="flex items-center gap-3 text-[22px] font-bold">
<span className="text-[#94A3B8]">{t.connectHost}:</span>
<span
className={`font-mono-num ${
isNeon ? 'text-[#22D3EE]' : 'text-[#38BDF8]'
}`}
>
{hostUrl}
</span>
</div>
<div
className={`text-[20px] font-bold ${
isNeon ? 'text-[#F472B6]' : 'text-[#E6B85C]'
}`}
>
{t.waitingForHost}
</div>
</div>
</div>
)}

{/* active 1920x1080 broadcast gameplay stage */}
{/* strictly passive display driven by host phone */}
{state.status !== 'LOBBY' && (
<div className="relative z-10 flex h-full w-full flex-col justify-between p-[24px]">
{/* top 116px broadcast scoreboard and bank header */}
<header
className={`flex h-[116px] items-center justify-between gap-6 rounded-2xl border-2 px-6 ${
isNeon
? 'border-[#22D3EE]/50 bg-[#0B0722] shadow-[0_0_30px_rgba(34,211,238,0.16)]'
: 'border-[#1E293B] bg-[#111827]'
}`}
>
<div className="flex shrink-0 items-center gap-3.5">
{state.branding.showPurpleFox && (
<PurpleFoxMark size={44} />
)}
<div>
<div className="text-[20px] font-extrabold leading-tight text-[#F8FAFC]">
{state.branding.brandName}
</div>
<div
className={`font-mono-num text-[17px] font-bold ${
isNeon ? 'text-[#22D3EE]' : 'text-[#38BDF8]'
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
<div className="flex items-center gap-4">
{state.teams.map((tm, idx) => {
const isActive = idx === state.activeTeamIdx;
return (
<div
key={tm.id}
className={`flex items-center gap-5 rounded-xl border-2 px-5 py-2.5 transition-all ${
isActive
? isNeon
? 'border-[#22D3EE] bg-[#13123A] shadow-[0_0_24px_rgba(34,211,238,0.35)]'
: 'border-[#38BDF8] bg-[#172554] shadow-[0_0_24px_rgba(56,189,248,0.22)]'
: isNeon
? 'border-[#A855F7]/30 bg-[#070416] opacity-70'
: 'border-[#1E293B] bg-[#090D16] opacity-75'
}`}
>
<div>
<div className="flex items-center gap-2.5">
<span
className="h-3.5 w-3.5 rounded-sm"
style={{
backgroundColor: tm.color,
boxShadow: isNeon
? `0 0 10px ${tm.color}`
: undefined
}}
/>
<span className="whitespace-nowrap text-[20px] font-extrabold text-[#F8FAFC]">
{tm.name}
</span>
</div>
<div className="mt-0.5 flex items-center gap-2.5 font-mono-num text-[15px] font-bold text-[#94A3B8]">
<span
className={
tm.jokers.margin > 0
? isNeon
? 'text-[#F472B6]'
: 'text-[#E6B85C]'
: 'text-white/25'
}
>
±3×{tm.jokers.margin}
</span>
<span>/</span>
<span
className={
tm.jokers.freeze > 0
? 'text-[#38BDF8]'
: 'text-white/25'
}
>
❄×{tm.jokers.freeze}
</span>
</div>
</div>
<div className="font-mono-num text-[38px] font-black leading-none text-[#F8FAFC]">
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
: 'border-[#E6B85C] bg-[#1E1A0E]'
}`}
>
<div>
<div
className={`flex items-center gap-2 text-[17px] font-extrabold uppercase tracking-wider ${
state.newRecordBroken
? 'text-[#6EE7B7]'
: isNeon
? 'text-[#F9A8D4]'
: 'text-[#FDE68A]'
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
: 'text-[#E6B85C]'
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
isNeon ? 'text-[#22D3EE]' : 'text-[#E6B85C]'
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
: 'border-[#E6B85C] bg-[#1E293B] text-[#FDE68A]'
: isNeon
? 'border-[#A855F7]/30 bg-[#060314] text-[#64748B]'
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
state.timerFrozen
? 'border-[#38BDF8] bg-[#0C2D48] text-[#7DD3FC]'
: state.timer <= 5
? 'border-[#F43F5E] bg-[#4C0519] text-[#FDA4AF]'
: state.timer <= 8
? 'border-[#F59E0B] bg-[#451A03] text-[#FDE68A]'
: isNeon
? 'border-[#22D3EE]/70 bg-[#060314] text-[#67E8F9] shadow-[0_0_18px_rgba(34,211,238,0.3)]'
: 'border-[#1E293B] bg-[#090D16] text-[#F8FAFC]'
}`}
>
{state.timerFrozen ? (
<Snowflake className="h-10 w-10" />
) : state.settings.timerDuration > 0 ? (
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
isNeon ? 'bg-[#190F36]' : 'bg-[#1E293B]'
}`}
>
<div
className={`h-full origin-left transition-transform duration-700 ease-linear ${
state.timerFrozen
? 'bg-[#38BDF8]'
: state.timer <= 5
? 'bg-[#F43F5E]'
: state.timer <= 8
? 'bg-[#F59E0B]'
: isNeon
? 'bg-gradient-to-r from-[#22D3EE] via-[#A855F7] to-[#EC4899]'
: 'bg-[#10B981]'
}`}
style={{
transform: `scaleX(${state.timerFrozen ? 1 : timerRatio})`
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

{/* top meta row: reference anchor and active jokers */}
<div className="mb-2.5 flex flex-wrap items-center justify-center gap-5 text-[20px] font-bold">
{referenceCard && (
<span className="text-[#94A3B8]">
{t.referencePoint}:{' '}
<strong
className={`font-mono-num ${
isNeon ? 'text-[#22D3EE]' : 'text-[#38BDF8]'
}`}
>
{referenceCard.year}
</strong>{' '}
— {getCardTitle(referenceCard, state.settings.lang)}
</span>
)}
{state.marginActive && (
<span className="inline-flex items-center gap-1.5 text-[#FDE68A]">
<Zap className="h-5 w-5 text-[#E6B85C]" />
{t.marginActiveLabel}
</span>
)}
{state.timerFrozen && (
<span className="inline-flex items-center gap-1.5 text-[#7DD3FC]">
<Snowflake className="h-5 w-5" />
{t.frozenLabel}
</span>
)}
</div>

{/* corridor readout when slot selected */}
{corridorText &&
(state.phase === 'PLACING' ||
state.phase === 'REVEALING') && (
<div
className={`mb-2 text-[24px] font-extrabold ${
isNeon ? 'text-[#F472B6]' : 'text-[#E6B85C]'
}`}
>
{t.targetCorridor}: {corridorText}
{state.marginActive
? ` (±${TIME_MARGIN_YEARS})`
: ''}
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
: 'border-[#E6B85C] bg-[#060911] text-[#E6B85C]'
}`}
>
???
</div>
<div className="text-left text-[22px] font-semibold text-[#94A3B8]">
<div className="text-[#F8FAFC]">
{activeTeam.name}
</div>
<div className="text-[18px] text-[#94A3B8]">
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
theme={state.settings.theme}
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
theme={state.settings.theme}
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
theme={state.settings.theme}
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
: 'border-[#1E293B] bg-[#111827]'
}`}
>
<div>
{t.activeTurn}:{' '}
<span className="text-[#F8FAFC]">{activeTeam.name}</span>
</div>
<div
className={`font-mono-num ${
isNeon ? 'text-[#22D3EE]' : 'text-[#38BDF8]'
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

{/* passive pause overlay controlled from host phone */}
{state.status === 'PAUSED' && (
<div className="absolute inset-0 z-40 flex items-center justify-center bg-[#060911]/88 p-8">
<div
className={`w-[720px] rounded-[24px] border-4 p-12 text-center shadow-2xl ${
isNeon
? 'border-[#22D3EE] bg-[#0C0824] shadow-[0_0_54px_rgba(34,211,238,0.35)]'
: 'border-[#38BDF8] bg-[#111827]'
}`}
>
<h2 className="font-display text-[64px] font-black text-[#F8FAFC]">
{t.paused}
</h2>
<p className="mt-4 text-[24px] font-semibold text-[#94A3B8]">
{t.waitingForHost}
</p>
</div>
</div>
)}

{/* passive final podium controlled from host phone */}
{state.status === 'GAME_OVER' && (
<div className="absolute inset-0 z-40 flex items-center justify-center bg-[#060911]/90 p-8">
<div
className={`w-[920px] rounded-[26px] border-4 p-12 text-center shadow-2xl ${
isNeon
? 'border-[#EC4899] bg-[#0C0824] shadow-[0_0_60px_rgba(236,72,153,0.35)]'
: 'border-[#E6B85C] bg-[#111827]'
}`}
>
<div
className={`mx-auto flex h-20 w-20 items-center justify-center rounded-2xl ${
isNeon
? 'bg-[#EC4899]/20 text-[#F472B6]'
: 'bg-[#E6B85C]/15 text-[#E6B85C]'
}`}
>
<Trophy className="h-12 w-12" />
</div>
<h2 className="font-display mt-5 text-[62px] font-black leading-none text-[#F8FAFC]">
{t.gameOver}
</h2>
<p
className={`mt-3 text-[28px] font-bold ${
isNeon ? 'text-[#22D3EE]' : 'text-[#E6B85C]'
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
: 'border-[#E6B85C] bg-[#172554]'
: isNeon
? 'border-[#A855F7]/40 bg-[#060314]'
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
isNeon ? 'text-[#67E8F9]' : 'text-[#E6B85C]'
}`}
>
{tm.score}
</div>
</div>
))}
</div>

<p className="mt-8 text-[20px] font-semibold text-[#94A3B8]">
{t.waitingForHost}
</p>
</div>
</div>
)}
</div>
</div>
);
}
