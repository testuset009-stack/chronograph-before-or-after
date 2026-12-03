// pure deterministic game engine for chronograph
// runs identically in express server and node tests
import { BUILTIN_EVENTS } from './packs';
import {
ChronoEvent,
GameAction,
GameState,
SlotBounds,
Team,
TimelineCard
} from './types';

// non-linear risk ladder for round bank
// index matches consecutive correct count
export const BANK_LADDER = [0, 100, 250, 500, 1000, 2000];
export const MAX_CHAIN = 5;
export const TIME_MARGIN_YEARS = 3;

const TEAM_COLORS = [
'#E6B85C',
'#A855F7',
'#38BDF8',
'#FB7185',
'#34D399',
'#F97316'
];

// build starting game state for new show
// uses two default teams and uk language
export function createInitialState(): GameState {
return {
version: 1,
status: 'LOBBY',
phase: 'PLACING',
round: 1,
turnCount: 0,
teams: [
{
id: 't1',
name: 'Команда Альфа',
color: TEAM_COLORS[0],
score: 0,
bestStreak: 0,
jokers: { margin: 2, freeze: 2 }
},
{
id: 't2',
name: 'Команда Омега',
color: TEAM_COLORS[1],
score: 0,
bestStreak: 0,
jokers: { margin: 2, freeze: 2 }
}
],
activeTeamIdx: 0,
soloRecord: 0,
newRecordBroken: false,
timeline: [],
currentCard: null,
lastResolvedCard: null,
selectedSlot: null,
streak: 0,
roundBank: 0,
timer: 25,
timerRunning: false,
timerFrozen: false,
marginActive: false,
usedIds: [],
customCards: [],
revealResult: null,
branding: {
brandName: 'Purple Fox Studio',
tagline: 'Interactive Live TV Show',
showPurpleFox: true
},
settings: {
lang: 'uk',
theme: 'neon',
pack: 'all',
timerDuration: 25,
sharedTimeline: false,
prioritizeCustom: true,
targetRounds: 5,
soundMuted: false
},
soundCue: 'none',
soundSeq: 0
};
}

// calculate year bounds for each slot on axis
// includes optional +-3 year margin joker
export function getSlotBounds(
timeline: TimelineCard[],
slotIndex: number,
marginActive: boolean
): SlotBounds {
const left =
slotIndex > 0 ? timeline[slotIndex - 1] : null;
const right =
slotIndex < timeline.length
? timeline[slotIndex]
: null;
const minYear = left ? left.event.year : null;
const maxYear = right ? right.event.year : null;
const pad = marginActive ? TIME_MARGIN_YEARS : 0;
const effectiveMin =
minYear !== null ? minYear - pad : null;
const effectiveMax =
maxYear !== null ? maxYear + pad : null;

return {
index: slotIndex,
minYear,
maxYear,
effectiveMin,
effectiveMax
};
}

// check if event year fits chosen slot
// equal neighbor year always counts as correct
export function evaluateSlotGuess(
timeline: TimelineCard[],
slotIndex: number,
eventYear: number,
marginActive: boolean
): {
isCorrect: boolean;
bounds: SlotBounds;
trueSlot: number;
} {
const bounds = getSlotBounds(
timeline,
slotIndex,
marginActive
);
const meetsMin =
bounds.effectiveMin === null ||
eventYear >= bounds.effectiveMin;
const meetsMax =
bounds.effectiveMax === null ||
eventYear <= bounds.effectiveMax;
const isCorrect = meetsMin && meetsMax;
const trueSlot = findChronologicalSlot(
timeline,
eventYear
);

return { isCorrect, bounds, trueSlot };
}

// find exact chronological insert index
// keeps timeline sorted ascending by year
export function findChronologicalSlot(
timeline: TimelineCard[],
year: number
): number {
for (let i = 0; i < timeline.length; i++) {
if (year < timeline[i].event.year) {
return i;
}
}
return timeline.length;
}

// pick dramatic odometer start year
// keeps drum spin lively and visible
export function pickOdometerStartYear(
targetYear: number
): number {
if (targetYear < 1800) {
return Math.max(1000, targetYear - 137);
}
const offset = targetYear % 2 === 0 ? -43 : 37;
return Math.min(2035, Math.max(1850, targetYear + offset));
}

