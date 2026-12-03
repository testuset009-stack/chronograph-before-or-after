// procedural inline svg brand marks for tv and host
// avoids external images so mobile safari stays fast

export function PurpleFoxMark({
size = 36
}: {
size?: number;
}) {
return (
<svg
width={size}
height={size}
viewBox="0 0 48 48"
fill="none"
aria-hidden="true"
className="shrink-0"
>
<polygon
points="8,6 19,16 11,26"
fill="#7E22CE"
/>
<polygon
points="40,6 29,16 37,26"
fill="#9333EA"
/>
<polygon
points="11,26 19,16 24,22 29,16 37,26 24,42"
fill="#A855F7"
/>
<polygon
points="16,27 24,42 32,27 24,31"
fill="#F8F6F0"
/>
<polygon
points="21,37 24,42 27,37"
fill="#18181B"
/>
<polygon
points="16,23 20,25 17,26"
fill="#E6B85C"
/>
<polygon
points="32,23 28,25 31,26"
fill="#E6B85C"
/>
</svg>
);
}

// horological dial emblem for title lobby screen
// uses pure geometric vector strokes in brass gold
export function ChronoDialEmblem({
size = 196
}: {
size?: number;
}) {
const ticks = Array.from({ length: 24 }, (_, i) => i);

return (
<svg
width={size}
height={size}
viewBox="0 0 220 220"
fill="none"
aria-hidden="true"
className="shrink-0"
>
<circle
cx="110"
cy="110"
r="102"
stroke="#E6B85C"
strokeOpacity="0.28"
strokeWidth="1.5"
/>
<circle
cx="110"
cy="110"
r="86"
stroke="#E6B85C"
strokeOpacity="0.65"
strokeWidth="2"
strokeDasharray="6 4"
/>
<circle
cx="110"
cy="110"
r="64"
stroke="#A855F7"
strokeOpacity="0.45"
strokeWidth="1.5"
/>
{ticks.map((i) => {
const ang = (i * 15 * Math.PI) / 180;
const major = i % 6 === 0;
const r1 = major ? 74 : 80;
const r2 = 86;
const x1 = 110 + Math.cos(ang) * r1;
const y1 = 110 + Math.sin(ang) * r1;
const x2 = 110 + Math.cos(ang) * r2;
const y2 = 110 + Math.sin(ang) * r2;
return (
<line
key={i}
x1={x1}
y1={y1}
x2={x2}
y2={y2}
stroke={major ? '#E6B85C' : '#94A3B8'}
strokeOpacity={major ? 0.9 : 0.4}
strokeWidth={major ? 2.5 : 1.2}
strokeLinecap="round"
/>
);
})}
<line
x1="110"
y1="110"
x2="110"
y2="54"
stroke="#E6B85C"
strokeWidth="3"
strokeLinecap="round"
/>
<line
x1="110"
y1="110"
x2="152"
y2="128"
stroke="#F8F6F0"
strokeWidth="2.5"
strokeLinecap="round"
/>
<circle cx="110" cy="110" r="7" fill="#E6B85C" />
<circle cx="110" cy="110" r="3" fill="#08090E" />
</svg>
);
}
