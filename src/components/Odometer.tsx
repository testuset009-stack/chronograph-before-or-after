// 4-digit mechanical year odometer drum display
// plays synced web audio clicks while rolling to year
import { useEffect, useRef, useState } from 'react';
import { chronoSound } from '../utils/sound';

interface OdometerProps {
startYear: number;
targetYear: number;
spinning: boolean;
outcome: 'spinning' | 'win' | 'loss';
}

export function Odometer({
startYear,
targetYear,
spinning,
outcome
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

const borderClass =
outcome === 'win'
? 'border-emerald-400 bg-emerald-950/90 text-emerald-200'
: outcome === 'loss'
? 'border-rose-400 bg-rose-950/90 text-rose-200'
: 'border-[#38BDF8] bg-[#060911] text-[#FDE68A]';

return (
<div
className="inline-flex items-center gap-3"
aria-live="polite"
data-testid="year-odometer"
>
{isNeg && (
<span className="font-mono-num text-5xl font-extrabold text-[#E6B85C]">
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
className="pointer-events-none absolute inset-x-0 top-1/2 h-[2px] bg-black/50"
/>
<span className="relative z-10 leading-none">
{ch}
</span>
</div>
))}
</div>
);
}