// get active pool of cards from settings
// merges built-in packs with custom cards
export function getActivePool(
state: GameState
): ChronoEvent[] {
const pack = state.settings.pack;
if (pack === 'custom_only') {
return state.customCards.length > 0
? state.customCards
: BUILTIN_EVENTS;
}
const built =
pack === 'all'
? BUILTIN_EVENTS
: BUILTIN_EVENTS.filter((e) => e.category === pack);
return [...built, ...state.customCards];
}

// draw next unused card from pool
// honors prioritizeCustom flag for personal rounds
export function drawNextCard(
state: GameState,
preferAnchor: boolean,
rng: () => number = Math.random
): { card: ChronoEvent; usedIds: string[] } {
const pool = getActivePool(state);
let used = [...state.usedIds];
let available = pool.filter(
(c) => !used.includes(c.id)
);

// recycle deck when all cards are used
// keeps current timeline cards out of pool
if (available.length === 0) {
const onAxis = new Set(
state.timeline.map((t) => t.event.id)
);
used = Array.from(onAxis);
available = pool.filter((c) => !onAxis.has(c.id));
if (available.length === 0) {
available = pool;
}
}

// pick iconic world event for anchor card
// mixes custom guest cards into mystery draws
let candidates = available;
if (preferAnchor) {
const worldOnly = available.filter(
(c) => !c.isCustom
);
if (worldOnly.length > 0) {
candidates = worldOnly;
}
} else if (
state.settings.prioritizeCustom &&
state.customCards.length > 0
) {
const unusedCustom = available.filter(
(c) => c.isCustom
);
// mix personal event on odd streaks or 50% chance
// guarantees guests see custom cards each round
const wantCustom =
state.streak % 2 === 0 || rng() < 0.5;
if (unusedCustom.length > 0 && wantCustom) {
candidates = unusedCustom;
}
}

const idx = Math.floor(rng() * candidates.length);
const card = candidates[idx] || pool[0];
used.push(card.id);
return { card, usedIds: used };
}

// parse pasted csv tsv or pipe lines into cards
// supports google sheets and google forms exports
export function parseBulkEvents(
rawText: string
): ChronoEvent[] {
const lines = rawText
.split(/\r?\n/)
.map((l) => l.trim())
.filter((l) => l.length > 0);
const out: ChronoEvent[] = [];
const stamp = Date.now();

for (let i = 0; i < lines.length; i++) {
const line = lines[i];
let parts: string[] = [];
if (line.includes('\t')) {
parts = line.split('\t');
} else if (line.includes('|')) {
parts = line.split('|');
} else if (line.includes(';')) {
parts = line.split(';');
} else {
parts = line.split(',');
}
parts = parts.map((p) =>
p.trim().replace(/^"|"$/g, '')
);

if (parts.length < 2) {
continue;
}

// accept either year first or title first
// skips header row like "Year | Event"
let year = parseInt(parts[0], 10);
let title = parts[1];
let fact = parts[2] || '';

if (Number.isNaN(year) && parts.length >= 2) {
const altYear = parseInt(parts[1], 10);
if (!Number.isNaN(altYear)) {
year = altYear;
title = parts[0];
fact = parts[2] || '';
}
}

if (
Number.isNaN(year) ||
year < -3000 ||
year > 2100 ||
!title
) {
continue;
}

out.push({
id: `custom-${stamp}-${i}`,
title_uk: title,
title_en: title,
year,
fact_uk: fact,
fact_en: fact,
category: 'custom',
isCustom: true
});
}

return out;
}

// bump sound counter to trigger tv audio
// ensures same cue plays on repeat events
function withSound(
state: GameState,
cue: GameState['soundCue']
): GameState {
return {
...state,
soundCue: cue,
soundSeq: cue === 'none' ? state.soundSeq : state.soundSeq + 1
};
}

// update solo high score when playing with one team
// sets newRecordBroken flag so tv shows celebration
function syncSoloRecord(
state: GameState,
teams: Team[]
): { soloRecord: number; newRecordBroken: boolean } {
if (teams.length !== 1) {
return {
soloRecord: state.soloRecord,
newRecordBroken: state.newRecordBroken
};
}
const soloScore = teams[0]?.score || 0;
if (soloScore > state.soloRecord) {
return {
soloRecord: soloScore,
newRecordBroken: true
};
}
return {
soloRecord: state.soloRecord,
newRecordBroken: state.newRecordBroken
};
}

