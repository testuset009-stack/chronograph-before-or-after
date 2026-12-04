// procedural html5 canvas2d backdrop and vfx engine
// supports neon, classic, and steampunk themes at 30fps
import { useEffect, useRef } from 'react';
import { ThemeId } from '../game/types';

interface Particle {
active: boolean;
x: number;
y: number;
vx: number;
vy: number;
size: number;
life: number;
maxLife: number;
color: string;
}

interface Shockwave {
active: boolean;
x: number;
y: number;
r: number;
maxR: number;
life: number;
maxLife: number;
color: string;
}

interface ChronoCanvasProps {
burstSeq: number;
burstKind: 'none' | 'win' | 'jackpot' | 'loss';
theme: ThemeId;
}

const POOL_SIZE = 160;
const WAVE_POOL_SIZE = 8;
const AMBIENT_COUNT = 42;

// draw mechanical cogwheel with beveled teeth
// pure canvas geometry for steampunk theme
function drawGear(
ctx: CanvasRenderingContext2D,
x: number,
y: number,
outerR: number,
teeth: number,
rot: number,
stroke: string,
fill: string
): void {
const innerR = outerR * 0.84;
const hubR = outerR * 0.32;
ctx.save();
ctx.translate(x, y);
ctx.rotate(rot);

ctx.beginPath();
for (let i = 0; i < teeth; i++) {
const a0 = (i / teeth) * Math.PI * 2;
const a1 = ((i + 0.35) / teeth) * Math.PI * 2;
const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
const a3 = ((i + 0.85) / teeth) * Math.PI * 2;
if (i === 0) {
ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
} else {
ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
}
ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
}
ctx.closePath();
ctx.fillStyle = fill;
ctx.fill();
ctx.strokeStyle = stroke;
ctx.lineWidth = 2;
ctx.stroke();

// gear spokes and hollow hub
ctx.beginPath();
ctx.arc(0, 0, hubR, 0, Math.PI * 2);
ctx.stroke();

for (let s = 0; s < 6; s++) {
const sa = (s * Math.PI * 2) / 6;
ctx.beginPath();
ctx.moveTo(Math.cos(sa) * hubR, Math.sin(sa) * hubR);
ctx.lineTo(
Math.cos(sa) * (innerR * 0.86),
Math.sin(sa) * (innerR * 0.86)
);
ctx.stroke();
}

ctx.restore();
}

