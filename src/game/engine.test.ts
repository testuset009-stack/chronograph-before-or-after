// deterministic unit tests for chronograph rules
// covers slot bounds bank ladder teams themes and parser
import test from 'node:test';
import assert from 'node:assert/strict';
import {
applyGameAction,
BANK_LADDER,
createInitialState,
evaluateSlotGuess,
getSlotBounds,
parseBulkEvents,
TEAM_COLORS
} from './engine';
import { BUILTIN_EVENTS } from './packs';
import { ChronoEvent, TimelineCard } from './types';

function makeEvent(
id: string,
year: number,
isCustom = false
): ChronoEvent {
return {
id,
title_uk: `Event ${year}`,
title_en: `Event ${year}`,
year,
fact_uk: `Fact ${year}`,
fact_en: `Fact ${year}`,
category: isCustom ? 'custom' : 'pop_nostalgia',
isCustom
};
}

test('built-in packs contain at least 40 verified events', () => {
assert.ok(BUILTIN_EVENTS.length >= 40);
const popCount = BUILTIN_EVENTS.filter(
(e) => e.category === 'pop_nostalgia'
).length;
const hisCount = BUILTIN_EVENTS.filter(
(e) => e.category === 'history_science'
).length;
assert.ok(popCount >= 20);
assert.ok(hisCount >= 18);
});

test('default teams are purple and blue with no yellow', () => {
const st = createInitialState();
assert.equal(st.teams.length, 2);
assert.equal(st.teams[0].color, '#A855F7');
assert.equal(st.teams[1].color, '#38BDF8');
assert.ok(!TEAM_COLORS.includes('#E6B85C'));
});

test('slot bounds and exact-year equality count as correct', () => {
const timeline: TimelineCard[] = [
{ event: makeEvent('a', 2000), isAnchor: true },
{ event: makeEvent('b', 2007), isAnchor: false }
];

// slot 0: before 2000
const s0 = getSlotBounds(timeline, 0);
assert.equal(s0.minYear, null);
assert.equal(s0.maxYear, 2000);

// slot 1: between 2000 and 2007
const exactLeft = evaluateSlotGuess(timeline, 1, 2000);
const exactRight = evaluateSlotGuess(timeline, 1, 2007);
assert.equal(exactLeft.isCorrect, true);
assert.equal(exactRight.isCorrect, true);

// 2008 is outside slot 1
const miss = evaluateSlotGuess(timeline, 1, 2008);
assert.equal(miss.isCorrect, false);
assert.equal(miss.trueSlot, 2);
});

test('bank ladder scales to 2000 and auto-banks on 5th win', () => {
assert.deepEqual(BANK_LADDER, [0, 100, 250, 500, 1000, 2000]);

let st = createInitialState();
st = applyGameAction(st, { type: 'start_game' }, () => 0);

const years = [1995, 2002, 2008, 2014, 2020];
st = {
...st,
timeline: [{ event: makeEvent('anc', 1990), isAnchor: true }]
};

for (let i = 0; i < 5; i++) {
st = {
...st,
phase: 'PLACING',
currentCard: makeEvent(`c${i}`, years[i])
};
// place after last card on axis
st = applyGameAction(st, {
type: 'select_slot',
slot: st.timeline.length
});
st = applyGameAction(st, { type: 'reveal_year' });
assert.equal(st.phase, 'REVEALING');
st = applyGameAction(st, { type: 'complete_reveal' });
assert.equal(st.phase, 'RESULT_WIN');

if (i < 4) {
assert.equal(st.roundBank, BANK_LADDER[i + 1]);
st = applyGameAction(st, { type: 'risk_next' }, () => 0);
} else {
// 5th card auto-banks 2000 into total safe score
assert.equal(st.revealResult?.autoBanked, true);
assert.equal(st.roundBank, 0);
assert.equal(st.teams[0].score, 2000);
assert.equal(st.teams[0].bestStreak, 5);
}
}
});