// prepare fresh turn for active team
// keeps or resets timeline based on setting
function startTeamTurn(
state: GameState,
rng: () => number
): GameState {
let timeline: TimelineCard[] = state.timeline.map((t) => ({
...t,
justPlaced: false
}));
let usedIds = [...state.usedIds];

// start new turn anchored on previous question answer
// falls back to fresh world card only on very first turn
if (
!state.settings.sharedTimeline ||
timeline.length === 0 ||
timeline.length >= 8
) {
if (state.lastResolvedCard) {
timeline = [
{
event: state.lastResolvedCard,
isAnchor: true
}
];
if (!usedIds.includes(state.lastResolvedCard.id)) {
usedIds.push(state.lastResolvedCard.id);
}
} else {
const anchorDraw = drawNextCard(
{ ...state, timeline: [], usedIds },
true,
rng
);
usedIds = anchorDraw.usedIds;
timeline = [
{
event: anchorDraw.card,
isAnchor: true
}
];
}
}

const nextDraw = drawNextCard(
{ ...state, timeline, usedIds, streak: 0 },
false,
rng
);

return {
...state,
status: 'PLAYING',
phase: 'PLACING',
timeline,
currentCard: nextDraw.card,
selectedSlot: null,
streak: 0,
roundBank: 0,
timer: state.settings.timerDuration,
timerRunning: state.settings.timerDuration > 0,
timerFrozen: false,
marginActive: false,
usedIds: nextDraw.usedIds,
revealResult: null
};
}

// advance turn index and round counter
// switches to game over after target rounds
function advanceToNextTeam(
state: GameState,
rng: () => number
): GameState {
const nextIdx =
(state.activeTeamIdx + 1) % state.teams.length;
const nextTurnCount = state.turnCount + 1;
const nextRound =
Math.floor(nextTurnCount / state.teams.length) + 1;

if (
state.settings.targetRounds > 0 &&
nextRound > state.settings.targetRounds
) {
return withSound(
{
...state,
status: 'GAME_OVER',
phase: 'PLACING',
timerRunning: false,
roundBank: 0,
streak: 0,
revealResult: null
},
'jackpot'
);
}

const updated: GameState = {
...state,
activeTeamIdx: nextIdx,
turnCount: nextTurnCount,
round: nextRound
};
return withSound(startTeamTurn(updated, rng), 'start');
}

