// big screen tv broadcast view for chronograph
// renders lobby live auto-zoom timeline and podium
import { useEffect, useMemo, useRef, useState } from 'react';
import {
Pause,
Play,
RotateCcw,
Smartphone,
Snowflake,
SplitSquareHorizontal,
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
import { GameAction, GameState } from '../game/types';
import { chronoSound } from '../utils/sound';
import { ChronoCanvas } from './ChronoCanvas';
import { ChronoDialEmblem, PurpleFoxMark } from './FoxLogo';
import { Odometer } from './Odometer';

interface TvViewProps {
state: GameState;
sendAction: (action: GameAction) => void;
hostIpInfo: { ip: string; port: number } | null;
onOpenRoute: (route: '/host' | '/studio') => void;
compactMode?: boolean;
}

export function TvView({
state,
sendAction,
hostIpInfo,
onOpenRoute,
compactMode = false
}: TvViewProps) {
const t = DICT[state.settings.lang];
const lastSoundRef = useRef(0);
const [flashKind, setFlashKind] = useState<
'none' | 'win' | 'loss'
>('none');
const [burstInfo, setBurstInfo] = useState<{
seq: number;
kind: 'none' | 'win' | 'jackpot' | 'loss';
}>({ seq: 0, kind: 'none' });
const [shakeKey, setShakeKey] = useState(0);

// mirror game state machine onto body attribute
// helps automated tests and clean state tracking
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
}, [state.status]);

// support ?autostart=1 query param for fast launch
// starts game immediately if still in lobby
useEffect(() => {
if (compactMode) return;
const params = new URLSearchParams(window.location.search);
if (
params.get('autostart') === '1' &&
state.status === 'LOBBY'
) {
sendAction({ type: 'start_game' });
}
}, [compactMode, state.status, sendAction]);

// sync mute flag and play server sound cues
// triggers canvas fireworks or screen shake on outcome
useEffect(() => {
chronoSound.setMuted(state.settings.soundMuted);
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
kind: state.soundCue === 'jackpot' ? 'jackpot' : 'win'
}));
} else if (state.soundCue === 'loss') {
setFlashKind('loss');
setShakeKey((k) => k + 1);
setBurstInfo((b) => ({
seq: b.seq + 1,
kind: 'loss'
}));
}
}
}, [
state.soundSeq,
state.soundCue,
state.settings.soundMuted
]);

// clear quick screen flash after animation finishes
useEffect(() => {
if (flashKind === 'none') return;
const id = setTimeout(() => setFlashKind('none'), 760);
return () => clearTimeout(id);
}, [flashKind]);

// bind keyboard shortcuts on big tv screen
// enter or space starts show esc pauses m mutes
useEffect(() => {
if (compactMode) return;
function onKey(e: KeyboardEvent): void {
const tag = (e.target as HTMLElement | null)?.tagName;
if (tag === 'INPUT' || tag === 'TEXTAREA') return;

if (
(e.key === 'Enter' || e.key === ' ') &&
state.status === 'LOBBY'
) {
e.preventDefault();
chronoSound.unlock();
sendAction({ type: 'start_game' });
} else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
if (state.status === 'PLAYING') {
sendAction({ type: 'pause_game' });
} else if (state.status === 'PAUSED') {
sendAction({ type: 'resume_game' });
}
} else if (e.key === 'm' || e.key === 'M') {
sendAction({
type: 'update_settings',
patch: { soundMuted: !state.settings.soundMuted }
});
}
}
window.addEventListener('keydown', onKey);
return () => window.removeEventListener('keydown', onKey);
}, [
compactMode,
state.status,
state.settings.soundMuted,
sendAction
]);

const activeTeam =
state.teams[state.activeTeamIdx] || state.teams[0];