test('wrong guess burns round bank and inserts card at true slot', () => {
let st = createInitialState();
st = applyGameAction(st, { type: 'start_game' }, () => 0);
st = {
...st,
timeline: [
{ event: makeEvent('a', 1990), isAnchor: true },
{ event: makeEvent('b', 2010), isAnchor: false }
],
currentCard: makeEvent('c', 2022),
streak: 2,
roundBank: 250
};

// wrong slot 0 (before 1990) for a 2022 event
st = applyGameAction(st, { type: 'select_slot', slot: 0 });
st = applyGameAction(st, { type: 'reveal_year' });
st = applyGameAction(st, { type: 'complete_reveal' });

assert.equal(st.phase, 'RESULT_LOSS');
assert.equal(st.roundBank, 0);
assert.equal(st.streak, 0);
assert.equal(st.revealResult?.burnedPoints, 250);
// card placed at true chronological slot (index 2)
assert.equal(st.timeline.length, 3);
assert.equal(st.timeline[2].event.year, 2022);
});

test('banking points transfers safe score and advances turn', () => {
let st = createInitialState();
st = applyGameAction(st, { type: 'start_game' }, () => 0);
st = {
...st,
phase: 'RESULT_WIN',
roundBank: 500,
streak: 3
};

st = applyGameAction(st, { type: 'bank_points' }, () => 0);
assert.equal(st.teams[0].score, 500);
assert.equal(st.activeTeamIdx, 1);
assert.equal(st.roundBank, 0);
assert.equal(st.timeline.length, 1);
});

test('bulk parser handles pipe csv and tsv formats', () => {
const raw = [
'Рік | Подія | Коментар',
'2018 | Відкриття першого офісу | У Львові',
'2019, Перший поцілунок Андрія та Олени, На набережній',
'2021\tКорпоратив у Карпатах\tБуло сніжно'
].join('\n');

const cards = parseBulkEvents(raw);
assert.equal(cards.length, 3);
assert.equal(cards[0].year, 2018);
assert.equal(cards[0].title_uk, 'Відкриття першого офісу');
assert.equal(cards[1].year, 2019);
assert.equal(cards[2].year, 2021);
assert.equal(cards[2].fact_uk, 'Було сніжно');
});

test('prioritizeCustom mixes custom cards into mystery draws', () => {
let st = createInitialState();
st = applyGameAction(st, {
type: 'add_custom_card',
year: 2019,
title: 'Весілля Олени та Андрія',
fact: 'У серпні в Києві'
});
st = applyGameAction(st, { type: 'start_game' }, () => 0);
// anchor stays world event and mystery card picks custom
assert.equal(st.timeline[0].event.isCustom, false);
assert.equal(st.currentCard?.isCustom, true);
assert.equal(st.currentCard?.year, 2019);
});

test('timer reaching zero without slot burns bank and reveals true spot', () => {
let st = createInitialState();
st = applyGameAction(st, { type: 'start_game' }, () => 0);
st = {
...st,
timeline: [{ event: makeEvent('a', 2000), isAnchor: true }],
currentCard: makeEvent('b', 1995),
selectedSlot: null,
streak: 2,
roundBank: 250,
timer: 1,
timerRunning: true
};

st = applyGameAction(st, { type: 'tick_timer' });
assert.equal(st.timer, 0);
assert.equal(st.timerRunning, false);
assert.equal(st.phase, 'RESULT_LOSS');
assert.equal(st.roundBank, 0);
assert.equal(st.revealResult?.timedOut, true);
assert.equal(st.revealResult?.burnedPoints, 250);
assert.equal(st.timeline.length, 2);
assert.equal(st.timeline[0].event.year, 1995);
});

test('timer reaching zero with selected slot auto-reveals guess', () => {
let st = createInitialState();
st = applyGameAction(st, { type: 'start_game' }, () => 0);
st = {
...st,
timeline: [{ event: makeEvent('a', 2000), isAnchor: true }],
currentCard: makeEvent('b', 2010),
selectedSlot: 1,
timer: 1,
timerRunning: true
};

st = applyGameAction(st, { type: 'tick_timer' });
assert.equal(st.timer, 0);
assert.equal(st.phase, 'REVEALING');
assert.equal(st.revealResult?.isCorrect, true);
});