// main state reducer for all host and tv actions
// returns new immutable state with bumped version
export function applyGameAction(
prev: GameState,
action: GameAction,
rng: () => number = Math.random
): GameState {
const base: GameState = {
...prev,
version: prev.version + 1,
soundCue: 'none'
};

if (action.type === 'start_game') {
const resetTeams = base.teams.map((t) => ({
...t,
score: 0,
bestStreak: 0,
jokers: { margin: 2, freeze: 2 }
}));
const ready: GameState = {
...base,
teams: resetTeams,
round: 1,
turnCount: 0,
activeTeamIdx: 0,
newRecordBroken: false,
timeline: [],
lastResolvedCard: null,
usedIds: []
};
return withSound(startTeamTurn(ready, rng), 'start');
}

if (action.type === 'pause_game') {
if (base.status !== 'PLAYING') return prev;
return {
...base,
status: 'PAUSED',
timerRunning: false
};
}

if (action.type === 'resume_game') {
if (base.status !== 'PAUSED') return prev;
return {
...base,
status: 'PLAYING',
timerRunning:
base.phase === 'PLACING' &&
!base.timerFrozen &&
base.settings.timerDuration > 0 &&
base.timer > 0
};
}

if (action.type === 'finish_game') {
return withSound(
{
...base,
status: 'GAME_OVER',
timerRunning: false
},
'jackpot'
);
}

if (action.type === 'reset_game') {
const fresh = createInitialState();
return {
...fresh,
version: base.version,
soloRecord: base.soloRecord,
newRecordBroken: false,
teams: base.teams.map((t) => ({
...t,
score: 0,
bestStreak: 0,
jokers: { margin: 2, freeze: 2 }
})),
customCards: base.customCards,
branding: base.branding,
settings: base.settings
};
}

if (action.type === 'select_slot') {
if (
base.status !== 'PLAYING' ||
base.phase !== 'PLACING'
) {
return prev;
}
const maxSlot = base.timeline.length;
const clamped = Math.max(
0,
Math.min(maxSlot, action.slot)
);
return withSound(
{
...base,
selectedSlot: clamped
},
'slot'
);
}

if (action.type === 'reveal_year') {
if (
base.status !== 'PLAYING' ||
base.phase !== 'PLACING' ||
base.currentCard === null ||
base.selectedSlot === null
) {
return prev;
}
const evalRes = evaluateSlotGuess(
base.timeline,
base.selectedSlot,
base.currentCard.year,
base.marginActive
);
const nextStreak = evalRes.isCorrect
? Math.min(MAX_CHAIN, base.streak + 1)
: 0;
const nextBank = evalRes.isCorrect
? BANK_LADDER[nextStreak]
: 0;
const autoBanked =
evalRes.isCorrect && nextStreak >= MAX_CHAIN;

return withSound(
{
...base,
phase: 'REVEALING',
timerRunning: false,
revealResult: {
card: base.currentCard,
chosenSlot: base.selectedSlot,
trueSlot: evalRes.trueSlot,
isCorrect: evalRes.isCorrect,
minYear: evalRes.bounds.minYear,
maxYear: evalRes.bounds.maxYear,
marginUsed: base.marginActive,
odometerStartYear: pickOdometerStartYear(
base.currentCard.year
),
autoBanked,
awardedPoints: nextBank,
burnedPoints: evalRes.isCorrect ? 0 : base.roundBank
}
},
'odometer'
);
}

if (action.type === 'complete_reveal') {
if (
base.phase !== 'REVEALING' ||
!base.revealResult
) {
return prev;
}
const res = base.revealResult;
const nextTimeline = base.timeline.map((t) => ({
...t,
justPlaced: false
}));
const insertIdx = findChronologicalSlot(
nextTimeline,
res.card.year
);
nextTimeline.splice(insertIdx, 0, {
event: res.card,
isAnchor: false,
justPlaced: true,
placedCorrectly: res.isCorrect
});

if (res.isCorrect) {
const nextStreak = Math.min(
MAX_CHAIN,
base.streak + 1
);
const nextBank = BANK_LADDER[nextStreak];
const teams = base.teams.map((t, i) => {
if (i !== base.activeTeamIdx) return t;
return {
...t,
score: res.autoBanked ? t.score + nextBank : t.score,
bestStreak: Math.max(t.bestStreak, nextStreak)
};
});

const rec = syncSoloRecord(base, teams);

return withSound(
{
...base,
phase: 'RESULT_WIN',
timeline: nextTimeline,
lastResolvedCard: res.card,
teams,
soloRecord: rec.soloRecord,
newRecordBroken: rec.newRecordBroken,
streak: nextStreak,
roundBank: res.autoBanked ? 0 : nextBank,
marginActive: false
},
res.autoBanked ? 'jackpot' : 'win'
);
}

return withSound(
{
...base,
phase: 'RESULT_LOSS',
timeline: nextTimeline,
lastResolvedCard: res.card,
streak: 0,
roundBank: 0,
marginActive: false
},
'loss'
);
}

if (action.type === 'bank_points') {
if (
base.status !== 'PLAYING' ||
base.phase !== 'RESULT_WIN'
) {
return prev;
}
const banked = base.roundBank;
const teams = base.teams.map((t, i) =>
i === base.activeTeamIdx
? { ...t, score: t.score + banked }
: t
);
const rec = syncSoloRecord(base, teams);
const bankedState: GameState = {
...base,
teams,
soloRecord: rec.soloRecord,
newRecordBroken: rec.newRecordBroken,
roundBank: 0,
streak: 0
};
const afterTurn = advanceToNextTeam(bankedState, rng);
return withSound(afterTurn, 'bank');
}

if (action.type === 'risk_next') {
if (
base.status !== 'PLAYING' ||
base.phase !== 'RESULT_WIN' ||
base.streak >= MAX_CHAIN
) {
return prev;
}
const nextDraw = drawNextCard(base, false, rng);
return withSound(
{
...base,
phase: 'PLACING',
currentCard: nextDraw.card,
usedIds: nextDraw.usedIds,
selectedSlot: null,
timer: base.settings.timerDuration,
timerRunning: base.settings.timerDuration > 0,
timerFrozen: false,
marginActive: false,
revealResult: null
},
'start'
);
}

if (action.type === 'next_team') {
if (base.status !== 'PLAYING') return prev;
return advanceToNextTeam(base, rng);
}

if (action.type === 'toggle_timer') {
if (base.phase !== 'PLACING' || base.timerFrozen) {
return prev;
}
return {
...base,
timerRunning: !base.timerRunning
};
}

if (action.type === 'reset_timer') {
return {
...base,
timer: base.settings.timerDuration,
timerRunning: base.settings.timerDuration > 0,
timerFrozen: false
};
}

if (action.type === 'tick_timer') {
if (
base.status !== 'PLAYING' ||
base.phase !== 'PLACING' ||
!base.timerRunning ||
base.timerFrozen
) {
return prev;
}
if (base.timer <= 1) {
// if team already picked a slot auto-reveal it now
// otherwise time ran out so burn bank and reveal spot
if (base.selectedSlot !== null && base.currentCard) {
const revealed = applyGameAction(
{ ...base, timer: 0, timerRunning: false },
{ type: 'reveal_year' },
rng
);
return { ...revealed, version: base.version };
}

if (!base.currentCard) {
return withSound(
{ ...base, timer: 0, timerRunning: false },
'timeup'
);
}

const trueSlot = findChronologicalSlot(
base.timeline,
base.currentCard.year
);
const nextTimeline = base.timeline.map((t) => ({
...t,
justPlaced: false
}));
nextTimeline.splice(trueSlot, 0, {
event: base.currentCard,
isAnchor: false,
justPlaced: true,
placedCorrectly: false
});

return withSound(
{
...base,
phase: 'RESULT_LOSS',
timer: 0,
timerRunning: false,
timeline: nextTimeline,
lastResolvedCard: base.currentCard,
streak: 0,
roundBank: 0,
marginActive: false,
revealResult: {
card: base.currentCard,
chosenSlot: -1,
trueSlot,
isCorrect: false,
timedOut: true,
minYear: null,
maxYear: null,
marginUsed: false,
odometerStartYear: base.currentCard.year,
autoBanked: false,
awardedPoints: 0,
burnedPoints: base.roundBank
}
},
'timeup'
);
}
const nextVal = base.timer - 1;
const cue = nextVal <= 5 ? 'tick' : 'none';
return withSound(
{
...base,
timer: nextVal
},
cue
);
}

if (action.type === 'use_joker_margin') {
if (
base.status !== 'PLAYING' ||
base.phase !== 'PLACING' ||
base.marginActive
) {
return prev;
}
const team = base.teams[base.activeTeamIdx];
if (!team || team.jokers.margin <= 0) return prev;
const teams = base.teams.map((t, i) =>
i === base.activeTeamIdx
? {
...t,
jokers: {
...t.jokers,
margin: t.jokers.margin - 1
}
}
: t
);
return withSound(
{
...base,
teams,
marginActive: true
},
'joker'
);
}

if (action.type === 'use_joker_freeze') {
if (
base.status !== 'PLAYING' ||
base.phase !== 'PLACING' ||
base.timerFrozen
) {
return prev;
}
const team = base.teams[base.activeTeamIdx];
if (!team || team.jokers.freeze <= 0) return prev;
const teams = base.teams.map((t, i) =>
i === base.activeTeamIdx
? {
...t,
jokers: {
...t.jokers,
freeze: t.jokers.freeze - 1
}
}
: t
);
return withSound(
{
...base,
teams,
timerFrozen: true,
timerRunning: false
},
'joker'
);
}

if (action.type === 'adjust_score') {
const teams = base.teams.map((t) =>
t.id === action.teamId
? { ...t, score: Math.max(0, t.score + action.delta) }
: t
);
const rec = syncSoloRecord(base, teams);
return {
...base,
teams,
soloRecord: rec.soloRecord,
newRecordBroken: rec.newRecordBroken
};
}

if (action.type === 'set_active_team') {
if (
action.index < 0 ||
action.index >= base.teams.length
) {
return prev;
}
return {
...base,
activeTeamIdx: action.index
};
}

if (action.type === 'set_team_count') {
const wanted = Math.max(1, Math.min(6, Math.round(action.count)));
if (wanted === base.teams.length) return prev;
let nextTeams = [...base.teams];
if (wanted < nextTeams.length) {
nextTeams = nextTeams.slice(0, wanted);
} else {
const defaultUk = [
'Команда Альфа',
'Команда Омега',
'Команда Сігма',
'Команда Дельта',
'Команда Вега',
'Команда Нова'
];
const defaultEn = [
'Team Alpha',
'Team Omega',
'Team Sigma',
'Team Delta',
'Team Vega',
'Team Nova'
];
while (nextTeams.length < wanted) {
const idx = nextTeams.length;
const names =
base.settings.lang === 'uk' ? defaultUk : defaultEn;
nextTeams.push({
id: `t-${Date.now()}-${idx}`,
name: names[idx] || `Team ${idx + 1}`,
color: TEAM_COLORS[idx % TEAM_COLORS.length],
score: 0,
bestStreak: 0,
jokers: { margin: 2, freeze: 2 }
});
}
}
const nextIdx = Math.min(
base.activeTeamIdx,
nextTeams.length - 1
);
return {
...base,
teams: nextTeams,
activeTeamIdx: nextIdx
};
}

if (action.type === 'reset_solo_record') {
return {
...base,
soloRecord: 0,
newRecordBroken: false
};
}

if (action.type === 'add_team') {
if (base.teams.length >= 6) return prev;
const idx = base.teams.length;
const clean =
action.name.trim() ||
(base.settings.lang === 'uk'
? `Команда ${idx + 1}`
: `Team ${idx + 1}`);
const newTeam: Team = {
id: `t-${Date.now()}-${idx}`,
name: clean,
color: TEAM_COLORS[idx % TEAM_COLORS.length],
score: 0,
bestStreak: 0,
jokers: { margin: 2, freeze: 2 }
};
return {
...base,
teams: [...base.teams, newTeam]
};
}

if (action.type === 'remove_team') {
if (base.teams.length <= 1) return prev;
const filtered = base.teams.filter(
(t) => t.id !== action.teamId
);
const nextIdx = Math.min(
base.activeTeamIdx,
filtered.length - 1
);
return {
...base,
teams: filtered,
activeTeamIdx: nextIdx
};
}

if (action.type === 'rename_team') {
const clean = action.name.trim();
if (!clean) return prev;
const teams = base.teams.map((t) =>
t.id === action.teamId ? { ...t, name: clean } : t
);
return { ...base, teams };
}

if (action.type === 'add_custom_card') {
const title = action.title.trim();
const fact = action.fact.trim();
const year = Math.round(action.year);
if (
!title ||
Number.isNaN(year) ||
year < -3000 ||
year > 2100
) {
return prev;
}
const card: ChronoEvent = {
id: `custom-${Date.now()}-${base.customCards.length}`,
title_uk: title,
title_en: title,
year,
fact_uk: fact,
fact_en: fact,
category: 'custom',
isCustom: true
};
return {
...base,
customCards: [card, ...base.customCards]
};
}

if (action.type === 'import_custom_cards') {
const parsed = parseBulkEvents(action.rawText);
if (parsed.length === 0) return prev;
return {
...base,
customCards: [...parsed, ...base.customCards]
};
}

if (action.type === 'delete_custom_card') {
return {
...base,
customCards: base.customCards.filter(
(c) => c.id !== action.id
)
};
}

if (action.type === 'update_settings') {
const nextSettings = {
...base.settings,
...action.patch
};
return {
...base,
settings: nextSettings,
timer:
action.patch.timerDuration !== undefined &&
base.phase === 'PLACING'
? action.patch.timerDuration
: base.timer
};
}

if (action.type === 'update_branding') {
return {
...base,
branding: {
...base.branding,
...action.patch
}
};
}

if (action.type === 'skip_card') {
if (
base.status !== 'PLAYING' ||
base.phase !== 'PLACING'
) {
return prev;
}
const nextDraw = drawNextCard(base, false, rng);
return {
...base,
currentCard: nextDraw.card,
usedIds: nextDraw.usedIds,
selectedSlot: null,
timer: base.settings.timerDuration,
timerRunning: base.settings.timerDuration > 0,
timerFrozen: false
};
}

return prev;
}
