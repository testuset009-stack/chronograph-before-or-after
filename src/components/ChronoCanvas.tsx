// procedural html5 canvas2d backdrop and vfx engine
// caches static radial gradients offscreen for 60fps on tv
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
frozen: boolean;
theme: ThemeId;
}

const POOL_SIZE = 160;
const WAVE_POOL_SIZE = 8;
const AMBIENT_COUNT = 44;

export function ChronoCanvas({
burstSeq,
burstKind,
frozen,
theme
}: ChronoCanvasProps) {
const canvasRef = useRef<HTMLCanvasElement | null>(null);
const frozenRef = useRef(frozen);
const themeRef = useRef<ThemeId>(theme);
const dirtyBgRef = useRef(true);
const burstFnRef = useRef<
((kind: 'win' | 'jackpot' | 'loss') => void) | null
>(null);

useEffect(() => {
frozenRef.current = frozen;
dirtyBgRef.current = true;
}, [frozen]);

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
// saves smart tv cpu from redoing 3 gradients at 60hz
const bgCanvas = document.createElement('canvas');
const bgCtx = bgCanvas.getContext('2d', { alpha: false });

let width = 1280;
let height = 720;

function rebuildBackdrop(): void {
if (!bgCtx) return;
bgCanvas.width = Math.max(1, Math.floor(width));
bgCanvas.height = Math.max(1, Math.floor(height));
const isNeon = themeRef.current === 'neon';
const isFrozen = frozenRef.current;

if (!isNeon) {
const grad = bgCtx.createRadialGradient(
width * 0.5,
height * 0.42,
40,
width * 0.5,
height * 0.5,
Math.max(width, height) * 0.78
);
grad.addColorStop(0, isFrozen ? '#0E1C2E' : '#131626');
grad.addColorStop(1, '#08090E');
bgCtx.fillStyle = grad;
bgCtx.fillRect(0, 0, width, height);
dirtyBgRef.current = false;
return;
}

const bg = bgCtx.createRadialGradient(
width * 0.5,
height * 0.42,
60,
width * 0.5,
height * 0.52,
Math.max(width, height) * 0.82
);
bg.addColorStop(0, isFrozen ? '#082038' : '#180B3B');
bg.addColorStop(0.55, isFrozen ? '#051226' : '#0A051D');
bg.addColorStop(1, '#04020B');
bgCtx.fillStyle = bg;
bgCtx.fillRect(0, 0, width, height);

// soft left cyan and right magenta stage washes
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

// static vanishing perspective floor spokes
const horizonY = height * 0.64;
const vanishX = width * 0.5;
bgCtx.strokeStyle = isFrozen
? 'rgba(34, 211, 238, 0.08)'
: 'rgba(34, 211, 238, 0.09)';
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
// cap internal canvas at 1x design pixels for smart tv speed
// 1920x1080 logical stage already renders ultra-sharp at dpr 1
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

// pre-allocate ambient motes and burst ring buffer
// zero garbage collection inside frame loop
const ambients = Array.from(
{ length: AMBIENT_COUNT },
(_, i) => ({
x: ((i * 79) % 100) / 100,
y: ((i * 43) % 100) / 100,
vx: 0.012 + (i % 5) * 0.005,
r: 1.2 + (i % 3) * 0.9,
alpha: 0.18 + (i % 4) * 0.09,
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
const isNeon = themeRef.current === 'neon';
const cx = width * 0.5;
const cy = height * 0.44;
const count =
kind === 'jackpot' ? 96 : kind === 'win' ? 60 : 44;

const palette = isNeon
? kind === 'loss'
? ['#FB7185', '#F43F5E', '#EC4899', '#FDE047']
: ['#22D3EE', '#EC4899', '#34D399', '#A855F7']
: kind === 'loss'
? ['#EF4444', '#F97316', '#FCA5A5']
: ['#E6B85C', '#10B981', '#FDE68A', '#34D399'];

if (isNeon) {
const waveColor =
kind === 'loss'
? '#FB7185'
: kind === 'jackpot'
? '#EC4899'
: '#22D3EE';
spawnWave(cx, cy, Math.max(width, height) * 0.52, waveColor, 0.82);
if (kind !== 'loss') {
spawnWave(cx, cy, Math.max(width, height) * 0.34, '#34D399', 0.62);
}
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

function frame(now: number): void {
// throttle to ~30fps when no burst is active to stay light
const rawDt = (now - lastTime) / 1000;
if (rawDt < 0.028) {
rafId = requestAnimationFrame(frame);
return;
}
lastTime = now;
// clamp delta time so tab switch never jumps physics
const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
if (!ctx) return;

if (dirtyBgRef.current) {
rebuildBackdrop();
}

const speedScale = frozenRef.current ? 0.12 : 1;
elapsed += dt * speedScale;
angle += dt * 0.09 * speedScale;

// blit cached radial backdrop in one fast draw
ctx.drawImage(bgCanvas, 0, 0);

const isNeon = themeRef.current === 'neon';
const isFrozen = frozenRef.current;
const cx = width * 0.5;
const cy = height * 0.46;
const baseR = Math.min(width, height) * 0.42;

if (isNeon) {
// scrolling horizontal synth floor lines
const horizonY = height * 0.64;
const gridRows = 7;
const scroll = (elapsed * 0.45) % 1;
ctx.strokeStyle = isFrozen
? 'rgba(56, 189, 248, 0.16)'
: 'rgba(168, 85, 247, 0.18)';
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

// outer cyan rotating chronometer ring
ctx.save();
ctx.translate(cx, cy);
ctx.rotate(angle * 1.15);
ctx.strokeStyle = isFrozen
? 'rgba(125, 211, 252, 0.2)'
: 'rgba(34, 211, 238, 0.2)';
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

// inner magenta reverse-spinning ring
ctx.save();
ctx.translate(cx, cy);
ctx.rotate(-angle * 1.65);
ctx.strokeStyle = isFrozen
? 'rgba(56, 189, 248, 0.18)'
: 'rgba(236, 72, 153, 0.2)';
ctx.lineWidth = 1.5;
ctx.setLineDash([12, 16]);
ctx.beginPath();
ctx.arc(0, 0, baseR * 0.76, 0, Math.PI * 2);
ctx.stroke();
ctx.setLineDash([]);
ctx.restore();

// dual plasma sine energy wave along timeline track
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
} else {
// classic subtle rotating astrolabe rings
ctx.save();
ctx.translate(cx, height * 0.48);
ctx.rotate(angle);
ctx.strokeStyle = isFrozen
? 'rgba(56, 189, 248, 0.09)'
: 'rgba(230, 184, 92, 0.08)';
ctx.lineWidth = 1.25;
ctx.beginPath();
ctx.arc(0, 0, baseR, 0, Math.PI * 2);
ctx.stroke();

ctx.setLineDash([4, 14]);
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

// drift ambient time dust particles horizontally
for (let i = 0; i < ambients.length; i++) {
const m = ambients[i];
m.x += m.vx * dt * speedScale;
if (m.x > 1.04) m.x = -0.04;
ctx.globalAlpha = isNeon ? m.alpha * 1.15 : m.alpha;
ctx.fillStyle = isFrozen
? '#7DD3FC'
: isNeon
? neonMotes[m.hueIdx]
: '#E6B85C';
ctx.beginPath();
ctx.arc(m.x * width, m.y * height, m.r, 0, Math.PI * 2);
ctx.fill();
}
ctx.globalAlpha = 1;

// render expanding neon shockwave rings on reveal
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