test('confident player can reveal early while timer is still running', () => {
let st = createInitialState();
st = applyGameAction(st, { type: 'start_game' }, () => 0);
st = {
...st,
timeline: [{ event: makeEvent('a', 2000), isAnchor: true }],
currentCard: makeEvent('b', 2010),
timer: 22,
timerRunning: true
};

st = applyGameAction(st, { type: 'select_slot', slot: 1 });
st = applyGameAction(st, { type: 'reveal_year' });
assert.equal(st.phase, 'REVEALING');
assert.equal(st.timerRunning, false);
assert.equal(st.timer, 22);
});

test('next turn uses previous question answer as new anchor reference point', () => {
let st = createInitialState();
st = applyGameAction(st, { type: 'start_game' }, () => 0);
const prevAnswer = makeEvent('prev-ans', 1999);
st = {
...st,
timeline: [{ event: makeEvent('orig-anc', 1990), isAnchor: true }],
currentCard: prevAnswer,
phase: 'PLACING'
};

// team 1 guesses right and banks points
st = applyGameAction(st, { type: 'select_slot', slot: 1 });
st = applyGameAction(st, { type: 'reveal_year' });
st = applyGameAction(st, { type: 'complete_reveal' });
assert.equal(st.lastResolvedCard?.id, 'prev-ans');

st = applyGameAction(st, { type: 'bank_points' }, () => 0);
// team 2 starts with 1999 as anchor
assert.equal(st.activeTeamIdx, 1);
assert.equal(st.timeline.length, 1);
assert.equal(st.timeline[0].isAnchor, true);
assert.equal(st.timeline[0].event.id, 'prev-ans');
assert.equal(st.timeline[0].event.year, 1999);
});

test('default theme is neon and switches across classic and steampunk', () => {
let st = createInitialState();
assert.equal(st.settings.theme, 'neon');

st = applyGameAction(st, {
type: 'update_settings',
patch: { theme: 'steampunk' }
});
assert.equal(st.settings.theme, 'steampunk');

st = applyGameAction(st, {
type: 'update_settings',
patch: { theme: 'classic' }
});
assert.equal(st.settings.theme, 'classic');
});

test('solo 1-team mode tracks soloRecord and supports editing up to 6 teams', () => {
let st = createInitialState();
// remove down to 1 team, cannot remove last
st = applyGameAction(st, {
type: 'remove_team',
teamId: st.teams[1].id
});
assert.equal(st.teams.length, 1);

st = applyGameAction(st, {
type: 'remove_team',
teamId: st.teams[0].id
});
assert.equal(st.teams.length, 1);

st = applyGameAction(st, { type: 'start_game' }, () => 0);
st = {
...st,
phase: 'RESULT_WIN',
roundBank: 500,
streak: 3
};
st = applyGameAction(st, { type: 'bank_points' }, () => 0);
assert.equal(st.teams[0].score, 500);
assert.equal(st.soloRecord, 500);
assert.equal(st.newRecordBroken, true);
assert.equal(st.round, 2);

// soloRecord survives reset_game
st = applyGameAction(st, { type: 'reset_game' });
assert.equal(st.soloRecord, 500);
assert.equal(st.newRecordBroken, false);

// add & rename up to 6 teams
st = applyGameAction(st, { type: 'set_team_count', count: 4 });
assert.equal(st.teams.length, 4);
st = applyGameAction(st, {
type: 'rename_team',
teamId: st.teams[2].id,
name: 'Фіолетові Лиси'
});
assert.equal(st.teams[2].name, 'Фіолетові Лиси');

st = applyGameAction(st, { type: 'reset_solo_record' });
assert.equal(st.soloRecord, 0);
});