// compute live corridor label for active or revealing slot
// displays exact neighbor bounds and +-3 margin state
const corridorText = useMemo(() => {
const slotIdx =
state.phase === 'REVEALING' && state.revealResult
? state.revealResult.chosenSlot
: state.selectedSlot;
if (slotIdx === null || state.timeline.length === 0) {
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

// compute smooth auto-zoom scale and camera pan offset
// zooms into selected slot so audience tracks placement
const timelineTransform = useMemo(() => {
const count = state.timeline.length;
const baseScale =
count <= 2
? 1
: count === 3
? 0.94
: count === 4
? 0.86
: count === 5
? 0.78
: 0.7;

const focusIdx =
state.phase === 'REVEALING' && state.revealResult
? state.revealResult.chosenSlot
: state.selectedSlot;

if (focusIdx === null || count === 0) {
return {
scale: baseScale,
shiftPx: 0
};
}
const totalSlots = count + 1;
const centerIndex = (totalSlots - 1) / 2;
const delta = centerIndex - focusIdx;
const stepPx = count <= 2 ? 120 : 155;
const zoomBoost = count >= 3 ? 0.08 : 0.04;
return {
scale: Math.min(1.06, baseScale + zoomBoost),
shiftPx: Math.max(-280, Math.min(280, delta * stepPx))
};
}, [
state.timeline.length,
state.selectedSlot,
state.phase,
state.revealResult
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
key={shakeKey}
className={`relative flex min-h-screen w-full flex-col overflow-hidden text-[#F8F6F0] ${
shakeKey > 0 && state.phase === 'RESULT_LOSS'
? 'animate-chrono-shake'
: ''
}`}
>
<ChronoCanvas
burstSeq={burstInfo.seq}
burstKind={burstInfo.kind}
frozen={state.timerFrozen}
/>

{flashKind !== 'none' && (
<div
aria-hidden="true"
className={`animate-flash-fade pointer-events-none fixed inset-0 z-30 ${
flashKind === 'win'
? 'bg-emerald-400/35'
: 'bg-red-500/40'
}`}
/>
)}

{/* lobby title screen with horological centerpiece */}
{/* clean negative space and single primary start cta */}
{state.status === 'LOBBY' && (
<main className="relative z-10 flex flex-1 flex-col justify-between px-8 py-7 lg:px-14 lg:py-9">
<div className="flex items-center justify-between">
<div className="flex items-center gap-3.5">
{state.branding.showPurpleFox && (
<PurpleFoxMark size={40} />
)}
<div>
<div className="text-lg font-semibold tracking-tight text-[#F8F6F0]">
{state.branding.brandName}
</div>
<div className="text-xs text-[#A3A8BD]">
{state.branding.tagline}
</div>
</div>
</div>

<div className="flex items-center gap-2.5">
<button
type="button"
onClick={() =>
sendAction({
type: 'update_settings',
patch: {
lang: state.settings.lang === 'uk' ? 'en' : 'uk'
}
})
}
className="min-h-[40px] rounded-lg border border-white/15 bg-[#12141F] px-3.5 text-xs font-semibold text-[#F8F6F0] transition-colors hover:border-[#E6B85C]"
>
{state.settings.lang === 'uk' ? 'UK / EN' : 'EN / UK'}
</button>
<button
type="button"
tabIndex={-1}
aria-label={
state.settings.soundMuted ? t.soundOff : t.soundOn
}
onClick={(e) => {
e.currentTarget.blur();
chronoSound.unlock();
sendAction({
type: 'update_settings',
patch: { soundMuted: !state.settings.soundMuted }
});
}}
className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#12141F] text-[#E6B85C] transition-colors hover:border-[#E6B85C]"
>
{state.settings.soundMuted ? (
<VolumeX className="h-4 w-4" />
) : (
<Volume2 className="h-4 w-4" />
)}
</button>
</div>
</div>

<section className="mx-auto grid w-full max-w-6xl items-center gap-12 py-6 lg:grid-cols-[1.2fr_0.8fr]">
<div className="space-y-7">
<div className="space-y-3">
<div className="text-sm font-medium tracking-wide text-[#E6B85C]">
{t.round} 1–{state.settings.targetRounds} ·{' '}
{state.teams.length}{' '}
{state.settings.lang === 'uk' ? 'команди' : 'teams'}
{state.customCards.length > 0
? ` · +${state.customCards.length} ${t.customTag}`
: ''}
</div>
<h1 className="font-display text-5xl font-bold leading-[1.05] tracking-tight text-[#F8F6F0] sm:text-6xl lg:text-7xl">
{t.gameTitle}
<span className="mt-1 block text-[#E6B85C]">
{t.gameSubtitle}
</span>
</h1>
</div>

<div className="flex flex-wrap items-center gap-4 pt-1">
<button
type="button"
data-start="true"
onClick={() => {
chronoSound.unlock();
sendAction({ type: 'start_game' });
}}
className="min-h-[54px] cursor-pointer rounded-xl bg-[#E6B85C] px-8 py-3.5 text-base font-bold text-[#08090E] shadow-lg shadow-[#E6B85C]/20 transition-transform hover:bg-[#F1C974] active:scale-[0.98] whitespace-nowrap"
>
{t.startShow}
</button>

{!compactMode && (
<>
<button
type="button"
onClick={() => onOpenRoute('/host')}
className="inline-flex min-h-[54px] cursor-pointer items-center gap-2.5 rounded-xl border border-white/15 bg-[#12141F] px-5 py-3 text-sm font-semibold text-[#F8F6F0] transition-colors hover:border-[#E6B85C] whitespace-nowrap"
>
<Smartphone className="h-4 w-4 text-[#E6B85C]" />
{t.hostPanel}
</button>
<button
type="button"
onClick={() => onOpenRoute('/studio')}
className="inline-flex min-h-[54px] cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-[#12141F]/80 px-5 py-3 text-sm font-medium text-[#C5C9DC] transition-colors hover:border-white/30 hover:text-white whitespace-nowrap"
>
<SplitSquareHorizontal className="h-4 w-4 text-[#A855F7]" />
{t.studioSplit}
</button>
</>
)}
</div>

<div className="border-t border-white/10 pt-5">
<div className="text-xs font-medium text-[#94A3B8]">
{t.connectHost}
</div>
<div className="mt-1 font-mono-num text-base font-semibold text-[#E6B85C]">
{hostUrl}
</div>
</div>
</div>

<div className="flex flex-col items-center gap-6">
<ChronoDialEmblem size={compactMode ? 150 : 210} />
<div className="w-full max-w-sm space-y-2.5">
{state.teams.map((tm) => (
<div
key={tm.id}
className="flex items-center justify-between rounded-xl border border-white/10 bg-[#12141F] px-4 py-3"
>
<div className="flex items-center gap-3">
<span
className="h-3 w-3 rounded-sm"
style={{ backgroundColor: tm.color }}
/>
<span className="font-semibold text-[#F8F6F0]">
{tm.name}
</span>
</div>
<div className="flex items-center gap-3 text-xs text-[#A3A8BD]">
<span>±3 ×{tm.jokers.margin}</span>
<span aria-hidden="true">·</span>
<span>❄ ×{tm.jokers.freeze}</span>
</div>
</div>
))}
</div>
</div>
</section>

<div className="text-center text-xs text-[#8087A2]">
{t.controlsHint}
</div>
</main>
)}

{/* active broadcast gameplay stage */}
{/* unified perimeter hud and wide spring timeline */}
{state.status !== 'LOBBY' && (
<div className="relative z-10 flex flex-1 flex-col justify-between px-5 py-4 lg:px-10 lg:py-5">
{/* top perimeter scoreboard and controls strip */}
<header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3.5">
<div className="flex items-center gap-3 shrink-0">
{state.branding.showPurpleFox && (
<PurpleFoxMark size={32} />
)}
<div>
<div className="text-sm font-bold leading-tight text-[#F8F6F0]">
{state.branding.brandName}
</div>
<div className="font-mono-num text-xs text-[#E6B85C]">
{t.round} {state.round}
{state.settings.targetRounds > 0
? ` / ${state.settings.targetRounds}`
: ''}
</div>
</div>
</div>

{/* team score cards with active team spotlight */}
<div className="flex flex-wrap items-center justify-center gap-3">
{state.teams.map((tm, idx) => {
const isActive = idx === state.activeTeamIdx;
return (
<div
key={tm.id}
className={`flex items-center gap-4 rounded-xl border px-4 py-2 transition-all duration-200 ${
isActive
? 'border-[#E6B85C] bg-[#171A2B] shadow-lg shadow-[#E6B85C]/10'
: 'border-white/10 bg-[#10121C] opacity-75'
}`}
>
<div>
<div className="flex items-center gap-2">
<span
className="h-2.5 w-2.5 rounded-sm"
style={{ backgroundColor: tm.color }}
/>
<span className="text-xs font-semibold text-[#F8F6F0] whitespace-nowrap">
{tm.name}
</span>
</div>
<div className="mt-0.5 flex items-center gap-2 font-mono-num text-[11px] text-[#94A3B8]">
<span
title={t.jokerMargin}
className={
tm.jokers.margin > 0
? 'text-[#E6B85C]'
: 'text-white/25'
}
>
±3×{tm.jokers.margin}
</span>
<span aria-hidden="true">/</span>
<span
title={t.jokerFreeze}
className={
tm.jokers.freeze > 0
? 'text-sky-300'
: 'text-white/25'
}
>
❄×{tm.jokers.freeze}
</span>
</div>
</div>
<div className="font-mono-num text-2xl font-extrabold text-[#F8F6F0]">
{tm.score}
</div>
</div>
);
})}
</div>

{/* compact mute and pause utility buttons */}
<div className="flex items-center gap-2 shrink-0">
<button
type="button"
tabIndex={-1}
aria-label={
state.settings.soundMuted ? t.soundOff : t.soundOn
}
onClick={(e) => {
e.currentTarget.blur();
chronoSound.unlock();
sendAction({
type: 'update_settings',
patch: { soundMuted: !state.settings.soundMuted }
});
}}
className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#12141F] text-[#E6B85C] hover:border-[#E6B85C]"
>
{state.settings.soundMuted ? (
<VolumeX className="h-4 w-4" />
) : (
<Volume2 className="h-4 w-4" />
)}
</button>
<button
type="button"
tabIndex={-1}
aria-label={t.paused}
onClick={(e) => {
e.currentTarget.blur();
sendAction({
type:
state.status === 'PAUSED'
? 'resume_game'
: 'pause_game'
});
}}
className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#12141F] text-[#F8F6F0] hover:border-[#E6B85C]"
>
{state.status === 'PAUSED' ? (
<Play className="h-4 w-4" />
) : (
<Pause className="h-4 w-4" />
)}
</button>
</div>
</header>

{/* round bank ladder and countdown timer bar */}
<section className="mx-auto mt-3 flex w-full max-w-5xl flex-col gap-2.5">
<div className="flex flex-wrap items-center justify-between gap-3">
<div className="flex items-center gap-2">
<span className="text-xs font-semibold text-[#94A3B8]">
{t.roundBank}:
</span>
<span
data-testid="tv-round-bank"
className="font-mono-num text-2xl font-extrabold text-[#E6B85C]"
>
{state.roundBank}
</span>
<div className="ml-2 flex items-center gap-1.5">
{BANK_LADDER.slice(1).map((pts, i) => {
const stepNum = i + 1;
const reached = state.streak >= stepNum;
const isNext = state.streak + 1 === stepNum;
return (
<div
key={pts}
className={`rounded-md border px-2 py-0.5 font-mono-num text-xs font-bold transition-all duration-200 ${
reached
? 'border-[#E6B85C] bg-[#E6B85C] text-[#08090E]'
: isNext
? 'border-[#E6B85C]/60 bg-[#1B1E2E] text-[#FDE68A]'
: 'border-white/10 bg-[#10121C] text-[#64748B]'
}`}
>
{pts}
</div>
);
})}
</div>
</div>

{/* countdown numeric readout and joker status */}
<div className="flex items-center gap-3">
{state.marginActive && (
<span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FDE68A]">
<Zap className="h-3.5 w-3.5 text-[#E6B85C]" />
{t.marginActiveLabel}
</span>
)}
{state.timerFrozen ? (
<span className="inline-flex items-center gap-1.5 font-mono-num text-sm font-bold text-sky-300">
<Snowflake className="h-4 w-4" />
{t.frozenLabel}
</span>
) : (
state.settings.timerDuration > 0 && (
<span
data-testid="tv-timer"
className={`font-mono-num text-xl font-extrabold ${
state.timer <= 5
? 'text-red-400'
: state.timer <= 8
? 'text-amber-300'
: 'text-[#F8F6F0]'
}`}
>
{state.timer}s
</span>
)
)}
</div>
</div>

{/* gpu-accelerated countdown bar using scaleX */}
{state.settings.timerDuration > 0 && (
<div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
<div
className={`h-full origin-left transition-transform duration-700 ease-linear ${
state.timerFrozen
? 'bg-sky-400'
: state.timer <= 5
? 'bg-red-500'
: state.timer <= 8
? 'bg-amber-400'
: 'bg-[#E6B85C]'
}`}
style={{
transform: `scaleX(${state.timerFrozen ? 1 : timerRatio})`
}}
/>
</div>
)}
</section>

{/* central focal stage: mystery card or odometer reveal */}
<main className="my-auto flex flex-col items-center justify-center gap-6 py-4">
{state.currentCard && (
<div className="animate-card-drop flex w-full max-w-3xl flex-col items-center rounded-2xl border border-white/15 bg-[#12141F] px-7 py-5 text-center shadow-2xl">
{/* target corridor banner during slot select or spin */}
{corridorText &&
(state.phase === 'PLACING' ||
state.phase === 'REVEALING') && (
<div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-[#E6B85C]">
<span>
{t.targetCorridor}: {corridorText}
</span>
{state.marginActive && (
<span className="font-mono-num text-xs text-emerald-300">
(±{TIME_MARGIN_YEARS})
</span>
)}
</div>
)}

{/* event title and custom marker */}
<div className="text-xs font-medium text-[#94A3B8]">
{activeTeam.name}
{state.currentCard.isCustom
? ` · ${t.customTag}`
: ''}
</div>
<h2
data-testid="tv-current-card-title"
className="font-display mt-1 text-2xl font-bold leading-snug text-[#F8F6F0] sm:text-3xl lg:text-4xl"
>
{getCardTitle(state.currentCard, state.settings.lang)}
</h2>

{/* placing state shows mystery year badge */}
{state.phase === 'PLACING' && (
<div className="mt-4 flex flex-col items-center gap-1.5">
<div className="rounded-xl border-2 border-[#E6B85C]/65 bg-[#0A0C14] px-6 py-2 font-mono-num text-4xl font-extrabold tracking-widest text-[#E6B85C]">
???
</div>
<div className="text-xs text-[#94A3B8]">
{t.mysteryHint}
</div>
</div>
)}

{/* revealing state launches mechanical odometer */}
{state.phase === 'REVEALING' && state.revealResult && (
<div className="mt-4">
<Odometer
startYear={state.revealResult.odometerStartYear}
targetYear={state.revealResult.card.year}
spinning={true}
outcome="spinning"
/>
</div>
)}

{/* win result banner with fact and safe progress */}
{state.phase === 'RESULT_WIN' && state.revealResult && (
<div className="mt-4 flex flex-col items-center gap-3">
<Odometer
startYear={state.revealResult.card.year}
targetYear={state.revealResult.card.year}
spinning={false}
outcome="win"
/>
<div className="text-lg font-bold text-emerald-300">
{state.revealResult.autoBanked
? `${t.jackpotTitle} · ${t.jackpotSub}`
: `${t.hitTitle} · ${t.roundBank}: ${state.roundBank} ${t.pts}`}
</div>
{getCardFact(
state.revealResult.card,
state.settings.lang
) && (
<p className="max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
{getCardFact(
state.revealResult.card,
state.settings.lang
)}
</p>
)}
</div>
)}

{/* loss result banner showing bank burned and fact */}
{state.phase === 'RESULT_LOSS' && state.revealResult && (
<div className="mt-4 flex flex-col items-center gap-3">
<Odometer
startYear={state.revealResult.card.year}
targetYear={state.revealResult.card.year}
spinning={false}
outcome="loss"
/>
<div className="text-lg font-bold text-red-400">
{t.missTitle} · {t.bankBurned}
{state.revealResult.burnedPoints > 0
? ` (-${state.revealResult.burnedPoints})`
: ''}
</div>
{getCardFact(
state.revealResult.card,
state.settings.lang
) && (
<p className="max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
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

{/* living horizontal timeline axis with auto-zoom */}
{/* neighboring cards spread apart smoothly on select */}
<div className="relative flex w-full items-center justify-center overflow-hidden py-6">
<div
aria-hidden="true"
className="pointer-events-none absolute inset-x-6 top-1/2 h-[2px] -translate-y-1/2 bg-gradient-to-r from-transparent via-[#E6B85C]/55 to-transparent"
/>

<div
data-testid="tv-timeline"
className="relative z-10 flex items-center justify-center gap-3 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
style={{
transform: `translate3d(${timelineTransform.shiftPx}px, 0, 0) scale(${timelineTransform.scale})`
}}
>
{Array.from(
{ length: state.timeline.length + 1 },
(_, slotIdx) => {
const cardAfter = state.timeline[slotIdx] || null;
const isSelected =
state.selectedSlot === slotIdx &&
(state.phase === 'PLACING' ||
state.phase === 'REVEALING');

return (
<div
key={`seg-${slotIdx}`}
className="flex items-center gap-3"
>
{/* numbered insertion slot button on timeline */}
{state.phase !== 'RESULT_WIN' &&
state.phase !== 'RESULT_LOSS' && (
<button
type="button"
data-testid={`tv-slot-${slotIdx + 1}`}
onClick={() => {
chronoSound.unlock();
sendAction({
type: 'select_slot',
slot: slotIdx
});
}}
className={`flex flex-col items-center justify-center rounded-xl border-2 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
isSelected
? 'animate-slot-pulse h-36 w-36 border-[#E6B85C] bg-[#1C1F33] text-[#FDE68A]'
: 'h-24 w-14 border-dashed border-white/25 bg-[#101320]/90 text-[#94A3B8] hover:border-[#E6B85C]/70 hover:text-white'
}`}
>
<span className="font-mono-num text-xl font-extrabold">
{slotIdx + 1}
</span>
{isSelected && (
<span className="mt-1 px-2 text-center text-[11px] font-semibold leading-tight text-[#FDE68A]">
{corridorText}
</span>
)}
</button>
)}

{/* revealed chronological card on the axis */}
{cardAfter && (
<article
className={`flex h-40 w-44 shrink-0 flex-col justify-between rounded-2xl border p-4 shadow-xl transition-all duration-500 ${
cardAfter.justPlaced
? cardAfter.placedCorrectly
? 'border-emerald-400 bg-emerald-950/60'
: 'border-red-400 bg-red-950/60'
: 'border-white/15 bg-[#12141F]'
}`}
>
<div className="flex items-center justify-between">
<span className="font-mono-num text-2xl font-extrabold text-[#E6B85C]">
{cardAfter.event.year}
</span>
{cardAfter.isAnchor && (
<span className="text-[10px] font-semibold text-[#94A3B8]">
{t.anchorTag}
</span>
)}
</div>
<div className="line-clamp-3 text-sm font-semibold leading-snug text-[#F8F6F0]">
{getCardTitle(
cardAfter.event,
state.settings.lang
)}
</div>
</article>
)}
</div>
);
}
)}
</div>
</div>
</main>

{/* subtle bottom streak & chain progress footer */}
<footer className="flex items-center justify-between text-xs text-[#8087A2]">
<div>
{t.activeTurn}:{' '}
<span className="font-semibold text-[#F8F6F0]">
{activeTeam.name}
</span>
</div>
<div>
{state.streak} / {MAX_CHAIN}{' '}
{state.settings.lang === 'uk'
? 'у поточній серії'
: 'in current chain'}
</div>
</footer>
</div>
)}

{/* pause modal overlay */}
{state.status === 'PAUSED' && (
<div className="fixed inset-0 z-40 flex items-center justify-center bg-[#08090E]/85 p-6">
<div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#12141F] p-7 text-center shadow-2xl">
<h2 className="font-display text-3xl font-bold text-[#F8F6F0]">
{t.paused}
</h2>
<div className="mt-6 flex flex-col gap-3">
<button
type="button"
onClick={() => sendAction({ type: 'resume_game' })}
className="min-h-[48px] rounded-xl bg-[#E6B85C] px-6 py-3 font-bold text-[#08090E] hover:bg-[#F1C974]"
>
{t.resume}
</button>
<button
type="button"
onClick={() => sendAction({ type: 'start_game' })}
className="min-h-[48px] rounded-xl border border-white/15 bg-[#191C2B] px-6 py-3 font-semibold text-[#F8F6F0] hover:border-[#E6B85C]"
>
{t.restart}
</button>
<button
type="button"
onClick={() => sendAction({ type: 'reset_game' })}
className="min-h-[44px] rounded-xl px-6 py-2.5 text-sm text-[#94A3B8] hover:text-white"
>
{t.backToLobby}
</button>
</div>
</div>
</div>
)}

{/* final podium and victory modal */}
{state.status === 'GAME_OVER' && (
<div className="fixed inset-0 z-40 flex items-center justify-center bg-[#08090E]/88 p-6">
<div className="w-full max-w-lg rounded-2xl border border-[#E6B85C]/50 bg-[#12141F] p-8 text-center shadow-2xl">
<div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E6B85C]/15 text-[#E6B85C]">
<Trophy className="h-7 w-7" />
</div>
<h2 className="font-display mt-4 text-4xl font-bold text-[#F8F6F0]">
{t.gameOver}
</h2>
<p className="mt-1 text-sm text-[#E6B85C]">
{t.winner}: {sortedWinners[0]?.name}
</p>

<div className="mt-6 space-y-2.5 text-left">
{sortedWinners.map((tm, idx) => (
<div
key={tm.id}
className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
idx === 0
? 'border-[#E6B85C] bg-[#1C1F33]'
: 'border-white/10 bg-[#10121C]'
}`}
>
<div className="flex items-center gap-3">
<span className="font-mono-num text-sm font-bold text-[#94A3B8]">
#{idx + 1}
</span>
<span
className="h-3 w-3 rounded-sm"
style={{ backgroundColor: tm.color }}
/>
<div>
<div className="font-semibold text-[#F8F6F0]">
{tm.name}
</div>
<div className="text-xs text-[#94A3B8]">
{t.bestStreak}: {tm.bestStreak}/{MAX_CHAIN}
</div>
</div>
</div>
<div className="font-mono-num text-2xl font-extrabold text-[#E6B85C]">
{tm.score}
</div>
</div>
))}
</div>

<div className="mt-7 flex items-center justify-center gap-3">
<button
type="button"
data-start="true"
onClick={() => sendAction({ type: 'start_game' })}
className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#E6B85C] px-7 py-3 font-bold text-[#08090E] hover:bg-[#F1C974]"
>
<RotateCcw className="h-4 w-4" />
{t.playAgain}
</button>
<button
type="button"
onClick={() => sendAction({ type: 'reset_game' })}
className="min-h-[48px] rounded-xl border border-white/15 bg-[#191C2B] px-5 py-3 text-sm font-semibold text-[#F8F6F0] hover:border-white/30"
>
{t.backToLobby}
</button>
</div>
</div>
</div>
)}
</div>
);
}
