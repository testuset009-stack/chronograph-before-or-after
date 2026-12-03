// procedural html5 canvas2d backdrop and vfx engine
// uses fixed particle pool and clamped dt for 60fps
import { useEffect, useRef } from 'react';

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

interface ChronoCanvasProps {
burstSeq: number;
burstKind: 'none' | 'win' | 'jackpot' | 'loss';
frozen: boolean;
}

const POOL_SIZE = 160;
const AMBIENT_COUNT = 48;

export function ChronoCanvas({
burstSeq,
burstKind,
frozen
}: ChronoCanvasProps) {
const canvasRef = useRef<HTMLCanvasElement | null>(null);
const frozenRef = useRef(frozen);
const burstFnRef = useRef<
((kind: 'win' | 'jackpot' | 'loss') => void) | null
>(null);

useEffect(() => {
frozenRef.current = frozen;
}, [frozen]);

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
const ctx = canvas.getContext('2d');
if (!ctx) return;

let width = window.innerWidth;
let height = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 2);

function resize(): void {
if (!canvas || !ctx) return;
width = canvas.clientWidth || window.innerWidth;
height = canvas.clientHeight || window.innerHeight;
dpr = Math.min(window.devicePixelRatio || 1, 2);
canvas.width = Math.floor(width * dpr);
canvas.height = Math.floor(height * dpr);
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
vx: 0.008 + (i % 5) * 0.003,
r: 1 + (i % 3) * 0.85,
alpha: 0.14 + (i % 4) * 0.08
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
color: '#E6B85C'
})
);
let poolCursor = 0;

function spawnBurst(kind: 'win' | 'jackpot' | 'loss'): void {
const cx = width * 0.5;
const cy = height * 0.36;
const count = kind === 'jackpot' ? 95 : kind === 'win' ? 56 : 42;
const palette =
kind === 'loss'
? ['#EF4444', '#F97316', '#FCA5A5']
: ['#E6B85C', '#10B981', '#FDE68A', '#34D399'];

for (let i = 0; i < count; i++) {
const p = pool[poolCursor];
poolCursor = (poolCursor + 1) % POOL_SIZE;
const ang = (Math.PI * 2 * i) / count + (i % 7) * 0.08;
const speed =
(kind === 'jackpot' ? 240 : 170) + (i % 9) * 28;
p.active = true;
p.x = cx + Math.cos(ang) * 18;
p.y = cy + Math.sin(ang) * 18;
p.vx = Math.cos(ang) * speed;
p.vy = Math.sin(ang) * speed - (kind === 'loss' ? 20 : 90);
p.size = kind === 'jackpot' ? 4.5 : 3.2;
p.life = 0;
p.maxLife = kind === 'loss' ? 0.72 : 1.15;
p.color = palette[i % palette.length];
}
}

burstFnRef.current = spawnBurst;

let rafId = 0;
let lastTime = performance.now();
let angle = 0;

function frame(now: number): void {
const rawDt = (now - lastTime) / 1000;
lastTime = now;
// clamp delta time so tab switch never jumps physics
const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
if (!ctx) return;

const speedScale = frozenRef.current ? 0.12 : 1;
angle += dt * 0.08 * speedScale;

// deep midnight horological backdrop
const grad = ctx.createRadialGradient(
width * 0.5,
height * 0.42,
40,
width * 0.5,
height * 0.5,
Math.max(width, height) * 0.78
);
grad.addColorStop(
0,
frozenRef.current ? '#0E1C2E' : '#131626'
);
grad.addColorStop(1, '#08090E');
ctx.fillStyle = grad;
ctx.fillRect(0, 0, width, height);

// draw faint rotating chronometer astrolabe rings
const cx = width * 0.5;
const cy = height * 0.48;
const baseR = Math.min(width, height) * 0.44;
ctx.save();
ctx.translate(cx, cy);
ctx.rotate(angle);
ctx.strokeStyle = frozenRef.current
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

// fine brass compass ticks around outer ring
for (let i = 0; i < 36; i++) {
const a = (i * Math.PI * 2) / 36;
const inner = i % 3 === 0 ? baseR - 14 : baseR - 7;
ctx.beginPath();
ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
ctx.lineTo(Math.cos(a) * baseR, Math.sin(a) * baseR);
ctx.stroke();
}
ctx.restore();

// drift ambient time dust particles horizontally
ctx.fillStyle = frozenRef.current
? '#7DD3FC'
: '#E6B85C';
for (let i = 0; i < ambients.length; i++) {
const m = ambients[i];
m.x += m.vx * dt * speedScale;
if (m.x > 1.04) m.x = -0.04;
ctx.globalAlpha = m.alpha;
ctx.beginPath();
ctx.arc(m.x * width, m.y * height, m.r, 0, Math.PI * 2);
ctx.fill();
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
