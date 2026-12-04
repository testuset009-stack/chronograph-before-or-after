// 4-digit mechanical year odometer drum display
// supports neon, classic, and steampunk riveted drums
import { useEffect, useRef, useState } from 'react';
import { ThemeId } from '../game/types';
import { chronoSound } from '../utils/sound';

interface OdometerProps {
startYear: number;
targetYear: number;
spinning: boolean;
outcome: 'spinning' | 'win' | 'loss';
theme?: ThemeId;
}

export function Odometer({
startYear,
targetYear,
spinning,
outcome,
theme = 'neon'
}: OdometerProps) {
const [shownYear, setShownYear] = useState(
spinning ? startYear : targetYear
);
const lastTickYearRef = useRef<number>(startYear);

useEffect(() => {
if (!spinning) {
setShownYear(targetYear);
return;
}

let rafId = 0;
const duration = 2050;
const startedAt = performance.now();
const totalDiff = targetYear - startYear;
// add extra spin cycles so close years feel dramatic
const extraSpin = totalDiff >= 0 ? 120 : -120;
const fullDelta = totalDiff + extraSpin;
lastTickYearRef.current = startYear;

function step(now: number): void {
const elapsed = now - startedAt;
const t = Math.min(1, elapsed / duration);
// cubic ease-out for realistic mechanical brake
const eased = 1 - Math.pow(1 - t, 3);
const rawVal = Math.round(startYear + fullDelta * eased);
const val = t >= 1 ? targetYear : rawVal;

if (val !== lastTickYearRef.current) {
const stepDiff = Math.abs(val - lastTickYearRef.current);
// throttle ratchet sound when spinning fast
if (stepDiff >= (t < 0.55 ? 6 : t < 0.85 ? 2 : 1)) {
chronoSound.playRatchet(0.85 + t * 0.4);
lastTickYearRef.current = val;
}
}
setShownYear(val);

if (t < 1) {
rafId = requestAnimationFrame(step);
}
}

rafId = requestAnimationFrame(step);
return () => cancelAnimationFrame(rafId);
}, [startYear, targetYear, spinning]);

const isNeg = shownYear < 0;
const digits = String(Math.abs(shownYear))
.padStart(4, '0')
.split('');
const isNeon = theme === 'neon';
const isSteam = theme === 'steampunk';

const borderClass = isNeon
? outcome === 'win'
? 'border-[#34D399] bg-[#041E17] text-[#6EE7B7] shadow-[0_0_26px_rgba(52,211,153,0.55)]'
: outcome === 'loss'
? 'border-[#FB7185] bg-[#240615] text-[#FDA4AF] shadow-[0_0_26px_rgba(251,113,133,0.55)]'
: 'border-[#22D3EE] bg-[#060314] text-[#67E8F9] shadow-[0_0_28px_rgba(34,211,238,0.48)]'
: isSteam
? outcome === 'win'
? 'border-[#2DD4BF] bg-[#0E2420] text-[#99F6E4]'
: outcome === 'loss'
? 'border-[#FB7185] bg-[#2A0E12] text-[#FDA4AF]'
: 'border-[#C87544] bg-[#160D09] text-[#F3E8DC]'
: outcome === 'win'
? 'border-emerald-400 bg-emerald-950/90 text-emerald-200'
: outcome === 'loss'
? 'border-rose-400 bg-rose-950/90 text-rose-200'
: 'border-[#38BDF8] bg-[#060911] text-[#E0F2FE]';

return (
<div
className="inline-flex items-center gap-3"
aria-live="polite"
data-testid="year-odometer"
>
{isNeg && (
<span
className={`font-mono-num text-5xl font-extrabold ${
isNeon
? 'text-[#EC4899]'
: isSteam
? 'text-[#C87544]'
: 'text-[#38BDF8]'
}`}
>
-
</span>
)}
{digits.map((ch, idx) => (
<div
key={idx}
className={`relative flex h-24 w-20 items-center justify-center overflow-hidden rounded-2xl border-3 font-mono-num text-6xl font-extrabold shadow-xl transition-colors duration-200 ${borderClass}`}
>
<div
aria-hidden="true"
className={`pointer-events-none absolute inset-x-0 top-1/2 h-[2px] ${
isNeon
? 'bg-[#22D3EE]/30'
: isSteam
? 'bg-[#C87544]/40'
: 'bg-black/50'
}`}
/>
<span
className="relative z-10 leading-none"
style={
isNeon
? {
textShadow:
outcome === 'win'
? '0 0 18px rgba(52,211,153,0.85)'
: outcome === 'loss'
? '0 0 18px rgba(251,113,133,0.85)'
: '0 0 18px rgba(34,211,238,0.85)'
}
: undefined
}
>
{ch}
</span>
</div>
))}
</div>
);
}