export function ChronoCanvas({
burstSeq,
burstKind,
theme
}: ChronoCanvasProps) {
const canvasRef = useRef<HTMLCanvasElement | null>(null);
const themeRef = useRef<ThemeId>(theme);
const dirtyBgRef = useRef(true);
const burstFnRef = useRef<
((kind: 'win' | 'jackpot' | 'loss') => void) | null
>(null);

useEffect(() => {
themeRef.current = theme;
dirtyBgRef.current = true;
}, [theme]);

// fire particle burst when server reveals outcome
// skips initial zero sequence on first paint
useEffect(() => {
if (
burstSeq > 0 &&
burstKind !== 'none' &&
burstFnRef.current
) {
burstFnRef.current(burstKind);
}
}, [burstSeq, burstKind]);

useEffect(() => {
const canvas = canvasRef.current;
if (!canvas) return;
const ctx = canvas.getContext('2d', { alpha: false });
if (!ctx) return;

// offscreen buffer caches heavy radial backdrop
// keeps smart tv cpu fast across all 3 themes
const bgCanvas = document.createElement('canvas');
const bgCtx = bgCanvas.getContext('2d', { alpha: false });

let width = 1280;
let height = 720;

function rebuildBackdrop(): void {
if (!bgCtx) return;
bgCanvas.width = Math.max(1, Math.floor(width));
bgCanvas.height = Math.max(1, Math.floor(height));
const cur = themeRef.current;

if (cur === 'classic') {
const grad = bgCtx.createRadialGradient(
width * 0.5,
height * 0.42,
40,
width * 0.5,
height * 0.5,
Math.max(width, height) * 0.78
);
grad.addColorStop(0, '#131A2E');
grad.addColorStop(1, '#080B14');
bgCtx.fillStyle = grad;
bgCtx.fillRect(0, 0, width, height);
dirtyBgRef.current = false;
return;
}

if (cur === 'steampunk') {
// deep mahogany iron foundry backdrop with copper glow
const grad = bgCtx.createRadialGradient(
width * 0.5,
height * 0.42,
50,
width * 0.5,
height * 0.52,
Math.max(width, height) * 0.8
);
grad.addColorStop(0, '#261710');
grad.addColorStop(0.55, '#160D09');
grad.addColorStop(1, '#0A0604');
bgCtx.fillStyle = grad;
bgCtx.fillRect(0, 0, width, height);

// warm burnished copper and oxidized verdigris side washes
const copperWash = bgCtx.createRadialGradient(
width * 0.16,
height * 0.72,
10,
width * 0.16,
height * 0.72,
width * 0.38
);
copperWash.addColorStop(0, 'rgba(200, 117, 68, 0.16)');
copperWash.addColorStop(1, 'rgba(200, 117, 68, 0)');
bgCtx.fillStyle = copperWash;
bgCtx.fillRect(0, 0, width, height);

const tealWash = bgCtx.createRadialGradient(
width * 0.84,
height * 0.28,
10,
width * 0.84,
height * 0.28,
width * 0.34
);
tealWash.addColorStop(0, 'rgba(45, 212, 191, 0.1)');
tealWash.addColorStop(1, 'rgba(45, 212, 191, 0)');
bgCtx.fillStyle = tealWash;
bgCtx.fillRect(0, 0, width, height);

// subtle riveted blueprint horizontal lines
bgCtx.strokeStyle = 'rgba(200, 117, 68, 0.06)';
bgCtx.lineWidth = 1;
for (let y = 90; y < height; y += 90) {
bgCtx.beginPath();
bgCtx.moveTo(0, y);
bgCtx.lineTo(width, y);
bgCtx.stroke();
}

dirtyBgRef.current = false;
return;
}

// neon synthwave cyber-indigo backdrop
const bg = bgCtx.createRadialGradient(
width * 0.5,
height * 0.42,
60,
width * 0.5,
height * 0.52,
Math.max(width, height) * 0.82
);
bg.addColorStop(0, '#180B3B');
bg.addColorStop(0.55, '#0A051D');
bg.addColorStop(1, '#04020B');
bgCtx.fillStyle = bg;
bgCtx.fillRect(0, 0, width, height);

const leftGlow = bgCtx.createRadialGradient(
width * 0.14,
height * 0.72,
10,
width * 0.14,
height * 0.72,
width * 0.36
);
leftGlow.addColorStop(0, 'rgba(34, 211, 238, 0.14)');
leftGlow.addColorStop(1, 'rgba(34, 211, 238, 0)');
bgCtx.fillStyle = leftGlow;
bgCtx.fillRect(0, 0, width, height);

const rightGlow = bgCtx.createRadialGradient(
width * 0.86,
height * 0.72,
10,
width * 0.86,
height * 0.72,
width * 0.36
);
rightGlow.addColorStop(0, 'rgba(236, 72, 153, 0.14)');
rightGlow.addColorStop(1, 'rgba(236, 72, 153, 0)');
bgCtx.fillStyle = rightGlow;
bgCtx.fillRect(0, 0, width, height);

const horizonY = height * 0.64;
const vanishX = width * 0.5;
bgCtx.strokeStyle = 'rgba(34, 211, 238, 0.09)';
bgCtx.lineWidth = 1;
for (let k = -9; k <= 9; k++) {
bgCtx.beginPath();
bgCtx.moveTo(vanishX + k * 24, horizonY);
bgCtx.lineTo(vanishX + k * (width * 0.13), height);
bgCtx.stroke();
}

dirtyBgRef.current = false;
}

function resize(): void {
if (!canvas || !ctx) return;
width = canvas.clientWidth || 1920;
height = canvas.clientHeight || 1080;
canvas.width = Math.max(1, Math.floor(width));
canvas.height = Math.max(1, Math.floor(height));
ctx.setTransform(1, 0, 0, 1, 0, 0);
dirtyBgRef.current = true;
}

resize();
const ro = new ResizeObserver(resize);
ro.observe(canvas);

// pre-allocate ambient motes / steam wisps
// zero garbage collection inside frame loop
const ambients = Array.from(
{ length: AMBIENT_COUNT },
(_, i) => ({
x: ((i * 79) % 100) / 100,
y: ((i * 43) % 100) / 100,
vx: 0.012 + (i % 5) * 0.005,
vy: -(0.018 + (i % 4) * 0.006),
r: 1.2 + (i % 3) * 0.9,
steamR: 16 + (i % 5) * 10,
alpha: 0.16 + (i % 4) * 0.08,
hueIdx: i % 3
})
);

const pool: Particle[] = Array.from(
{ length: POOL_SIZE },
() => ({
active: false,
x: 0,
y: 0,
vx: 0,
vy: 0,
size: 3,
life: 0,
maxLife: 1,
color: '#22D3EE'
})
);
let poolCursor = 0;

const waves: Shockwave[] = Array.from(
{ length: WAVE_POOL_SIZE },
() => ({
active: false,
x: 0,
y: 0,
r: 10,
maxR: 500,
life: 0,
maxLife: 0.8,
color: '#22D3EE'
})
);
let waveCursor = 0;

function spawnWave(
x: number,
y: number,
maxR: number,
color: string,
maxLife: number
): void {
const w = waves[waveCursor];
waveCursor = (waveCursor + 1) % WAVE_POOL_SIZE;
w.active = true;
w.x = x;
w.y = y;
w.r = 24;
w.maxR = maxR;
w.life = 0;
w.maxLife = maxLife;
w.color = color;
}

function spawnBurst(kind: 'win' | 'jackpot' | 'loss'): void {
const cur = themeRef.current;
const cx = width * 0.5;
const cy = height * 0.44;
const count =
kind === 'jackpot' ? 96 : kind === 'win' ? 60 : 44;

const palette =
cur === 'steampunk'
? kind === 'loss'
? ['#FB7185', '#C87544', '#E11D48']
: ['#C87544', '#2DD4BF', '#F3E8DC', '#34D399']
: cur === 'classic'
? kind === 'loss'
? ['#FB7185', '#F43F5E', '#FDA4AF']
: ['#38BDF8', '#A855F7', '#34D399', '#E0F2FE']
: kind === 'loss'
? ['#FB7185', '#F43F5E', '#EC4899']
: ['#22D3EE', '#EC4899', '#34D399', '#A855F7'];

const waveColor =
kind === 'loss'
? '#FB7185'
: cur === 'steampunk'
? '#C87544'
: cur === 'classic'
? '#38BDF8'
: kind === 'jackpot'
? '#EC4899'
: '#22D3EE';

spawnWave(cx, cy, Math.max(width, height) * 0.5, waveColor, 0.8);
if (kind !== 'loss') {
spawnWave(cx, cy, Math.max(width, height) * 0.32, '#34D399', 0.6);
}

for (let i = 0; i < count; i++) {
const p = pool[poolCursor];
poolCursor = (poolCursor + 1) % POOL_SIZE;
const ang = (Math.PI * 2 * i) / count + (i % 7) * 0.08;
const speed =
(kind === 'jackpot' ? 280 : 195) + (i % 9) * 30;
p.active = true;
p.x = cx + Math.cos(ang) * 20;
p.y = cy + Math.sin(ang) * 20;
p.vx = Math.cos(ang) * speed;
p.vy = Math.sin(ang) * speed - (kind === 'loss' ? 20 : 95);
p.size = kind === 'jackpot' ? 4.8 : 3.4;
p.life = 0;
p.maxLife = kind === 'loss' ? 0.76 : 1.2;
p.color = palette[i % palette.length];
}
}

burstFnRef.current = spawnBurst;

let rafId = 0;
let lastTime = performance.now();
let elapsed = 0;
let angle = 0;
const neonMotes = ['#22D3EE', '#EC4899', '#A855F7'];
const classicMotes = ['#38BDF8', '#A855F7', '#94A3B8'];

function frame(now: number): void {
const rawDt = (now - lastTime) / 1000;
if (rawDt < 0.028) {
rafId = requestAnimationFrame(frame);
return;
}
lastTime = now;
const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
if (!ctx) return;

if (dirtyBgRef.current) {
rebuildBackdrop();
}

elapsed += dt;
angle += dt * 0.09;

// blit cached radial backdrop in one fast draw
ctx.drawImage(bgCanvas, 0, 0);

const cur = themeRef.current;
const cx = width * 0.5;
const cy = height * 0.46;
const baseR = Math.min(width, height) * 0.42;

if (cur === 'neon') {
const horizonY = height * 0.64;
const gridRows = 7;
const scroll = (elapsed * 0.45) % 1;
ctx.strokeStyle = 'rgba(168, 85, 247, 0.18)';
ctx.lineWidth = 1;
for (let r = 0; r < gridRows; r++) {
const norm = (r + scroll) / gridRows;
const easedY =
horizonY + Math.pow(norm, 1.85) * (height - horizonY);
ctx.globalAlpha = 0.08 + norm * 0.25;
ctx.beginPath();
ctx.moveTo(0, easedY);
ctx.lineTo(width, easedY);
ctx.stroke();
}
ctx.globalAlpha = 1;

ctx.save();
ctx.translate(cx, cy);
ctx.rotate(angle * 1.15);
ctx.strokeStyle = 'rgba(34, 211, 238, 0.2)';
ctx.lineWidth = 1.6;
ctx.beginPath();
ctx.arc(0, 0, baseR, 0, Math.PI * 2);
ctx.stroke();
for (let i = 0; i < 36; i++) {
const a = (i * Math.PI * 2) / 36;
const inner = i % 3 === 0 ? baseR - 18 : baseR - 8;
ctx.beginPath();
ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
ctx.lineTo(Math.cos(a) * baseR, Math.sin(a) * baseR);
ctx.stroke();
}
ctx.restore();

ctx.save();
ctx.translate(cx, cy);
ctx.rotate(-angle * 1.65);
ctx.strokeStyle = 'rgba(236, 72, 153, 0.2)';
ctx.lineWidth = 1.5;
ctx.setLineDash([12, 16]);
ctx.beginPath();
ctx.arc(0, 0, baseR * 0.76, 0, Math.PI * 2);
ctx.stroke();
ctx.setLineDash([]);
ctx.restore();

const axisY = height * 0.735;
for (let band = 0; band < 2; band++) {
ctx.beginPath();
const amp = band === 0 ? 11 : 7;
const freq = band === 0 ? 0.0042 : 0.0068;
const phase = elapsed * (band === 0 ? 2.4 : -3.1);
ctx.strokeStyle =
band === 0
? 'rgba(34, 211, 238, 0.24)'
: 'rgba(236, 72, 153, 0.2)';
ctx.lineWidth = band === 0 ? 2.2 : 1.5;
for (let x = 0; x <= width; x += 40) {
const y =
axisY +
Math.sin(x * freq + phase) * amp +
Math.cos(x * 0.002 - phase * 0.6) * 4;
if (x === 0) ctx.moveTo(x, y);
else ctx.lineTo(x, y);
}
ctx.stroke();
}
} else if (cur === 'steampunk') {
// interlocking clockwork copper gears turning on stage sides
drawGear(
ctx,
width * 0.08,
height * 0.84,
175,
18,
angle * 1.1,
'rgba(200, 117, 68, 0.26)',
'rgba(40, 22, 14, 0.45)'
);
drawGear(
ctx,
width * 0.19,
height * 0.94,
105,
12,
-angle * 1.65,
'rgba(45, 212, 191, 0.2)',
'rgba(24, 16, 12, 0.4)'
);
drawGear(
ctx,
width * 0.92,
height * 0.24,
165,
16,
-angle * 0.95,
'rgba(200, 117, 68, 0.24)',
'rgba(40, 22, 14, 0.42)'
);
drawGear(
ctx,
width * 0.83,
height * 0.14,
96,
12,
angle * 1.5,
'rgba(154, 91, 54, 0.24)',
'rgba(28, 16, 10, 0.38)'
);

// central faint brass-copper compass ring
ctx.save();
ctx.translate(cx, height * 0.48);
ctx.rotate(angle * 0.6);
ctx.strokeStyle = 'rgba(200, 117, 68, 0.16)';
ctx.lineWidth = 2;
ctx.beginPath();
ctx.arc(0, 0, baseR, 0, Math.PI * 2);
ctx.stroke();
ctx.setLineDash([8, 12]);
ctx.strokeStyle = 'rgba(45, 212, 191, 0.14)';
ctx.beginPath();
ctx.arc(0, 0, baseR * 0.82, 0, Math.PI * 2);
ctx.stroke();
ctx.setLineDash([]);
ctx.restore();
} else {
// classic subtle rotating blue-silver astrolabe rings
ctx.save();
ctx.translate(cx, height * 0.48);
ctx.rotate(angle);
ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
ctx.lineWidth = 1.25;
ctx.beginPath();
ctx.arc(0, 0, baseR, 0, Math.PI * 2);
ctx.stroke();

ctx.setLineDash([4, 14]);
ctx.strokeStyle = 'rgba(168, 85, 247, 0.1)';
ctx.beginPath();
ctx.arc(0, 0, baseR * 0.78, 0, Math.PI * 2);
ctx.stroke();
ctx.setLineDash([]);

for (let i = 0; i < 36; i++) {
const a = (i * Math.PI * 2) / 36;
const inner = i % 3 === 0 ? baseR - 14 : baseR - 7;
ctx.beginPath();
ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
ctx.lineTo(Math.cos(a) * baseR, Math.sin(a) * baseR);
ctx.stroke();
}
ctx.restore();
}

// drift ambient motes or rising steampunk steam wisps
for (let i = 0; i < ambients.length; i++) {
const m = ambients[i];
if (cur === 'steampunk') {
m.y += m.vy * dt;
m.x += Math.sin(elapsed + i) * 0.002 * dt;
if (m.y < -0.08) {
m.y = 1.06;
m.x = ((i * 79) % 100) / 100;
}
if (i % 2 === 0) {
// soft rising steam puff
ctx.globalAlpha = 0.045;
ctx.fillStyle = '#F3E8DC';
ctx.beginPath();
ctx.arc(m.x * width, m.y * height, m.steamR, 0, Math.PI * 2);
ctx.fill();
} else {
// warm floating copper ember spark
ctx.globalAlpha = m.alpha;
ctx.fillStyle = i % 3 === 0 ? '#2DD4BF' : '#C87544';
ctx.beginPath();
ctx.arc(m.x * width, m.y * height, m.r * 1.1, 0, Math.PI * 2);
ctx.fill();
}
} else {
m.x += m.vx * dt;
if (m.x > 1.04) m.x = -0.04;
ctx.globalAlpha = cur === 'neon' ? m.alpha * 1.15 : m.alpha;
ctx.fillStyle =
cur === 'neon'
? neonMotes[m.hueIdx]
: classicMotes[m.hueIdx];
ctx.beginPath();
ctx.arc(m.x * width, m.y * height, m.r, 0, Math.PI * 2);
ctx.fill();
}
}
ctx.globalAlpha = 1;

// render expanding shockwave rings on reveal
for (let i = 0; i < WAVE_POOL_SIZE; i++) {
const w = waves[i];
if (!w.active) continue;
w.life += dt;
if (w.life >= w.maxLife) {
w.active = false;
continue;
}
const prog = w.life / w.maxLife;
const eased = 1 - Math.pow(1 - prog, 3);
w.r = 24 + (w.maxR - 24) * eased;
ctx.globalAlpha = (1 - prog) * 0.72;
ctx.strokeStyle = w.color;
ctx.lineWidth = 4 * (1 - prog) + 1;
ctx.beginPath();
ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
ctx.stroke();
}
ctx.globalAlpha = 1;

// update and render pooled burst particles
for (let i = 0; i < POOL_SIZE; i++) {
const p = pool[i];
if (!p.active) continue;
p.life += dt;
if (p.life >= p.maxLife) {
p.active = false;
continue;
}
p.vy += 260 * dt;
p.x += p.vx * dt;
p.y += p.vy * dt;
const t = 1 - p.life / p.maxLife;
ctx.globalAlpha = t;
ctx.fillStyle = p.color;
ctx.beginPath();
ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * t), 0, Math.PI * 2);
ctx.fill();
}
ctx.globalAlpha = 1;

rafId = requestAnimationFrame(frame);
}

rafId = requestAnimationFrame(frame);

return () => {
cancelAnimationFrame(rafId);
ro.disconnect();
burstFnRef.current = null;
};
}, []);

return (
<canvas
ref={canvasRef}
data-testid="chrono-canvas"
className="absolute inset-0 h-full w-full pointer-events-none"
/>
);
}
