// scripted 75s hd demo for chronograph
// draws tv stage, themes and records hd
(function () {
var W = 1920;
var H = 1080;
var DURATION = 75.0;

var canvas =
document.getElementById(
'game-canvas'
);
var ctx = canvas.getContext('2d');
var pauseBtn =
document.getElementById(
'demo-pause-btn'
);
var restartBtn =
document.getElementById(
'demo-restart-btn'
);
var soundBtn =
document.getElementById(
'demo-sound-btn'
);
var recordBtn =
document.getElementById(
'demo-record-btn'
);
var fsBtn =
document.getElementById(
'demo-fs-btn'
);
var stepBtns =
document.querySelectorAll(
'.demo-step-btn'
);

var LADDER = [100, 250, 500, 1000, 2000];

// authentic team palette, zero yellow
// purple, sky blue and emerald accents
var TEAMS_META = [
{
id: 't1',
name: 'Team Alpha',
color: '#a855f7'
},
{
id: 't2',
name: 'Team Omega',
color: '#38bdf8'
},
{
id: 't3',
name: 'Team Sigma',
color: '#34d399'
}
];

// real events from chronograph packs.ts
// keeps english tv screen 100% authentic
var EV = {
nokia: {
year: 2000,
short: 'Nokia 3310',
title:
'Launch of the Legendary Nokia 3310',
fact:
'Over 126 million units were sold ' +
'worldwide, making Snake II a hit.'
},
iphone: {
year: 2007,
short: 'First iPhone',
title:
'Steve Jobs Unveils the First iPhone',
fact:
'Launched without an App Store, ' +
'copy-and-paste, or video recording.'
},
matrix: {
year: 1999,
short: 'The Matrix',
title: 'Release of "The Matrix"',
fact:
'The falling green digital rain was ' +
'scanned from Japanese sushi recipes.'
},
youtube: {
year: 2005,
short: 'First YouTube',
title: 'First Video Uploaded to YouTube',
fact:
'The 18-second clip "Me at the zoo" ' +
'was filmed next to elephants.'
},
titanic: {
year: 1997,
short: 'Titanic Film',
title:
'James Cameron\'s "Titanic" Hits Cinemas',
fact:
'First movie in history to cross ' +
'1 billion dollars worldwide.'
},
wiki: {
year: 2001,
short: 'Wikipedia',
title: 'Launch of Wikipedia',
fact:
'The very first words typed onto ' +
'the site were "Hello, World!".'
},
insta: {
year: 2010,
short: 'Instagram App',
title: 'Launch of Instagram App',
fact:
'The first photo posted was a dog ' +
'sitting next to a taco stand.'
},
got: {
year: 2011,
short: 'Game of Thrones',
title: 'Premiere of "Game of Thrones"',
fact:
'Across eight seasons, the drama ' +
'won a record 59 Emmy Awards.'
},
gutenberg: {
year: 1440,
short: 'Printing Press',
title:
'Gutenberg Invents the Printing Press',
fact:
'Movable metal type cut book costs ' +
'and sparked literacy across Europe.'
},
columbus: {
year: 1492,
short: 'Columbus 1492',
title: 'Columbus Reaches the Americas',
fact:
'Until the end of his life he ' +
'believed he had reached Asia.'
},
monalisa: {
year: 1503,
short: 'Mona Lisa',
title:
'Leonardo da Vinci Begins "Mona Lisa"',
fact:
'Leonardo carried the painting to ' +
'France and refined it for years.'
},
galileo: {
year: 1610,
short: 'Galileo Moons',
title:
'Galileo Observes Jupiter\'s Moons',
fact:
'Spotting four moons proved not ' +
'everything revolves around Earth.'
}
};

// timeline cues for audio and particles
// triggers once per timeline timestamp
var CUES = [
{ id: 'start', at: 0.2, kind: 'start' },
{ id: 'c1_ask', at: 8.5, kind: 'ask' },
{ id: 'c1_sel', at: 11.6, kind: 'slot' },
{ id: 'c1_rev', at: 13.0, kind: 'odo' },
{ id: 'c1_win', at: 15.6, kind: 'win' },
{ id: 'c2_ask', at: 21.5, kind: 'ask' },
{ id: 'c2_sel', at: 23.2, kind: 'slot' },
{ id: 'c2_rev', at: 24.1, kind: 'odo' },
{ id: 'c2_win', at: 25.9, kind: 'win' },
{ id: 'c3_ask', at: 26.8, kind: 'ask' },
{ id: 'c3_sel', at: 29.0, kind: 'slot' },
{ id: 'c3_rev', at: 30.2, kind: 'odo' },
{ id: 'c3_win', at: 32.3, kind: 'win' },
{ id: 'c3_bank', at: 34.8, kind: 'bank' },
{ id: 'c4_ask', at: 37.0, kind: 'ask' },
{ id: 'c4_sel', at: 40.2, kind: 'slot' },
{ id: 'c4_rev', at: 41.8, kind: 'odo' },
{ id: 'c4_loss', at: 44.5, kind: 'loss' },
{ id: 'th_neon', at: 51.0, kind: 'theme' },
{ id: 'th_cls', at: 55.5, kind: 'theme' },
{ id: 'th_stm', at: 60.0, kind: 'theme' },
{ id: 'fin', at: 64.5, kind: 'finish' }
];

var elapsed = 0;
var paused = false;
var soundOn = true;
var lastFrameMs = 0;
var firedCues = {};
var shakeAmt = 0;

var audioCtx = null;
var audioDest = null;
var speakerGain = null;

var recorder = null;
var recChunks = [];
var isRecording = false;
var recExt = 'webm';

// ambient motes and burst particle pool
// mimics real ChronoCanvas atmosphere
var motes = [];
var waves = [];
var bursts = [];

for (var mi = 0; mi < 46; mi++) {
motes.push({
x: ((mi * 37) % 100) / 100,
y: ((mi * 53) % 100) / 100,
r: 1.5 + (mi % 4) * 0.9,
vx: 0.008 + (mi % 5) * 0.003,
vy: -(0.015 + (mi % 4) * 0.006),
a: 0.22 + (mi % 5) * 0.09,
sr: 18 + (mi % 4) * 10
});
}

// spawn radial shockwave and sparks
// celebrates correct year or marks miss
function spawnBurst(cx, cy, color, count) {
waves.push({
x: cx,
y: cy,
r: 20,
maxR: 340,
life: 0,
maxLife: 0.85,
color: color
});
for (var i = 0; i < count; i++) {
var ang = (Math.PI * 2 * i) / count;
var spd = 120 + ((i * 73) % 240);
bursts.push({
x: cx,
y: cy,
vx: Math.cos(ang) * spd,
vy: Math.sin(ang) * spd - 60,
life: 0,
maxLife: 0.9 + (i % 5) * 0.12,
size: 4 + (i % 4) * 1.8,
color: color
});
}
}

// create audio graph once on demand
// splits sound to speakers and rec
function setupAudio() {
if (audioCtx) {
if (audioCtx.state === 'suspended') {
audioCtx.resume();
}
return;
}
var AC =
window.AudioContext ||
window.webkitAudioContext;
if (!AC) {
return;
}
audioCtx = new AC();
audioDest =
audioCtx.createMediaStreamDestination();
speakerGain = audioCtx.createGain();
speakerGain.gain.value =
soundOn ? 0.52 : 0;
speakerGain.connect(
audioCtx.destination
);
}

// play single synth tone note cleanly
// feeds both audio out and recorder
function playTone(
freq,
dur,
type,
vol,
delay
) {
setupAudio();
if (!audioCtx) {
return;
}
var t0 =
audioCtx.currentTime + (delay || 0);
var osc = audioCtx.createOscillator();
var env = audioCtx.createGain();
osc.type = type || 'triangle';
osc.frequency.setValueAtTime(
freq,
t0
);
env.gain.setValueAtTime(0.001, t0);
env.gain.exponentialRampToValueAtTime(
vol || 0.2,
t0 + 0.015
);
env.gain.exponentialRampToValueAtTime(
0.0008,
t0 + dur
);
osc.connect(env);
env.connect(speakerGain);
if (audioDest) {
env.connect(audioDest);
}
osc.start(t0);
osc.stop(t0 + dur + 0.03);
}

// play distinct broadcast sound per cue
// matches chrono show odometer and bank
function playCueSound(kind) {
if (kind === 'start') {
playTone(392, 0.16, 'triangle', 0.16, 0);
playTone(523, 0.22, 'triangle', 0.18, 0.11);
} else if (kind === 'ask') {
playTone(494, 0.12, 'sine', 0.15, 0);
playTone(659, 0.16, 'sine', 0.16, 0.08);
} else if (kind === 'slot') {
playTone(740, 0.09, 'sine', 0.16, 0);
} else if (kind === 'odo') {
for (var k = 0; k < 10; k++) {
playTone(
260 + k * 28,
0.05,
'square',
0.08,
k * 0.11
);
}
} else if (kind === 'win') {
playTone(523, 0.14, 'triangle', 0.2, 0);
playTone(659, 0.14, 'triangle', 0.2, 0.08);
playTone(784, 0.26, 'triangle', 0.22, 0.16);
} else if (kind === 'bank') {
playTone(587, 0.13, 'triangle', 0.2, 0);
playTone(880, 0.28, 'triangle', 0.22, 0.1);
} else if (kind === 'loss') {
playTone(220, 0.22, 'sawtooth', 0.16, 0);
playTone(165, 0.34, 'sawtooth', 0.18, 0.16);
} else if (kind === 'theme') {
playTone(440, 0.12, 'sine', 0.14, 0);
playTone(660, 0.18, 'sine', 0.15, 0.08);
} else if (kind === 'finish') {
playTone(523, 0.2, 'triangle', 0.22, 0);
playTone(659, 0.2, 'triangle', 0.22, 0.14);
playTone(784, 0.2, 'triangle', 0.22, 0.28);
playTone(1046, 0.55, 'triangle', 0.24, 0.42);
}
}

// pick active visual theme at time t
// shows neon, classic and steampunk
function getThemeAt(t) {
if (t >= 55.5 && t < 60.0) {
return 'classic';
}
if (t >= 60.0 && t < 64.5) {
return 'steampunk';
}
return 'neon';
}

// get palette colors for active theme
// zero yellow, crisp high contrast
function getThemePalette(theme) {
if (theme === 'classic') {
return {
bg0: '#0b1426',
bg1: '#050914',
cardBg: 'rgba(15, 23, 42, 0.94)',
cardBorder: '#38bdf8',
accent: '#38bdf8',
accent2: '#a855f7',
text: '#f8fafc',
muted: '#94a3b8',
rail: '#38bdf8',
slotBg: 'rgba(56, 189, 248, 0.16)',
odoBg: '#081020'
};
}
if (theme === 'steampunk') {
return {
bg0: '#24140c',
bg1: '#0e0704',
cardBg: 'rgba(28, 16, 10, 0.95)',
cardBorder: '#c87544',
accent: '#e0915e',
accent2: '#2dd4bf',
text: '#f5ebe0',
muted: '#c4a48b',
rail: '#c87544',
slotBg: 'rgba(200, 117, 68, 0.20)',
odoBg: '#120a06'
};
}
return {
bg0: '#160b2e',
bg1: '#05040d',
cardBg: 'rgba(12, 8, 32, 0.94)',
cardBorder: '#22d3ee',
accent: '#22d3ee',
accent2: '#ec4899',
text: '#f8fafc',
muted: '#a5b4fc',
rail: '#a855f7',
slotBg: 'rgba(34, 211, 238, 0.16)',
odoBg: '#070418'
};
}

// draw rounded rect path on canvas
// keeps card corners sharp and uniform
function roundRect(x, y, w, h, r) {
ctx.beginPath();
ctx.moveTo(x + r, y);
ctx.lineTo(x + w - r, y);
ctx.quadraticCurveTo(x + w, y, x + w, y + r);
ctx.lineTo(x + w, y + h - r);
ctx.quadraticCurveTo(
x + w,
y + h,
x + w - r,
y + h
);
ctx.lineTo(x + r, y + h);
ctx.quadraticCurveTo(x, y + h, x, y + h - r);
ctx.lineTo(x, y + r);
ctx.quadraticCurveTo(x, y, x + r, y);
ctx.closePath();
}

// wrap text into lines for given width
// prevents long english titles clipping
function wrapLines(text, maxW) {
var words = String(text || '').split(' ');
var lines = [];
var line = '';
for (var i = 0; i < words.length; i++) {
var test = line
? line + ' ' + words[i]
: words[i];
if (
ctx.measureText(test).width > maxW &&
line
) {
lines.push(line);
line = words[i];
} else {
line = test;
}
}
if (line) {
lines.push(line);
}
return lines;
}

// draw steampunk interlocking gear wheel
// replicates real ChronoCanvas gear art
function drawGear(
cx,
cy,
r,
teeth,
rot,
strokeCol,
fillCol
) {
ctx.save();
ctx.translate(cx, cy);
ctx.rotate(rot);
ctx.beginPath();
var step = (Math.PI * 2) / teeth;
for (var i = 0; i < teeth; i++) {
var a0 = i * step;
var a1 = a0 + step * 0.28;
var a2 = a0 + step * 0.5;
var a3 = a0 + step * 0.78;
var ro = r + 14;
if (i === 0) {
ctx.moveTo(
Math.cos(a0) * r,
Math.sin(a0) * r
);
} else {
ctx.lineTo(
Math.cos(a0) * r,
Math.sin(a0) * r
);
}
ctx.lineTo(
Math.cos(a1) * ro,
Math.sin(a1) * ro
);
ctx.lineTo(
Math.cos(a2) * ro,
Math.sin(a2) * ro
);
ctx.lineTo(
Math.cos(a3) * r,
Math.sin(a3) * r
);
}
ctx.closePath();
ctx.fillStyle = fillCol;
ctx.fill();
ctx.strokeStyle = strokeCol;
ctx.lineWidth = 2.4;
ctx.stroke();

ctx.beginPath();
ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
ctx.stroke();
ctx.beginPath();
ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
ctx.stroke();
for (var sp = 0; sp < 6; sp++) {
var sa = (sp * Math.PI) / 3;
ctx.beginPath();
ctx.moveTo(
Math.cos(sa) * r * 0.24,
Math.sin(sa) * r * 0.24
);
ctx.lineTo(
Math.cos(sa) * r * 0.62,
Math.sin(sa) * r * 0.62
);
ctx.stroke();
}
ctx.restore();
}

// draw animated theme studio backdrop
// matches neon, classic and steampunk
function drawBackdrop(theme, pal, t, dt) {
var grad = ctx.createRadialGradient(
W * 0.5,
H * 0.42,
80,
W * 0.5,
H * 0.5,
W * 0.68
);
grad.addColorStop(0, pal.bg0);
grad.addColorStop(1, pal.bg1);
ctx.fillStyle = grad;
ctx.fillRect(0, 0, W, H);

var cx = W * 0.5;
var cy = H * 0.44;
var baseR = 420;
var ang = t * 0.14;

if (theme === 'neon') {
var horizonY = H * 0.62;
var scroll = (t * 0.45) % 1;
ctx.strokeStyle =
'rgba(168, 85, 247, 0.18)';
ctx.lineWidth = 1.2;
for (var r = 0; r < 7; r++) {
var norm = (r + scroll) / 7;
var ey =
horizonY +
Math.pow(norm, 1.8) * (H - horizonY);
ctx.globalAlpha = 0.08 + norm * 0.25;
ctx.beginPath();
ctx.moveTo(0, ey);
ctx.lineTo(W, ey);
ctx.stroke();
}
ctx.globalAlpha = 1;

ctx.save();
ctx.translate(cx, cy);
ctx.rotate(ang);
ctx.strokeStyle =
'rgba(34, 211, 238, 0.22)';
ctx.lineWidth = 2;
ctx.beginPath();
ctx.arc(0, 0, baseR, 0, Math.PI * 2);
ctx.stroke();
for (var i = 0; i < 36; i++) {
var a = (i * Math.PI * 2) / 36;
var inn = i % 3 === 0
? baseR - 20
: baseR - 9;
ctx.beginPath();
ctx.moveTo(
Math.cos(a) * inn,
Math.sin(a) * inn
);
ctx.lineTo(
Math.cos(a) * baseR,
Math.sin(a) * baseR
);
ctx.stroke();
}
ctx.restore();

ctx.save();
ctx.translate(cx, cy);
ctx.rotate(-ang * 1.45);
ctx.strokeStyle =
'rgba(236, 72, 153, 0.22)';
ctx.lineWidth = 1.8;
ctx.setLineDash([12, 16]);
ctx.beginPath();
ctx.arc(0, 0, baseR * 0.76, 0, Math.PI * 2);
ctx.stroke();
ctx.setLineDash([]);
ctx.restore();

// dual neon sine energy bands on axis
var axisY = 720;
for (var b = 0; b < 2; b++) {
ctx.beginPath();
var amp = b === 0 ? 12 : 7;
var freq = b === 0 ? 0.0042 : 0.0068;
var ph = t * (b === 0 ? 2.4 : -3.1);
ctx.strokeStyle =
b === 0
? 'rgba(34, 211, 238, 0.24)'
: 'rgba(236, 72, 153, 0.20)';
ctx.lineWidth = b === 0 ? 2.4 : 1.6;
for (var x = 0; x <= W; x += 36) {
var y =
axisY +
Math.sin(x * freq + ph) * amp;
if (x === 0) ctx.moveTo(x, y);
else ctx.lineTo(x, y);
}
ctx.stroke();
}
} else if (theme === 'steampunk') {
drawGear(
150,
860,
170,
18,
ang * 1.1,
'rgba(200, 117, 68, 0.34)',
'rgba(44, 24, 14, 0.50)'
);
drawGear(
355,
945,
102,
12,
-ang * 1.65,
'rgba(45, 212, 191, 0.25)',
'rgba(26, 16, 12, 0.44)'
);
drawGear(
1770,
240,
162,
16,
-ang * 0.95,
'rgba(200, 117, 68, 0.32)',
'rgba(44, 24, 14, 0.48)'
);
drawGear(
1590,
140,
92,
12,
ang * 1.5,
'rgba(154, 91, 54, 0.28)',
'rgba(30, 16, 10, 0.42)'
);

ctx.save();
ctx.translate(cx, cy);
ctx.rotate(ang * 0.6);
ctx.strokeStyle =
'rgba(200, 117, 68, 0.20)';
ctx.lineWidth = 2.2;
ctx.beginPath();
ctx.arc(0, 0, baseR, 0, Math.PI * 2);
ctx.stroke();
ctx.setLineDash([8, 12]);
ctx.strokeStyle =
'rgba(45, 212, 191, 0.16)';
ctx.beginPath();
ctx.arc(0, 0, baseR * 0.82, 0, Math.PI * 2);
ctx.stroke();
ctx.setLineDash([]);
ctx.restore();
} else {
ctx.save();
ctx.translate(cx, cy);
ctx.rotate(ang);
ctx.strokeStyle =
'rgba(56, 189, 248, 0.18)';
ctx.lineWidth = 1.6;
ctx.beginPath();
ctx.arc(0, 0, baseR, 0, Math.PI * 2);
ctx.stroke();
ctx.setLineDash([5, 14]);
ctx.strokeStyle =
'rgba(168, 85, 247, 0.18)';
ctx.beginPath();
ctx.arc(0, 0, baseR * 0.78, 0, Math.PI * 2);
ctx.stroke();
ctx.setLineDash([]);
for (var j = 0; j < 36; j++) {
var aj = (j * Math.PI * 2) / 36;
var ij = j % 3 === 0
? baseR - 16
: baseR - 8;
ctx.beginPath();
ctx.moveTo(
Math.cos(aj) * ij,
Math.sin(aj) * ij
);
ctx.lineTo(
Math.cos(aj) * baseR,
Math.sin(aj) * baseR
);
ctx.stroke();
}
ctx.restore();
}

// drift ambient motes or warm steam
for (var m = 0; m < motes.length; m++) {
var mt = motes[m];
if (theme === 'steampunk') {
mt.y += mt.vy * dt;
if (mt.y < -0.05) mt.y = 1.05;
if (m % 2 === 0) {
ctx.globalAlpha = 0.05;
ctx.fillStyle = '#f3e8dc';
ctx.beginPath();
ctx.arc(
mt.x * W,
mt.y * H,
mt.sr,
0,
Math.PI * 2
);
ctx.fill();
} else {
ctx.globalAlpha = mt.a;
ctx.fillStyle =
m % 3 === 0 ? '#2dd4bf' : '#c87544';
ctx.beginPath();
ctx.arc(
mt.x * W,
mt.y * H,
mt.r * 1.2,
0,
Math.PI * 2
);
ctx.fill();
}
} else {
mt.x += mt.vx * dt;
if (mt.x > 1.04) mt.x = -0.04;
ctx.globalAlpha = mt.a;
ctx.fillStyle =
m % 2 === 0 ? pal.accent : pal.accent2;
ctx.beginPath();
ctx.arc(
mt.x * W,
mt.y * H,
mt.r,
0,
Math.PI * 2
);
ctx.fill();
}
}
ctx.globalAlpha = 1;
}

// draw expanding shockwaves and sparks
// updates particle lifetimes smoothly
function drawEffects(dt) {
var i;
for (i = waves.length - 1; i >= 0; i--) {
var wv = waves[i];
wv.life += dt;
if (wv.life >= wv.maxLife) {
waves.splice(i, 1);
continue;
}
var p = wv.life / wv.maxLife;
var eased = 1 - Math.pow(1 - p, 3);
wv.r = 24 + (wv.maxR - 24) * eased;
ctx.globalAlpha = (1 - p) * 0.72;
ctx.strokeStyle = wv.color;
ctx.lineWidth = 5 * (1 - p) + 1;
ctx.beginPath();
ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
ctx.stroke();
}

for (i = bursts.length - 1; i >= 0; i--) {
var b = bursts[i];
b.life += dt;
if (b.life >= b.maxLife) {
bursts.splice(i, 1);
continue;
}
b.vy += 280 * dt;
b.x += b.vx * dt;
b.y += b.vy * dt;
var rem = 1 - b.life / b.maxLife;
ctx.globalAlpha = rem;
ctx.fillStyle = b.color;
ctx.beginPath();
ctx.arc(
b.x,
b.y,
b.size * (0.4 + 0.6 * rem),
0,
Math.PI * 2
);
ctx.fill();
}
ctx.globalAlpha = 1;
}

// build full tv show state at second t
// computes scores, timeline and odometer
function getShowState(t) {
var sAlpha = 0;
var sOmega = 0;
var sSigma = 0;
if (t >= 34.8 && t < 51.0) {
sAlpha = 500;
} else if (t >= 51.0 && t < 64.5) {
sAlpha = 750;
sOmega = 350;
sSigma = 250;
} else if (t >= 64.5) {
sAlpha = 1000;
sOmega = 600;
sSigma = 350;
}

var base = {
mode: 'PLAYING',
theme: getThemeAt(t),
roundLabel: 'ROUND 1 / 5',
packLabel: 'POP & NOSTALGIA (EN)',
activeTeamIdx: 0,
scores: [sAlpha, sOmega, sSigma],
timer: 25,
streak: 0,
roundBank: 0,
burnedBank: 0,
phase: 'PLACING',
timeline: [],
card: null,
selectedSlot: -1,
trueSlot: -1,
revealProg: 0,
isCorrect: true
};

if (t < 8.5) {
base.mode = 'LOBBY';
return base;
}

// chapter 2: first placement + odometer
if (t < 21.5) {
base.activeTeamIdx = 0;
base.card = EV.iphone;
base.trueSlot = 1;
if (t < 13.0) {
base.phase = 'PLACING';
base.timer = Math.max(
16,
Math.ceil(25 - (t - 8.5) * 1.6)
);
base.timeline = [
{ ev: EV.nokia, isAnchor: true }
];
base.selectedSlot = t >= 11.6 ? 1 : -1;
} else if (t < 15.6) {
base.phase = 'REVEALING';
base.timer = 18;
base.timeline = [
{ ev: EV.nokia, isAnchor: true }
];
base.selectedSlot = 1;
base.revealProg = (t - 13.0) / 2.6;
} else {
base.phase = 'RESULT_WIN';
base.timer = 18;
base.streak = 1;
base.roundBank = 100;
base.timeline = [
{ ev: EV.nokia, isAnchor: true },
{ ev: EV.iphone, just: true, ok: true }
];
}
return base;
}

// chapter 3: risk ladder up to 500 + bank
if (t < 37.0) {
base.activeTeamIdx = 0;
if (t < 26.8) {
base.card = EV.matrix;
base.trueSlot = 0;
if (t < 24.1) {
base.phase = 'PLACING';
base.timer = Math.max(
18,
Math.ceil(25 - (t - 21.5) * 2.0)
);
base.streak = 1;
base.roundBank = 100;
base.timeline = [
{ ev: EV.nokia, isAnchor: true },
{ ev: EV.iphone, ok: true }
];
base.selectedSlot = t >= 23.2 ? 0 : -1;
} else if (t < 25.9) {
base.phase = 'REVEALING';
base.timer = 20;
base.streak = 1;
base.roundBank = 100;
base.timeline = [
{ ev: EV.nokia, isAnchor: true },
{ ev: EV.iphone, ok: true }
];
base.selectedSlot = 0;
base.revealProg = (t - 24.1) / 1.8;
} else {
base.phase = 'RESULT_WIN';
base.timer = 20;
base.streak = 2;
base.roundBank = 250;
base.timeline = [
{ ev: EV.matrix, just: true, ok: true },
{ ev: EV.nokia, isAnchor: true },
{ ev: EV.iphone, ok: true }
];
}
return base;
}

base.card = EV.youtube;
base.trueSlot = 2;
if (t < 30.2) {
base.phase = 'PLACING';
base.timer = Math.max(
17,
Math.ceil(25 - (t - 26.8) * 1.8)
);
base.streak = 2;
base.roundBank = 250;
base.timeline = [
{ ev: EV.matrix, ok: true },
{ ev: EV.nokia, isAnchor: true },
{ ev: EV.iphone, ok: true }
];
base.selectedSlot = t >= 29.0 ? 2 : -1;
} else if (t < 32.3) {
base.phase = 'REVEALING';
base.timer = 19;
base.streak = 2;
base.roundBank = 250;
base.timeline = [
{ ev: EV.matrix, ok: true },
{ ev: EV.nokia, isAnchor: true },
{ ev: EV.iphone, ok: true }
];
base.selectedSlot = 2;
base.revealProg = (t - 30.2) / 2.1;
} else {
base.phase =
t >= 34.8 ? 'BANKED' : 'RESULT_WIN';
base.timer = 19;
base.streak = t >= 34.8 ? 0 : 3;
base.roundBank = t >= 34.8 ? 0 : 500;
base.timeline = [
{ ev: EV.matrix, ok: true },
{ ev: EV.nokia, isAnchor: true },
{ ev: EV.youtube, just: true, ok: true },
{ ev: EV.iphone, ok: true }
];
}
return base;
}

// chapter 4: team omega miss + bank burn
if (t < 51.0) {
base.activeTeamIdx = 1;
base.roundLabel = 'ROUND 2 / 5';
base.card = EV.got;
base.trueSlot = 3;
base.isCorrect = false;
if (t < 41.8) {
base.phase = 'PLACING';
base.timer = Math.max(
12,
Math.ceil(25 - (t - 37.0) * 2.2)
);
base.streak = 2;
base.roundBank = 250;
base.timeline = [
{ ev: EV.titanic, ok: true },
{ ev: EV.wiki, isAnchor: true },
{ ev: EV.insta, ok: true }
];
base.selectedSlot = t >= 40.2 ? 2 : -1;
} else if (t < 44.5) {
base.phase = 'REVEALING';
base.timer = 14;
base.streak = 2;
base.roundBank = 250;
base.timeline = [
{ ev: EV.titanic, ok: true },
{ ev: EV.wiki, isAnchor: true },
{ ev: EV.insta, ok: true }
];
base.selectedSlot = 2;
base.revealProg = (t - 41.8) / 2.7;
} else {
base.phase = 'RESULT_LOSS';
base.timer = 14;
base.streak = 0;
base.roundBank = 0;
base.burnedBank = 250;
base.timeline = [
{ ev: EV.titanic, ok: true },
{ ev: EV.wiki, isAnchor: true },
{ ev: EV.insta, ok: true },
{ ev: EV.got, just: true, ok: false }
];
}
return base;
}

// chapter 5: dedicated 3-theme showcase
if (t < 64.5) {
base.activeTeamIdx = 2;
base.roundLabel = 'ROUND 4 / 5';
base.packLabel = 'HISTORY & SCIENCE (EN)';
base.card = EV.galileo;
base.phase = 'PLACING';
base.timer = 21;
base.streak = 2;
base.roundBank = 250;
base.selectedSlot = 3;
base.timeline = [
{ ev: EV.gutenberg, ok: true },
{ ev: EV.columbus, isAnchor: true },
{ ev: EV.monalisa, ok: true }
];
return base;
}

// chapter 6: grand finale winners podium
base.mode = 'FINISHED';
base.roundLabel = 'FINAL RESULTS';
return base;
}

// draw top studio scoreboard and timer
// stays pinned in band 1 (y 22..106)
function drawTopBar(st, pal) {
ctx.save();
// left brand plaque
roundRect(48, 22, 412, 76, 16);
ctx.fillStyle = pal.cardBg;
ctx.fill();
ctx.strokeStyle = pal.cardBorder;
ctx.lineWidth = 2.5;
ctx.stroke();

ctx.textAlign = 'left';
ctx.fillStyle = pal.accent;
ctx.font = 'bold 15px sans-serif';
ctx.fillText(
'PURPLE FOX · ROWAN EVENTS',
70,
48
);
ctx.fillStyle = pal.text;
ctx.font = 'bold 26px Georgia, serif';
ctx.fillText('CHRONOGRAPH', 70, 82);

// center team score cards
var tx = 492;
var tw = 310;
var gap = 22;
for (var i = 0; i < TEAMS_META.length; i++) {
var tm = TEAMS_META[i];
var isAct =
st.mode === 'PLAYING' &&
st.activeTeamIdx === i;
var cx = tx + i * (tw + gap);
roundRect(cx, 22, tw, 76, 16);
ctx.fillStyle = pal.cardBg;
ctx.fill();
ctx.strokeStyle = isAct
? tm.color
: 'rgba(148, 163, 184, 0.32)';
ctx.lineWidth = isAct ? 4 : 2;
ctx.stroke();

ctx.fillStyle = tm.color;
ctx.beginPath();
ctx.arc(cx + 28, 60, 10, 0, Math.PI * 2);
ctx.fill();

ctx.textAlign = 'left';
ctx.fillStyle = pal.text;
ctx.font = 'bold 22px sans-serif';
ctx.fillText(tm.name, cx + 48, 68);

ctx.textAlign = 'right';
ctx.fillStyle = tm.color;
ctx.font = 'bold 30px monospace';
ctx.fillText(
String(st.scores[i]),
cx + tw - 22,
70
);
}

// right round & live timer pill
roundRect(1498, 22, 374, 76, 16);
ctx.fillStyle = pal.cardBg;
ctx.fill();
ctx.strokeStyle = pal.cardBorder;
ctx.lineWidth = 2.5;
ctx.stroke();

ctx.textAlign = 'left';
ctx.fillStyle = pal.muted;
ctx.font = 'bold 16px sans-serif';
ctx.fillText(st.roundLabel, 1522, 50);
ctx.fillStyle = pal.text;
ctx.font = 'bold 18px sans-serif';
ctx.fillText(
st.packLabel,
1522,
78,
238
);

// timer box inside right plaque
var tCol =
st.timer <= 5 ? '#fb7185' : pal.accent;
roundRect(1774, 34, 82, 52, 12);
ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
ctx.fill();
ctx.strokeStyle = tCol;
ctx.lineWidth = 2.5;
ctx.stroke();
ctx.textAlign = 'center';
ctx.fillStyle = tCol;
ctx.font = 'bold 26px monospace';
ctx.fillText(
st.timer + 's',
1774 + 41,
69
);
ctx.restore();
}

// draw left push-your-luck bank ladder
// shows active streak and round bank
function drawRiskLadder(st, pal) {
var x = 48;
var y = 130;
var w = 272;
var h = 374;

ctx.save();
roundRect(x, y, w, h, 20);
ctx.fillStyle = pal.cardBg;
ctx.fill();
ctx.strokeStyle = pal.cardBorder;
ctx.lineWidth = 2.5;
ctx.stroke();

ctx.textAlign = 'center';
ctx.fillStyle = pal.muted;
ctx.font = 'bold 16px sans-serif';
ctx.fillText(
'RISK LADDER (MAX 5)',
x + w / 2,
y + 34
);

// draw 5 steps top (2000) to bottom (100)
for (var idx = 0; idx < 5; idx++) {
var stepNum = 5 - idx;
var pts = LADDER[stepNum - 1];
var ry = y + 50 + idx * 46;
var isCur = st.streak === stepNum;
var isDone = st.streak > stepNum;
roundRect(x + 18, ry, w - 36, 38, 10);
if (isCur) {
ctx.fillStyle = '#7c3aed';
} else if (isDone) {
ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
} else {
ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
}
ctx.fill();
ctx.strokeStyle = isCur
? '#e9d5ff'
: isDone
? '#34d399'
: 'rgba(148, 163, 184, 0.25)';
ctx.lineWidth = isCur ? 2.5 : 1.5;
ctx.stroke();

ctx.textAlign = 'left';
ctx.fillStyle = isCur ? '#ffffff' : pal.muted;
ctx.font = 'bold 17px monospace';
ctx.fillText(
'#' + stepNum,
x + 32,
ry + 25
);

ctx.textAlign = 'right';
ctx.fillStyle = isCur
? '#ffffff'
: stepNum === 5
? pal.accent2
: pal.text;
ctx.font = 'bold 20px monospace';
ctx.fillText(
pts + (stepNum === 5 ? ' ★' : ' PTS'),
x + w - 30,
ry + 26
);
}

// bottom round bank vault box
var by = y + 292;
var burned = st.phase === 'RESULT_LOSS';
var banked = st.phase === 'BANKED';
roundRect(x + 18, by, w - 36, 66, 12);
ctx.fillStyle = burned
? 'rgba(190, 18, 60, 0.35)'
: banked
? 'rgba(5, 150, 105, 0.35)'
: 'rgba(34, 211, 238, 0.14)';
ctx.fill();
ctx.strokeStyle = burned
? '#fb7185'
: banked
? '#34d399'
: pal.accent;
ctx.lineWidth = 2.5;
ctx.stroke();

ctx.textAlign = 'center';
ctx.fillStyle = burned
? '#fda4af'
: banked
? '#6ee7b7'
: pal.muted;
ctx.font = 'bold 14px sans-serif';
ctx.fillText(
burned
? 'BANK BURNED!'
: banked
? 'BANKED TO SCORE!'
: 'ROUND BANK AT RISK',
x + w / 2,
by + 22
);

ctx.fillStyle = burned
? '#fb7185'
: '#ffffff';
ctx.font = 'bold 30px monospace';
ctx.fillText(
burned
? '-250 -> 0'
: banked
? '+500 SAFE!'
: st.roundBank + ' PTS',
x + w / 2,
by + 54
);
ctx.restore();
}

// compute animated 4-digit odometer text
// spins cleanly then locks onto true year
function getOdometerDigits(st, t) {
if (!st.card) {
return ['?', '?', '?', '?'];
}
var yr = String(st.card.year);
while (yr.length < 4) {
yr = '0' + yr;
}
if (
st.phase === 'RESULT_WIN' ||
st.phase === 'RESULT_LOSS' ||
st.phase === 'BANKED'
) {
return yr.split('');
}
if (st.phase === 'REVEALING') {
var p = Math.min(1, st.revealProg);
var out = [];
for (var i = 0; i < 4; i++) {
var lockAt = 0.25 + i * 0.22;
if (p >= lockAt) {
out.push(yr.charAt(i));
} else {
var spin =
Math.floor(t * 24 + i * 3) % 10;
out.push(String(spin));
}
}
return out;
}
return ['?', '?', '?', '?'];
}

// draw center active card and odometer
// sits cleanly between ladder and hud
function drawCenterStage(st, pal, t) {
var x = 346;
var y = 130;
var w = 1126;
var h = 374;
var tm = TEAMS_META[st.activeTeamIdx];

ctx.save();
roundRect(x, y, w, h, 24);
ctx.fillStyle = pal.cardBg;
ctx.fill();
var borderCol =
st.phase === 'RESULT_WIN' ||
st.phase === 'BANKED'
? '#34d399'
: st.phase === 'RESULT_LOSS'
? '#fb7185'
: pal.cardBorder;
ctx.strokeStyle = borderCol;
ctx.lineWidth = 3.5;
ctx.stroke();

// top turn & status row
ctx.fillStyle = tm.color;
ctx.beginPath();
ctx.arc(x + 38, y + 40, 10, 0, Math.PI * 2);
ctx.fill();

ctx.textAlign = 'left';
ctx.fillStyle = tm.color;
ctx.font = 'bold 22px sans-serif';
ctx.fillText(
tm.name.toUpperCase() + ' TURN',
x + 58,
y + 48
);

var statusText = 'PLACE ON TIMELINE';
var statusCol = pal.accent;
if (st.phase === 'REVEALING') {
statusText = 'SPINNING ODOMETER...';
statusCol = pal.accent2;
} else if (st.phase === 'RESULT_WIN') {
statusText = '✓ CORRECT! BANK OR RISK?';
statusCol = '#34d399';
} else if (st.phase === 'BANKED') {
statusText = '✓ +500 LOCKED IN SAFE!';
statusCol = '#34d399';
} else if (st.phase === 'RESULT_LOSS') {
statusText = '✕ WRONG SLOT · BANK BURNED!';
statusCol = '#fb7185';
}

roundRect(x + w - 384, y + 18, 356, 44, 10);
ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
ctx.fill();
ctx.strokeStyle = statusCol;
ctx.lineWidth = 2;
ctx.stroke();
ctx.textAlign = 'center';
ctx.fillStyle = statusCol;
ctx.font = 'bold 19px sans-serif';
ctx.fillText(
statusText,
x + w - 206,
y + 47,
336
);

// event title on left-center side
var titleX = x + 36;
var titleW = 630;
ctx.textAlign = 'left';
ctx.fillStyle = pal.text;
ctx.font = 'bold 40px Georgia, serif';
var lines = wrapLines(
st.card ? st.card.title : '',
titleW
);
for (var l = 0; l < lines.length; l++) {
ctx.fillText(
lines[l],
titleX,
y + 126 + l * 50
);
}

// show real historical fact after reveal
var factY = y + 244;
if (
st.card &&
(st.phase === 'RESULT_WIN' ||
st.phase === 'RESULT_LOSS' ||
st.phase === 'BANKED')
) {
roundRect(titleX, factY, titleW, 96, 14);
ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
ctx.fill();
ctx.strokeStyle =
'rgba(148, 163, 184, 0.35)';
ctx.lineWidth = 1.5;
ctx.stroke();

ctx.fillStyle = pal.muted;
ctx.font = '21px sans-serif';
var fl = wrapLines(
st.card.fact,
titleW - 32
);
for (var fi = 0; fi < Math.min(2, fl.length); fi++) {
ctx.fillText(
fl[fi],
titleX + 16,
factY + 38 + fi * 34
);
}
} else {
ctx.fillStyle = pal.muted;
ctx.font = '22px sans-serif';
ctx.fillText(
'Before, Between, or After on the ' +
'timeline below?',
titleX,
factY + 36
);
}

// 4-digit mechanical odometer on right
var ox = x + 706;
var oy = y + 102;
var ow = 388;
var oh = 234;
roundRect(ox, oy, ow, oh, 18);
ctx.fillStyle = pal.odoBg;
ctx.fill();
ctx.strokeStyle = borderCol;
ctx.lineWidth = 3;
ctx.stroke();

ctx.textAlign = 'center';
ctx.fillStyle = pal.muted;
ctx.font = 'bold 16px sans-serif';
ctx.fillText(
'CHRONO YEAR ODOMETER',
ox + ow / 2,
oy + 34
);

var digits = getOdometerDigits(st, t);
var dw = 76;
var dGap = 14;
var dsx = ox + (ow - (dw * 4 + dGap * 3)) / 2;
for (var d = 0; d < 4; d++) {
var dx = dsx + d * (dw + dGap);
var dy = oy + 58;
roundRect(dx, dy, dw, 128, 12);
ctx.fillStyle = '#0f172a';
ctx.fill();
ctx.strokeStyle = borderCol;
ctx.lineWidth = 2;
ctx.stroke();

// split-flap center divider line
ctx.strokeStyle = 'rgba(255,255,255,0.12)';
ctx.lineWidth = 1.5;
ctx.beginPath();
ctx.moveTo(dx + 4, dy + 64);
ctx.lineTo(dx + dw - 4, dy + 64);
ctx.stroke();

ctx.fillStyle =
digits[d] === '?'
? pal.accent
: st.phase === 'RESULT_LOSS'
? '#fb7185'
: '#ffffff';
ctx.font = 'bold 76px monospace';
ctx.fillText(
digits[d],
dx + dw / 2,
dy + 90
);
}

ctx.fillStyle = borderCol;
ctx.font = 'bold 17px sans-serif';
ctx.fillText(
st.phase === 'PLACING'
? 'YEAR HIDDEN UNTIL LOCKED'
: st.phase === 'REVEALING'
? 'DECODING HISTORICAL YEAR...'
: 'VERIFIED YEAR: ' + st.card.year,
ox + ow / 2,
oy + 214
);
ctx.restore();
}

// draw full-width neon timeline band
// sits cleanly in band 3 (y 540..904)
function drawTimeline(st, pal, t) {
var axisY = 724;
var leftX = 80;
var rightX = 1840;

ctx.save();
// glowing main chronological axis rail
ctx.strokeStyle = pal.rail;
ctx.lineWidth = 5;
ctx.beginPath();
ctx.moveTo(leftX, axisY);
ctx.lineTo(rightX, axisY);
ctx.stroke();

ctx.fillStyle = pal.muted;
ctx.font = 'bold 16px sans-serif';
ctx.textAlign = 'left';
ctx.fillText('◀ EARLIER', leftX, axisY - 148);
ctx.textAlign = 'right';
ctx.fillText('LATER ▶', rightX, axisY - 148);

var cards = st.timeline || [];
var n = cards.length;
var showSlots =
st.phase === 'PLACING' ||
st.phase === 'REVEALING';
var totalNodes = showSlots ? n * 2 + 1 : n;
var spanW = rightX - leftX - 180;
var stepX =
totalNodes > 1
? spanW / (totalNodes - 1)
: 0;
var startX =
totalNodes > 1
? leftX + 90
: (leftX + rightX) / 2;

for (var idx = 0; idx < totalNodes; idx++) {
var cx = startX + idx * stepX;
var isSlot = showSlots && idx % 2 === 0;

if (isSlot) {
var slotIdx = Math.floor(idx / 2);
var isSel = st.selectedSlot === slotIdx;
var pulse =
0.65 + 0.35 * Math.sin(t * 6 + slotIdx);
var sw = isSel ? 174 : 136;
var sh = isSel ? 104 : 84;
roundRect(
cx - sw / 2,
axisY - sh / 2,
sw,
sh,
16
);
ctx.fillStyle = isSel
? 'rgba(168, 85, 247, 0.36)'
: pal.slotBg;
ctx.fill();
ctx.strokeStyle = isSel
? '#e9d5ff'
: pal.accent;
ctx.lineWidth = isSel ? 4 : 2;
ctx.globalAlpha = isSel ? 1 : pulse;
ctx.stroke();
ctx.globalAlpha = 1;

var lbl =
slotIdx === 0
? 'BEFORE'
: slotIdx === n
? 'AFTER'
: 'BETWEEN';
ctx.textAlign = 'center';
ctx.fillStyle = isSel ? '#ffffff' : pal.accent;
ctx.font = isSel
? 'bold 20px sans-serif'
: 'bold 16px sans-serif';
ctx.fillText(
isSel ? '★ ' + lbl : '+ ' + lbl,
cx,
axisY + 6
);
} else {
var cIdx = showSlots
? Math.floor((idx - 1) / 2)
: idx;
var item = cards[cIdx];
var cw = 252;
var ch = 176;
var cy = axisY - ch / 2;
var col = item.isAnchor
? pal.accent
: item.ok === false
? '#fb7185'
: '#34d399';

roundRect(cx - cw / 2, cy, cw, ch, 18);
ctx.fillStyle = pal.cardBg;
ctx.fill();
ctx.strokeStyle = col;
ctx.lineWidth = item.just ? 4.5 : 2.5;
ctx.stroke();

// year badge inside timeline card
roundRect(cx - 72, cy + 16, 144, 46, 10);
ctx.fillStyle = col;
ctx.fill();
ctx.textAlign = 'center';
ctx.fillStyle = '#060911';
ctx.font = 'bold 30px monospace';
ctx.fillText(
String(item.ev.year),
cx,
cy + 50
);

// short event title below year
ctx.fillStyle = pal.text;
ctx.font = 'bold 22px sans-serif';
ctx.fillText(
item.ev.short,
cx,
cy + 104,
cw - 24
);

// status tag at bottom of card
ctx.fillStyle = col;
ctx.font = 'bold 15px sans-serif';
ctx.fillText(
item.isAnchor
? 'ANCHOR EVENT'
: item.ok === false
? '✕ TRUE SPOT'
: item.just
? '✓ JUST PLACED!'
: '✓ VERIFIED',
cx,
cy + 148
);
}
}
ctx.restore();
}

// draw right-column theme/pack badge
// highlights live themes in chapter 5
function drawRightInfoCard(st, pal, t) {
var x = 1502;
var y = 130;
var w = 370;
var h = 166;
var isThemeShow = t >= 51.0 && t < 64.5;

ctx.save();
roundRect(x, y, w, h, 18);
ctx.fillStyle = pal.cardBg;
ctx.fill();
ctx.strokeStyle = isThemeShow
? pal.accent2
: pal.cardBorder;
ctx.lineWidth = isThemeShow ? 3.5 : 2;
ctx.stroke();

ctx.textAlign = 'left';
ctx.fillStyle = pal.accent;
ctx.font = 'bold 16px sans-serif';
ctx.fillText(
isThemeShow
? '🎨 ПЕРЕМИКАННЯ ТЕМ НА ЛЬОТУ'
: '⚙ ФОРМАТ ТА ПАКЕТИ',
x + 20,
y + 34,
w - 40
);

if (isThemeShow) {
var tName =
st.theme === 'neon'
? '1/3 · NEON CYBER'
: st.theme === 'classic'
? '2/3 · CLASSIC STUDIO'
: '3/3 · STEAMPUNK BRASS';
var tSub =
st.theme === 'neon'
? 'Неонові хвилі та сітка горизонту'
: st.theme === 'classic'
? 'Строгий ТВ-стиль із астролябією'
: 'Живі шестерні, мідь та легка пара';

ctx.fillStyle = pal.text;
ctx.font = 'bold 26px sans-serif';
ctx.fillText(tName, x + 20, y + 84, w - 40);
ctx.fillStyle = pal.muted;
ctx.font = '19px sans-serif';
ctx.fillText(tSub, x + 20, y + 124, w - 40);
} else {
ctx.fillStyle = pal.text;
ctx.font = 'bold 22px sans-serif';
ctx.fillText(
'1–6 Команд або Соло',
x + 20,
y + 78,
w - 40
);
ctx.fillStyle = pal.muted;
ctx.font = '18px sans-serif';
ctx.fillText(
'2 пакети UK/EN + свої події',
x + 20,
y + 114,
w - 40
);
ctx.fillText(
'Брендування закладу + таймер',
x + 20,
y + 144,
w - 40
);
}
ctx.restore();
}

// pick host phone label and tap state
// mirrors real smartphone /host buttons
function getHostHudInfo(t) {
if (t < 8.5) {
return {
status: 'Готово: 3 команди · Neon',
btn: '▶ Почати шоу на ТВ',
color: '#7c3aed',
pressed: t >= 7.0 && t < 8.3
};
}
if (t < 11.6) {
return {
status: 'Хід: Team Alpha · iPhone',
btn: '→ Обрати слот: ПІСЛЯ 2000',
color: '#0284c7',
pressed: t >= 10.7 && t < 11.6
};
}
if (t < 15.6) {
return {
status: 'Слот зафіксовано: ПІСЛЯ 2000',
btn: '⏱ Відкрити рік (Одометр)',
color: '#9333ea',
pressed: t >= 12.2 && t < 13.0
};
}
if (t < 21.5) {
return {
status: 'Влучно! 2007 · Банк: 100 PTS',
btn: '🔥 Ризикнути далі (250 PTS)',
color: '#db2777',
pressed: t >= 20.5 && t < 21.5
};
}
if (t < 26.8) {
return {
status: 'Ризик #2 · The Matrix (1999)',
btn: '✓ Слот ДО 2000 → +250 PTS',
color: '#059669',
pressed: t >= 23.2 && t < 24.1
};
}
if (t < 32.3) {
return {
status: 'Ризик #3 · YouTube (2005)',
btn: '✓ Між 2000–2007 → 500 PTS',
color: '#059669',
pressed: t >= 29.0 && t < 30.2
};
}
if (t < 37.0) {
return {
status: 'У банку 500 PTS! Що далі?',
btn: '💰 Забрати 500 у сейф!',
color: '#059669',
pressed: t >= 34.0 && t < 35.2
};
}
if (t < 41.8) {
return {
status: 'Team Omega · Банк 250 PTS',
btn: '→ Слот: Між 2001 та 2010',
color: '#0284c7',
pressed: t >= 40.2 && t < 41.8
};
}
if (t < 51.0) {
return {
status: '2011 — Промах! 250 згоріло',
btn: '→ Передати хід далі',
color: '#be123c',
pressed: t >= 49.8 && t < 51.0
};
}
if (t < 55.5) {
return {
status: 'Тема 1/3: Neon Cyber',
btn: '🌌 Перемкнути на Classic',
color: '#0284c7',
pressed: t >= 54.6 && t < 55.5
};
}
if (t < 60.0) {
return {
status: 'Тема 2/3: Classic Studio',
btn: '⚙ Перемкнути на Steampunk',
color: '#b45309',
pressed: t >= 59.1 && t < 60.0
};
}
if (t < 64.5) {
return {
status: 'Тема 3/3: Steampunk Brass',
btn: '🏆 Завершити і показати фінал',
color: '#7c3aed',
pressed: t >= 63.6 && t < 64.5
};
}
return {
status: 'Шоу завершено · Топ на ТВ',
btn: '↺ Нова гра / Свій пакет',
color: '#7c3aed',
pressed: false
};
}

// draw simulated phone host controller
// sits cleanly below right info card
function drawHostHud(t, pal, customY) {
var info = getHostHudInfo(t);
var x = 1502;
var y = customY || 316;
var w = 370;
var h = 188;

ctx.save();
roundRect(x, y, w, h, 18);
ctx.fillStyle = 'rgba(10, 14, 28, 0.95)';
ctx.fill();
ctx.strokeStyle = info.pressed
? '#c084fc'
: pal.cardBorder;
ctx.lineWidth = info.pressed ? 3.5 : 2;
ctx.stroke();

ctx.textAlign = 'left';
ctx.fillStyle = '#c084fc';
ctx.font = 'bold 16px sans-serif';
ctx.fillText(
'📱 ПУЛЬТ ВЕДУЧОГО (/host)',
x + 18,
y + 32
);

ctx.fillStyle = '#e2e8f0';
ctx.font = '19px sans-serif';
ctx.fillText(
info.status,
x + 18,
y + 72,
w - 36
);

var bx = x + 18;
var by = y + 102;
var bw = w - 36;
var bh = 62;
if (info.pressed) {
by += 2;
}
roundRect(bx, by, bw, bh, 12);
ctx.fillStyle = info.color;
ctx.fill();
if (info.pressed) {
ctx.strokeStyle = '#ffffff';
ctx.lineWidth = 3;
ctx.stroke();
}

ctx.textAlign = 'center';
ctx.fillStyle = '#ffffff';
ctx.font = 'bold 20px sans-serif';
ctx.fillText(
info.btn,
bx + bw / 2,
by + 38,
bw - 20
);
ctx.restore();
}

// draw broadcast lobby hero screen
// shown during chapter 1 (0..8.5s)
function drawLobbyHero(pal, t) {
var cx = W / 2;
var cy = 470;
ctx.save();
ctx.textAlign = 'center';
ctx.fillStyle = '#22d3ee';
ctx.font = 'bold 22px sans-serif';
ctx.fillText(
'PURPLE FOX STUDIO · LIVE TV SHOW',
cx,
224
);

ctx.fillStyle = '#f8fafc';
ctx.font = 'bold 82px Georgia, serif';
ctx.fillText('CHRONOGRAPH', cx, 320);

ctx.fillStyle = '#c084fc';
ctx.font = 'bold 42px Georgia, serif';
ctx.fillText('BEFORE OR AFTER?', cx, 382);

// central plaque with chrono specs
roundRect(380, 424, 1160, 276, 26);
ctx.fillStyle = pal.cardBg;
ctx.fill();
ctx.strokeStyle = pal.cardBorder;
ctx.lineWidth = 3.5;
ctx.stroke();

ctx.fillStyle = '#e2e8f0';
ctx.font = '26px sans-serif';
ctx.fillText(
'Place historic & pop-culture events on ' +
'the timeline, spin the odometer,',
cx,
502
);
ctx.fillText(
'climb the risk ladder up to 2000 PTS — ' +
'bank safe or risk it all!',
cx,
544
);

var badges = [
'1–6 TEAMS OR SOLO',
'3 LIVE THEMES',
'UK / EN + CUSTOM PACKS'
];
var bw = 330;
var bgap = 28;
var bsx = cx - (bw * 3 + bgap * 2) / 2;
for (var i = 0; i < badges.length; i++) {
var bx = bsx + i * (bw + bgap);
roundRect(bx, 594, bw, 68, 14);
ctx.fillStyle =
'rgba(168, 85, 247, 0.18)';
ctx.fill();
ctx.strokeStyle = '#a855f7';
ctx.lineWidth = 2;
ctx.stroke();
ctx.fillStyle = '#ffffff';
ctx.font = 'bold 20px sans-serif';
ctx.fillText(
badges[i],
bx + bw / 2,
636
);
}
ctx.restore();

// floating phone host on bottom right
drawHostHud(t, pal, 726);
}

// draw broadcast finale winners podium
// shown during chapter 6 (64.5..75s)
function drawFinalePodium(st, pal, t) {
var cx = W / 2;
ctx.save();
ctx.textAlign = 'center';
ctx.fillStyle = '#22d3ee';
ctx.font = 'bold 24px sans-serif';
ctx.fillText(
'SHOW COMPLETE · FINAL STANDINGS',
cx,
196
);

ctx.fillStyle = '#ffffff';
ctx.font = 'bold 68px Georgia, serif';
ctx.fillText(
'🏆 TEAM ALPHA WINS!',
cx,
276
);

var rows = [
{
rank: '#1',
name: 'Team Alpha',
score: '1000 PTS',
streak: 'Best Streak: 4',
col: '#a855f7'
},
{
rank: '#2',
name: 'Team Omega',
score: '600 PTS',
streak: 'Best Streak: 3',
col: '#38bdf8'
},
{
rank: '#3',
name: 'Team Sigma',
score: '350 PTS',
streak: 'Best Streak: 2',
col: '#34d399'
}
];

for (var i = 0; i < rows.length; i++) {
var rw = rows[i];
var rx = 310;
var ry = 338 + i * 144;
var w = 1140;
var h = 118;
roundRect(rx, ry, w, h, 22);
ctx.fillStyle = pal.cardBg;
ctx.fill();
ctx.strokeStyle = rw.col;
ctx.lineWidth = i === 0 ? 4.5 : 2.5;
ctx.stroke();

ctx.textAlign = 'left';
ctx.fillStyle = rw.col;
ctx.font = 'bold 42px monospace';
ctx.fillText(rw.rank, rx + 36, ry + 72);

ctx.fillStyle = '#ffffff';
ctx.font = 'bold 38px sans-serif';
ctx.fillText(rw.name, rx + 136, ry + 70);

ctx.fillStyle = pal.muted;
ctx.font = '24px sans-serif';
ctx.fillText(rw.streak, rx + 510, ry + 68);

ctx.textAlign = 'right';
ctx.fillStyle = rw.col;
ctx.font = 'bold 44px monospace';
ctx.fillText(
rw.score,
rx + w - 42,
ry + 74
);
}

ctx.textAlign = 'center';
ctx.fillStyle = pal.muted;
ctx.font = '24px sans-serif';
ctx.fillText(
'purplefox.space · Branded TV Show ' +
'for Pubs, Bars & Corporate Events',
cx,
836
);
ctx.restore();

drawHostHud(t, pal, 338);
}

// pick ukrainian subtitle text at t
// explains chronograph mechanics calmly
function getSubtitleInfo(t) {
if (t < 8.5) {
return {
step: 0,
badge: '1/6 · СТАРТ',
l1:
'«Хронограф: До чи Після?» — ТВ-шоу ' +
'на інтуїцію, хронологію та азартний ризик.',
l2:
'Ведучий керує грою зі смартфона (/host), ' +
'а гості бачать шкалу часу й одометр на ТВ.'
};
}
if (t < 13.0) {
return {
step: 1,
badge: '2/6 · ШКАЛА ЧАСУ',
l1:
'На шкалі стартова подія — Nokia 3310 (2000). ' +
'Команда вирішує: iPhone вийшов ДО чи ПІСЛЯ?',
l2:
'Гравці обговорюють і називають слот вголос — ' +
'жодних додатків на телефонах гостей.'
};
}
if (t < 21.5) {
return {
step: 1,
badge: '2/6 · ШКАЛА ЧАСУ',
l1:
'Одометр зупиняється на 2007 — точно! Картка ' +
'стає на шкалу, а в банку раунду вже 100 балів.',
l2:
'Тепер головна дилема шоу: забрати 100 балів ' +
'у сейф або ризикнути заради більшого!'
};
}
if (t < 26.8) {
return {
step: 2,
badge: '3/6 · РИЗИК І СЕЙФ',
l1:
'Team Alpha ризикує далі! «Матриця» (1999) ' +
'стає ДО 2000 року — банк раунду вже 250 балів.',
l2:
'Чим більше подій на шкалі, тим вужчі ' +
'проміжки й вища ставка на драбині ризику.'
};
}
if (t < 33.2) {
return {
step: 2,
badge: '3/6 · РИЗИК І СЕЙФ',
l1:
'Третя поспіль! Перше відео на YouTube (2005) ' +
'влучає між 2000 та 2007 — у банку 500 балів!',
l2:
'Драбина веде аж до джекпоту 2000 балів ' +
'за 5 точних подій поспіль.'
};
}
if (t < 37.0) {
return {
step: 2,
badge: '3/6 · РИЗИК І СЕЙФ',
l1:
'Команда не випробовує долю й натискає «В сейф» ' +
'— 500 балів надійно зафіксовані в рахунку!',
l2:
'Хід переходить до суперників, і напруга ' +
'в залі тільки зростає.'
};
}
if (t < 42.0) {
return {
step: 3,
badge: '4/6 · ПРОМАХ',
l1:
'Хід Team Omega: у банку вже 250 балів, і ' +
'команда ризикує на прем’єрі «Гри престолів»!',
l2:
'Вони ставлять картку між 2001 та 2010 роком — ' +
'весь зал завмирає перед одометром.'
};
}
if (t < 51.0) {
return {
step: 3,
badge: '4/6 · ПРОМАХ',
l1:
'Одометр показує 2011 — промах! Увесь ' +
'накопичений банк 250 балів згорає на очах залу.',
l2:
'Грати можна як командами (до 6 команд), ' +
'так і індивідуально в режимі соло-рекорду.'
};
}
if (t < 58.0) {
return {
step: 4,
badge: '5/6 · ТЕМИ ОФОРМЛЕННЯ',
l1:
'Окремий блок — 3 вбудовані теми оформлення, ' +
'які перемикаються на льоту зі смартфона.',
l2:
'Neon Cyber, Classic Studio та Steampunk із ' +
'живими шестернями — під стиль вашого закладу.'
};
}
if (t < 64.5) {
return {
step: 4,
badge: '5/6 · ТЕМИ ОФОРМЛЕННЯ',
l1:
'Готові пакети «Поп-культура» й «Історія та ' +
'наука» (UK/EN), плюс імпорт власних подій.',
l2:
'Ведучий також налаштовує назву закладу, ' +
'слоган і тривалість таймера ходу.'
};
}
if (t < 70.0) {
return {
step: 5,
badge: '6/6 · ФІНАЛ',
l1:
'Фінал шоу! Великий екран урочисто оголошує ' +
'переможців, рахунок і найкращі серії.',
l2:
'Працює просто в браузері — потрібен лише ' +
'ТВ або проєктор і смартфон у руках ведучого.'
};
}
return {
step: 5,
badge: '6/6 · ФІНАЛ',
l1:
'«Хронограф: До чи Після?» — брендування під ' +
'ваш паб, бар чи корпоратив на purplefox.space.',
l2:
'Натисніть «Записати відео (75с)» зверху, ' +
'щоб зберегти це демо у Full HD.'
};
}

// format seconds into mm:ss string
// displays live timer on subtitle bar
function formatClock(sec) {
var s = Math.max(0, Math.floor(sec));
var m = Math.floor(s / 60);
var rem = s % 60;
return (
(m < 10 ? '0' : '') +
m +
':' +
(rem < 10 ? '0' : '') +
rem
);
}

// draw full-width bottom subtitle bar
// pinned in band 4 (y 934..1058)
function drawSubtitleBar(t) {
var info = getSubtitleInfo(t);
var x = 48;
var y = 934;
var w = 1824;
var h = 124;

ctx.save();
roundRect(x, y, w, h, 18);
ctx.fillStyle = 'rgba(7, 10, 22, 0.95)';
ctx.fill();
ctx.strokeStyle =
'rgba(168, 85, 247, 0.55)';
ctx.lineWidth = 2;
ctx.stroke();

// progress bar along top edge
var prog = Math.min(1, t / DURATION);
roundRect(x + 18, y + 10, w - 36, 6, 3);
ctx.fillStyle = 'rgba(51, 65, 85, 0.75)';
ctx.fill();
roundRect(
x + 18,
y + 10,
Math.max(8, (w - 36) * prog),
6,
3
);
ctx.fillStyle = '#a855f7';
ctx.fill();

// chapter pill top-left
roundRect(x + 20, y + 23, 254, 26, 7);
ctx.fillStyle =
'rgba(168, 85, 247, 0.22)';
ctx.fill();
ctx.textAlign = 'center';
ctx.fillStyle = '#e9d5ff';
ctx.font = 'bold 15px sans-serif';
ctx.fillText(
info.badge,
x + 147,
y + 41,
242
);

// clock top-right
ctx.textAlign = 'right';
ctx.fillStyle = '#94a3b8';
ctx.font = 'bold 17px monospace';
ctx.fillText(
formatClock(t) + ' / 01:15',
x + w - 22,
y + 42
);

// two clear ukrainian subtitle lines
ctx.textAlign = 'left';
ctx.fillStyle = '#ffffff';
ctx.font = 'bold 24px sans-serif';
ctx.fillText(
info.l1,
x + 22,
y + 78,
w - 44
);

ctx.fillStyle = '#cbd5e1';
ctx.font = '21px sans-serif';
ctx.fillText(
info.l2,
x + 22,
y + 108,
w - 44
);
ctx.restore();

syncStepButtons(info.step);
}

// draw pulsing red rec indicator pill
// visible in top-left while recording
function drawRecBadge(t) {
if (!isRecording) {
return;
}
ctx.save();
roundRect(48, 108, 198, 40, 10);
ctx.fillStyle = 'rgba(185, 28, 28, 0.92)';
ctx.fill();
ctx.strokeStyle = '#fda4af';
ctx.lineWidth = 2;
ctx.stroke();

var pulse =
0.45 + 0.55 * Math.abs(Math.sin(t * 4));
ctx.fillStyle =
'rgba(255, 255, 255, ' +
pulse.toFixed(2) +
')';
ctx.beginPath();
ctx.arc(72, 128, 7, 0, Math.PI * 2);
ctx.fill();

ctx.textAlign = 'left';
ctx.fillStyle = '#ffffff';
ctx.font = 'bold 18px monospace';
ctx.fillText(
'REC ' + formatClock(t),
90,
134
);
ctx.restore();
}

// fire audio and particle bursts once
// runs as timeline passes each cue
function checkTimelineCues(t) {
for (var i = 0; i < CUES.length; i++) {
var cue = CUES[i];
if (t >= cue.at && !firedCues[cue.id]) {
firedCues[cue.id] = true;
if (t - cue.at < 1.2) {
playCueSound(cue.kind);
if (cue.kind === 'win') {
spawnBurst(1240, 310, '#34d399', 26);
} else if (cue.kind === 'bank') {
spawnBurst(184, 455, '#a855f7', 24);
} else if (cue.kind === 'loss') {
spawnBurst(1240, 310, '#fb7185', 28);
shakeAmt = 14;
} else if (cue.kind === 'finish') {
spawnBurst(960, 260, '#22d3ee', 34);
spawnBurst(960, 260, '#a855f7', 24);
}
}
}
}
}

// highlight active chapter button
// keeps topbar synced with playback
var lastActiveStep = -1;
function syncStepButtons(idx) {
if (idx === lastActiveStep) {
return;
}
lastActiveStep = idx;
for (var i = 0; i < stepBtns.length; i++) {
if (i === idx) {
stepBtns[i].classList.add('active');
} else {
stepBtns[i].classList.remove('active');
}
}
}

// jump cleanly to any timeline second
// marks older cues done without sound
function jumpTo(sec) {
elapsed = Math.max(0, Math.min(DURATION, sec));
firedCues = {};
waves = [];
bursts = [];
shakeAmt = 0;
for (var i = 0; i < CUES.length; i++) {
if (CUES[i].at < elapsed - 0.15) {
firedCues[CUES[i].id] = true;
}
}
paused = false;
pauseBtn.textContent = '⏸ Пауза';
}

// pick best browser video codec type
// prefers mp4 then vp9 webm fallback
function pickMimeType() {
if (!window.MediaRecorder) {
return null;
}
var list = [
{ mime: 'video/mp4;codecs=avc1', ext: 'mp4' },
{ mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
{ mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
{ mime: 'video/webm', ext: 'webm' }
];
for (var i = 0; i < list.length; i++) {
if (
MediaRecorder.isTypeSupported(
list[i].mime
)
) {
return list[i];
}
}
return { mime: '', ext: 'webm' };
}

// record full 75s hd video from canvas
// restarts at 0s and saves file at end
function startRecording() {
var chosen = pickMimeType();
if (!chosen) {
recordBtn.textContent =
'✕ Запис не підтримується';
return;
}
setupAudio();
recExt = chosen.ext;
recChunks = [];

var vStream = canvas.captureStream(30);
var tracks = vStream.getVideoTracks();
if (audioDest && audioDest.stream) {
var aTracks =
audioDest.stream.getAudioTracks();
for (var i = 0; i < aTracks.length; i++) {
tracks.push(aTracks[i]);
}
}
var mix = new MediaStream(tracks);
var opts = {
videoBitsPerSecond: 6000000
};
if (chosen.mime) {
opts.mimeType = chosen.mime;
}

try {
recorder = new MediaRecorder(mix, opts);
} catch (err) {
recorder = new MediaRecorder(mix);
}

recorder.ondataavailable = function (ev) {
if (ev.data && ev.data.size > 0) {
recChunks.push(ev.data);
}
};

recorder.onstop = function () {
isRecording = false;
recordBtn.classList.remove('recording');
recordBtn.textContent =
'⏺ Записати відео (75с)';
if (recChunks.length === 0) {
return;
}
var blob = new Blob(recChunks, {
type: chosen.mime || 'video/webm'
});
var url = URL.createObjectURL(blob);
var a = document.createElement('a');
a.href = url;
a.download =
'chronograph-demo-75s.' + recExt;
document.body.appendChild(a);
a.click();
document.body.removeChild(a);
setTimeout(function () {
URL.revokeObjectURL(url);
}, 5000);
};

isRecording = true;
recordBtn.classList.add('recording');
jumpTo(0);
recorder.start(250);
}

// stop active recording and save blob
// called on user click or at 75.0s
function stopRecording() {
if (
recorder &&
recorder.state !== 'inactive'
) {
recorder.stop();
}
}

// main 60fps broadcast render loop
// draws background, stage and overlays
function tick(now) {
if (!lastFrameMs) {
lastFrameMs = now;
}
var dt = Math.min(
0.1,
(now - lastFrameMs) / 1000
);
lastFrameMs = now;

if (!paused) {
elapsed += dt;
if (elapsed >= DURATION) {
if (isRecording) {
elapsed = DURATION;
stopRecording();
paused = true;
pauseBtn.textContent = '▶ Продовжити';
} else {
jumpTo(0);
}
}
}

checkTimelineCues(elapsed);

var st = getShowState(elapsed);
var pal = getThemePalette(st.theme);

ctx.save();
if (shakeAmt > 0.2) {
var sx =
Math.sin(elapsed * 55) * shakeAmt;
var sy =
Math.cos(elapsed * 48) * shakeAmt * 0.5;
ctx.translate(sx, sy);
shakeAmt *= Math.pow(0.05, dt);
}

drawBackdrop(st.theme, pal, elapsed, dt);

if (st.mode === 'LOBBY') {
drawLobbyHero(pal, elapsed);
} else if (st.mode === 'FINISHED') {
drawTopBar(st, pal);
drawFinalePodium(st, pal, elapsed);
} else {
drawTopBar(st, pal);
drawRiskLadder(st, pal);
drawCenterStage(st, pal, elapsed);
drawRightInfoCard(st, pal, elapsed);
drawHostHud(elapsed, pal);
drawTimeline(st, pal, elapsed);
}

drawEffects(dt);
ctx.restore();

drawSubtitleBar(elapsed);
drawRecBadge(elapsed);

if (isRecording) {
var left = Math.ceil(
Math.max(0, DURATION - elapsed)
);
recordBtn.textContent =
'⏹ Стоп (' + left + 'с)';
}

requestAnimationFrame(tick);
}

// bind chapter jump buttons in topbar
// lets viewer hop directly to any part
for (var s = 0; s < stepBtns.length; s++) {
(function (btn) {
btn.addEventListener('click', function () {
setupAudio();
var target = parseFloat(
btn.getAttribute('data-jump') || '0'
);
jumpTo(target);
});
})(stepBtns[s]);
}

restartBtn.addEventListener(
'click',
function () {
setupAudio();
jumpTo(0);
}
);

pauseBtn.addEventListener(
'click',
function () {
setupAudio();
paused = !paused;
pauseBtn.textContent = paused
? '▶ Продовжити'
: '⏸ Пауза';
}
);

soundBtn.addEventListener(
'click',
function () {
setupAudio();
soundOn = !soundOn;
if (speakerGain) {
speakerGain.gain.value =
soundOn ? 0.52 : 0;
}
soundBtn.textContent = soundOn
? '🔊 Звук: ВКЛ'
: '🔇 Звук: ВИМК';
}
);

recordBtn.addEventListener(
'click',
function () {
if (isRecording) {
stopRecording();
} else {
startRecording();
}
}
);

fsBtn.addEventListener('click', function () {
if (!document.fullscreenElement) {
if (document.documentElement.requestFullscreen) {
document.documentElement.requestFullscreen();
}
document.body.classList.add(
'fullscreen-mode'
);
} else if (document.exitFullscreen) {
document.exitFullscreen();
document.body.classList.remove(
'fullscreen-mode'
);
}
});

// unlock web audio on first tap
// handles mobile browser autoplay policy
document.addEventListener(
'pointerdown',
function () {
setupAudio();
},
{ once: true }
);

requestAnimationFrame(tick);
})();
