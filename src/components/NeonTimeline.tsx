// animated procedural timeline track for tv broadcast
// supports neon, steampunk clockwork, and classic modes
import { useMemo } from 'react';
import { getSlotBounds } from '../game/engine';
import { Dict, getCardTitle } from '../game/i18n';
import { GameState } from '../game/types';

interface NeonTimelineProps {
state: GameState;
t: Dict;
}

export function NeonTimeline({ state, t }: NeonTimelineProps) {
const theme = state.settings.theme;
const isNeon = theme === 'neon';
const isSteam = theme === 'steampunk';

// smooth auto-zoom and camera pan inside 1920px track
// keeps all cards and slots visible from across room
const timelineTransform = useMemo(() => {
const count = state.timeline.length;
const baseScale =
count <= 1
? 1
: count === 2
? 0.94
: count === 3
? 0.84
: count === 4
? 0.74
: count === 5
? 0.66
: 0.58;

const focusIdx =
state.phase === 'REVEALING' && state.revealResult
? state.revealResult.chosenSlot
: state.selectedSlot;

if (focusIdx === null || focusIdx < 0 || count === 0) {
return { scale: baseScale, shiftPx: 0 };
}
const totalSlots = count + 1;
const centerIndex = (totalSlots - 1) / 2;
const delta = centerIndex - focusIdx;
const stepPx = count <= 2 ? 120 : 165;
const zoomBoost = count >= 3 ? 0.06 : 0.02;
return {
scale: Math.min(1.02, baseScale + zoomBoost),
shiftPx: Math.max(-280, Math.min(280, delta * stepPx))
};
}, [
state.timeline.length,
state.selectedSlot,
state.phase,
state.revealResult
]);

// compute concise year-range text for every slot
// makes every insertion slot readable before selection
const slotLabels = useMemo(() => {
const total = state.timeline.length + 1;

return Array.from({ length: total }, (_, idx) => {
const b = getSlotBounds(state.timeline, idx);
if (b.minYear === null && b.maxYear !== null) {
return `${t.before} ${b.maxYear}`;
}
if (b.minYear !== null && b.maxYear === null) {
return `${t.after} ${b.minYear}`;
}
return `${b.minYear}–${b.maxYear}`;
});
}, [state.timeline, t]);

const showSlots =
state.phase === 'PLACING' || state.phase === 'REVEALING';

return (
<div className="relative flex h-[320px] w-full items-center justify-center overflow-hidden">
{/* theme-specific horizontal timeline rail */}
{isNeon ? (
<div
aria-hidden="true"
className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2"
>
{/* atmospheric magenta violet energy halo without css blur */}
<div
className="h-[26px] w-full"
style={{
background:
'linear-gradient(180deg, rgba(168,85,247,0) 0%, rgba(168,85,247,0.3) 50%, rgba(168,85,247,0) 100%)'
}}
/>
{/* sharp electric cyan-magenta laser tube */}
<div
className="absolute inset-x-8 top-1/2 h-[4px] -translate-y-1/2 rounded-full"
style={{
background:
'linear-gradient(90deg, rgba(34,211,238,0) 0%, #22D3EE 18%, #A855F7 50%, #EC4899 82%, rgba(236,72,153,0) 100%)',
boxShadow:
'0 0 18px rgba(34,211,238,0.8), 0 0 34px rgba(236,72,153,0.45)'
}}
/>
{/* glowing chronological ruler tick marks svg */}
<svg
viewBox="0 0 1860 32"
className="absolute inset-x-8 top-1/2 h-[32px] w-[calc(100%-64px)] -translate-y-1/2 opacity-45"
preserveAspectRatio="none"
>
{Array.from({ length: 62 }, (_, i) => {
const x = 15 + i * 30;
const tall = i % 5 === 0;
return (
<line
key={i}
x1={x}
y1={tall ? 4 : 10}
x2={x}
y2={tall ? 28 : 22}
stroke={i % 2 === 0 ? '#22D3EE' : '#EC4899'}
strokeWidth={tall ? 2 : 1}
/>
);
})}
</svg>
{/* animated photon pulse packet left to right */}
<div
className="animate-neon-sweep absolute left-0 top-1/2 h-[6px] w-[220px] -translate-y-1/2 rounded-full"
style={{
background:
'linear-gradient(90deg, rgba(34,211,238,0), #67E8F9 60%, #FFFFFF 90%, rgba(255,255,255,0))',
boxShadow: '0 0 22px #22D3EE'
}}
/>
{/* reverse magenta photon pulse right to left */}
<div
className="animate-neon-sweep-rev absolute left-0 top-1/2 h-[5px] w-[170px] -translate-y-1/2 rounded-full"
style={{
background:
'linear-gradient(270deg, rgba(236,72,153,0), #F472B6 60%, #FFFFFF 92%, rgba(255,255,255,0))',
boxShadow: '0 0 20px #EC4899'
}}
/>
</div>
) : isSteam ? (
<div
aria-hidden="true"
className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2"
>
{/* riveted copper steam-pipe rail */}
<div
className="mx-8 h-[12px] rounded-full border-y border-[#C87544]/80"
style={{
background:
'linear-gradient(180deg, #5C321C 0%, #C87544 45%, #3B1F11 100%)'
}}
/>
{/* oxidized verdigris steam pressure pulse */}
<div
className="animate-neon-sweep absolute left-0 top-1/2 h-[5px] w-[200px] -translate-y-1/2 rounded-full"
style={{
background:
'linear-gradient(90deg, rgba(45,212,191,0), #2DD4BF 60%, #F3E8DC 92%, rgba(243,232,220,0))'
}}
/>
{/* copper rail rivets */}
<svg
viewBox="0 0 1860 20"
className="absolute inset-x-8 top-1/2 h-[20px] w-[calc(100%-64px)] -translate-y-1/2 opacity-75"
preserveAspectRatio="none"
>
{Array.from({ length: 38 }, (_, i) => (
<circle
key={i}
cx={24 + i * 48}
cy={10}
r={2.5}
fill="#F3E8DC"
opacity="0.55"
/>
))}
</svg>
</div>
) : (
<div
aria-hidden="true"
className="pointer-events-none absolute inset-x-10 top-1/2 h-[3px] -translate-y-1/2 bg-gradient-to-r from-transparent via-[#38BDF8]/70 to-transparent"
/>
)}

{/* scaled timeline track with slots and cards */}
<div
data-testid="tv-timeline"
className="relative z-10 flex items-center justify-center gap-5 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
style={{
transform: `translate3d(${timelineTransform.shiftPx}px, 0, 0) scale(${timelineTransform.scale})`
}}
>
{Array.from(
{ length: state.timeline.length + 1 },
(_, slotIdx) => {
const cardAfter = state.timeline[slotIdx] || null;
const isSelected =
state.selectedSlot === slotIdx && showSlots;
const rangeText = slotLabels[slotIdx] || '';

return (
<div
key={`seg-${slotIdx}`}
className="flex items-center gap-5"
>
{/* always-visible insertion slot node on timeline */}
{showSlots &&
(isNeon ? (
<div
data-testid={`tv-slot-${slotIdx + 1}`}
className={`relative flex shrink-0 flex-col items-center justify-center rounded-[22px] border-2 px-3 py-3 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
isSelected
? 'animate-neon-lock h-[238px] w-[224px] border-[#EC4899] bg-[#1D0B38] text-white shadow-[0_0_34px_rgba(236,72,153,0.7),0_0_60px_rgba(34,211,238,0.35)]'
: 'animate-neon-portal h-[196px] w-[148px] border-[#22D3EE]/80 bg-[#0A0720] text-[#E0F2FE] shadow-[0_0_22px_rgba(34,211,238,0.35)]'
}`}
>
{isSelected && (
<div
aria-hidden="true"
className="animate-neon-beam pointer-events-none absolute -top-[88px] left-1/2 h-[88px] w-[6px] -translate-x-1/2 rounded-full"
style={{
background:
'linear-gradient(180deg, rgba(34,211,238,0) 0%, #22D3EE 45%, #EC4899 100%)',
boxShadow:
'0 0 18px #EC4899, 0 0 32px #22D3EE'
}}
/>
)}

{/* corner targeting reticle brackets */}
<span
aria-hidden="true"
className={`pointer-events-none absolute left-2 top-2 h-3.5 w-3.5 rounded-tl-md border-l-2 border-t-2 ${
isSelected
? 'border-[#F472B6]'
: 'border-[#22D3EE]/80'
}`}
/>
<span
aria-hidden="true"
className={`pointer-events-none absolute right-2 top-2 h-3.5 w-3.5 rounded-tr-md border-r-2 border-t-2 ${
isSelected
? 'border-[#F472B6]'
: 'border-[#22D3EE]/80'
}`}
/>
<span
aria-hidden="true"
className={`pointer-events-none absolute bottom-2 left-2 h-3.5 w-3.5 rounded-bl-md border-b-2 border-l-2 ${
isSelected
? 'border-[#22D3EE]'
: 'border-[#A855F7]/80'
}`}
/>
<span
aria-hidden="true"
className={`pointer-events-none absolute bottom-2 right-2 h-3.5 w-3.5 rounded-br-md border-b-2 border-r-2 ${
isSelected
? 'border-[#22D3EE]'
: 'border-[#A855F7]/80'
}`}
/>

<span
className={`text-[13px] font-extrabold uppercase tracking-[2.5px] ${
isSelected
? 'text-[#F9A8D4]'
: 'text-[#67E8F9]'
}`}
>
{t.slot}
</span>

<div className="relative my-2 flex h-[72px] w-[72px] items-center justify-center">
<svg
aria-hidden="true"
viewBox="0 0 80 80"
className={`absolute inset-0 h-full w-full ${
isSelected ? 'animate-neon-spin' : ''
}`}
>
<circle
cx="40"
cy="40"
r="34"
fill="none"
stroke={isSelected ? '#EC4899' : '#22D3EE'}
strokeWidth={isSelected ? '3' : '2'}
strokeDasharray={isSelected ? '16 8' : '6 6'}
opacity={isSelected ? 0.95 : 0.7}
/>
</svg>
<span
className="relative z-10 font-mono-num text-[38px] font-black leading-none"
style={{
textShadow: isSelected
? '0 0 20px rgba(236,72,153,0.95), 0 0 10px rgba(34,211,238,0.8)'
: '0 0 14px rgba(34,211,238,0.85)'
}}
>
{slotIdx + 1}
</span>
</div>

<span
className={`mt-1 text-center font-mono-num font-extrabold leading-tight ${
isSelected
? 'text-[20px] text-[#67E8F9]'
: 'text-[16px] text-[#CBD5E1]'
}`}
>
{rangeText}
</span>
</div>
) : isSteam ? (
<div
data-testid={`tv-slot-${slotIdx + 1}`}
className={`relative flex shrink-0 flex-col items-center justify-center rounded-[20px] border-3 px-3 py-3 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
isSelected
? 'animate-slot-pulse h-[234px] w-[220px] border-[#2DD4BF] bg-[#162724] text-[#F3E8DC] shadow-[0_0_30px_rgba(45,212,191,0.45)]'
: 'h-[192px] w-[148px] border-[#C87544]/85 bg-[#1B100B] text-[#F3E8DC]'
}`}
>
{isSelected && (
<div
aria-hidden="true"
className="animate-neon-beam pointer-events-none absolute -top-[82px] left-1/2 h-[82px] w-[6px] -translate-x-1/2 rounded-full"
style={{
background:
'linear-gradient(180deg, rgba(45,212,191,0) 0%, #2DD4BF 55%, #C87544 100%)'
}}
/>
)}

{/* four copper corner rivets */}
<span className="absolute left-2.5 top-2.5 h-2 w-2 rounded-full bg-[#C87544]" />
<span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#C87544]" />
<span className="absolute bottom-2.5 left-2.5 h-2 w-2 rounded-full bg-[#C87544]" />
<span className="absolute bottom-2.5 right-2.5 h-2 w-2 rounded-full bg-[#C87544]" />

<span
className={`text-[13px] font-extrabold uppercase tracking-[2.5px] ${
isSelected ? 'text-[#5EEAD4]' : 'text-[#C87544]'
}`}
>
{t.slot}
</span>

{/* spinning clockwork cogwheel ring around slot numeral */}
<div className="relative my-2 flex h-[72px] w-[72px] items-center justify-center">
<svg
aria-hidden="true"
viewBox="0 0 80 80"
className={`absolute inset-0 h-full w-full ${
isSelected ? 'animate-gear-spin' : 'animate-gear-rev'
}`}
>
<circle
cx="40"
cy="40"
r="32"
fill="none"
stroke={isSelected ? '#2DD4BF' : '#C87544'}
strokeWidth="3.5"
strokeDasharray="7 5"
/>
<circle
cx="40"
cy="40"
r="24"
fill="none"
stroke={isSelected ? '#5EEAD4' : '#9A5B36'}
strokeWidth="1.5"
/>
</svg>
<span className="relative z-10 font-mono-num text-[38px] font-black leading-none text-[#F3E8DC]">
{slotIdx + 1}
</span>
</div>

<span
className={`mt-1 text-center font-mono-num font-extrabold leading-tight ${
isSelected
? 'text-[19px] text-[#99F6E4]'
: 'text-[15px] text-[#D6C3B3]'
}`}
>
{rangeText}
</span>
</div>
) : (
<div
data-testid={`tv-slot-${slotIdx + 1}`}
className={`flex shrink-0 flex-col items-center justify-center rounded-2xl border-3 px-2 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
isSelected
? 'animate-slot-pulse h-[216px] w-[204px] border-[#A855F7] bg-[#1E1B4B] text-[#E0F2FE] shadow-[0_0_26px_rgba(168,85,247,0.45)]'
: 'h-[178px] w-[128px] border-dashed border-[#38BDF8]/65 bg-[#0F172A] text-[#E2E8F0]'
}`}
>
<span className="text-[12px] font-extrabold uppercase tracking-widest text-[#38BDF8]">
{t.slot}
</span>
<span className="font-mono-num text-[36px] font-black leading-tight">
{slotIdx + 1}
</span>
<span
className={`mt-1 text-center font-mono-num font-bold leading-tight ${
isSelected
? 'text-[18px] text-[#C4B5FD]'
: 'text-[15px] text-[#94A3B8]'
}`}
>
{rangeText}
</span>
</div>
))}

{/* revealed event card anchored onto timeline */}
{cardAfter &&
(isNeon ? (
<article
className={`relative flex h-[228px] w-[268px] shrink-0 flex-col justify-between rounded-[22px] border-2 p-5 transition-all duration-500 ${
cardAfter.justPlaced
? cardAfter.placedCorrectly
? 'animate-neon-land border-[#34D399] bg-[#06231C] shadow-[0_0_36px_rgba(52,211,153,0.48)]'
: 'animate-neon-land border-[#FB7185] bg-[#280818] shadow-[0_0_36px_rgba(251,113,133,0.48)]'
: cardAfter.isAnchor
? 'border-[#22D3EE] bg-[#0B122C] shadow-[0_0_30px_rgba(34,211,238,0.35)]'
: 'border-[#A855F7]/75 bg-[#120A29] shadow-[0_0_24px_rgba(168,85,247,0.28)]'
}`}
>
<div
aria-hidden="true"
className="pointer-events-none absolute inset-x-5 top-0 h-[3px] rounded-b-full"
style={{
background: cardAfter.justPlaced
? cardAfter.placedCorrectly
? '#34D399'
: '#FB7185'
: cardAfter.isAnchor
? 'linear-gradient(90deg, #22D3EE, #38BDF8)'
: 'linear-gradient(90deg, #A855F7, #EC4899)'
}}
/>

<div className="flex items-center justify-between gap-2">
<span
className="font-mono-num text-[42px] font-black leading-none"
style={{
color: cardAfter.justPlaced
? cardAfter.placedCorrectly
? '#6EE7B7'
: '#FDA4AF'
: cardAfter.isAnchor
? '#67E8F9'
: '#F0ABFC',
textShadow: cardAfter.isAnchor
? '0 0 18px rgba(34,211,238,0.75)'
: '0 0 16px rgba(236,72,153,0.55)'
}}
>
{cardAfter.event.year}
</span>
{cardAfter.isAnchor && (
<span className="rounded-md border border-[#22D3EE]/60 bg-[#082F49] px-2 py-0.5 text-[12px] font-extrabold uppercase tracking-wider text-[#67E8F9]">
{t.anchorTag}
</span>
)}
</div>

<div className="line-clamp-3 text-[21px] font-bold leading-snug text-[#F8FAFC]">
{getCardTitle(
cardAfter.event,
state.settings.lang
)}
</div>

<div className="flex items-center justify-between text-[13px] font-bold uppercase tracking-wider text-[#94A3B8]">
<span className="inline-flex items-center gap-2">
<span
className="h-2.5 w-2.5 rounded-full"
style={{
backgroundColor: cardAfter.justPlaced
? cardAfter.placedCorrectly
? '#34D399'
: '#FB7185'
: cardAfter.isAnchor
? '#22D3EE'
: '#EC4899',
boxShadow: cardAfter.isAnchor
? '0 0 10px #22D3EE'
: '0 0 10px #EC4899'
}}
/>
{cardAfter.event.isCustom ? t.customTag : ''}
</span>
</div>
</article>
) : isSteam ? (
<article
className={`relative flex h-[226px] w-[264px] shrink-0 flex-col justify-between rounded-[20px] border-3 p-5 shadow-2xl transition-all duration-500 ${
cardAfter.justPlaced
? cardAfter.placedCorrectly
? 'animate-neon-land border-[#2DD4BF] bg-[#0F2622]'
: 'animate-neon-land border-[#FB7185] bg-[#2D1014]'
: cardAfter.isAnchor
? 'border-[#C87544] bg-[#21140D]'
: 'border-[#9A5B36] bg-[#19100B]'
}`}
>
{/* riveted brass plate bolts */}
<span className="absolute left-2.5 top-2.5 h-2 w-2 rounded-full bg-[#C87544]/80" />
<span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#C87544]/80" />
<span className="absolute bottom-2.5 left-2.5 h-2 w-2 rounded-full bg-[#C87544]/80" />
<span className="absolute bottom-2.5 right-2.5 h-2 w-2 rounded-full bg-[#C87544]/80" />

<div className="flex items-center justify-between gap-2 pt-1">
<span
className={`font-mono-num text-[40px] font-black leading-none ${
cardAfter.justPlaced
? cardAfter.placedCorrectly
? 'text-[#5EEAD4]'
: 'text-[#FDA4AF]'
: 'text-[#E0915E]'
}`}
>
{cardAfter.event.year}
</span>
{cardAfter.isAnchor && (
<span className="rounded border border-[#2DD4BF]/60 bg-[#122D28] px-2 py-0.5 text-[12px] font-extrabold uppercase tracking-wider text-[#5EEAD4]">
{t.anchorTag}
</span>
)}
</div>

<div className="line-clamp-3 text-[20px] font-bold leading-snug text-[#F3E8DC]">
{getCardTitle(
cardAfter.event,
state.settings.lang
)}
</div>

<div className="text-[12px] font-bold uppercase tracking-wider text-[#C87544]">
{cardAfter.event.isCustom ? t.customTag : ''}
</div>
</article>
) : (
<article
className={`flex h-[216px] w-[250px] shrink-0 flex-col justify-between rounded-2xl border-2 p-5 shadow-2xl transition-all duration-500 ${
cardAfter.justPlaced
? cardAfter.placedCorrectly
? 'border-[#34D399] bg-[#064E3B]/80'
: 'border-[#F43F5E] bg-[#4C0519]/80'
: cardAfter.isAnchor
? 'border-[#38BDF8] bg-[#131C2E]'
: 'border-[#1E293B] bg-[#111827]'
}`}
>
<div className="flex items-center justify-between">
<span className="font-mono-num text-[38px] font-black leading-none text-[#38BDF8]">
{cardAfter.event.year}
</span>
{cardAfter.isAnchor && (
<span className="text-[13px] font-extrabold uppercase tracking-wider text-[#A855F7]">
{t.anchorTag}
</span>
)}
</div>
<div className="line-clamp-3 text-[20px] font-bold leading-snug text-[#F8FAFC]">
{getCardTitle(
cardAfter.event,
state.settings.lang
)}
</div>
</article>
))}
</div>
);
}
)}
</div>
</div>
);
}
