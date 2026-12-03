// deterministic unit tests for chronograph rules
// covers slot bounds jokers bank ladder and parser
import test from 'node:test';
import assert from 'node:assert/strict';
import {
applyGameAction,
BANK_LADDER,
createInitialState,
evaluateSlotGuess,
getSlotBounds,
parseBulkEvents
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

test('slot bounds and exact-year equality count as correct', () => {
const timeline: TimelineCard[] = [
{ event: makeEvent('a', 2000), isAnchor: true },
{ event: makeEvent('b', 2007), isAnchor: false }
];

// slot 0: before 2000
const s0 = getSlotBounds(timeline, 0, false);
assert.equal(s0.minYear, null);
assert.equal(s0.maxYear, 2000);

// slot 1: between 2000 and 2007
const exactLeft = evaluateSlotGuess(
timeline,
1,
2000,
false
);
const exactRight = evaluateSlotGuess(
timeline,
1,
2007,
false
);
assert.equal(exactLeft.isCorrect, true);
assert.equal(exactRight.isCorrect, true);

// 2008 is outside slot 1 without margin joker
const miss = evaluateSlotGuess(timeline, 1, 2008, false);
assert.equal(miss.isCorrect, false);
assert.equal(miss.trueSlot, 2);
});

test('time margin joker expands bounds by +-3 years', () => {
const timeline: TimelineCard[] = [
{ event: makeEvent('a', 2000), isAnchor: true },
{ event: makeEvent('b', 2005), isAnchor: false }
];

// 2007 fails normally but succeeds with +-3 margin
assert.equal(
evaluateSlotGuess(timeline, 1, 2007, false).isCorrect,
false
);
assert.equal(
evaluateSlotGuess(timeline, 1, 2007, true).isCorrect,
true
);
// 1997 also succeeds with +-3 left margin
assert.equal(
evaluateSlotGuess(timeline, 1, 1997, true).isCorrect,
true
);
// 2009 is 4 years beyond 2005 so still misses
assert.equal(
evaluateSlotGuess(timeline, 1, 2009, true).isCorrect,
false
);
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

test('freeze joker stops timer without burning turn', () => {
let st = createInitialState();
st = applyGameAction(st, { type: 'start_game' }, () => 0);
assert.equal(st.teams[0].jokers.freeze, 2);

st = applyGameAction(st, { type: 'use_joker_freeze' });
assert.equal(st.timerFrozen, true);
assert.equal(st.timerRunning, false);
assert.equal(st.teams[0].jokers.freeze, 1);

const beforeTick = st.timer;
st = applyGameAction(st, { type: 'tick_timer' });
assert.equal(st.timer, beforeTick);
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
// anchor should stay world event and mystery card picks custom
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
// team 2 starts with 1999 (answer to previous question) as anchor!
assert.equal(st.activeTeamIdx, 1);
assert.equal(st.timeline.length, 1);
assert.equal(st.timeline[0].isAnchor, true);
assert.equal(st.timeline[0].event.id, 'prev-ans');
assert.equal(st.timeline[0].event.year, 1999);

// even if team 2 misses, team 1 next turn anchors on team 2 answer
const missAnswer = makeEvent('miss-ans', 2015);
st = {
...st,
currentCard: missAnswer,
phase: 'PLACING'
};
st = applyGameAction(st, { type: 'select_slot', slot: 0 });
st = applyGameAction(st, { type: 'reveal_year' });
st = applyGameAction(st, { type: 'complete_reveal' });
assert.equal(st.phase, 'RESULT_LOSS');

st = applyGameAction(st, { type: 'next_team' }, () => 0);
assert.equal(st.timeline.length, 1);
assert.equal(st.timeline[0].event.id, 'miss-ans');
assert.equal(st.timeline[0].event.year, 2015);
});

test('default theme is neon and switches cleanly to classic', () => {
let st = createInitialState();
assert.equal(st.settings.theme, 'neon');
assert.equal(st.teams.length, 2);

st = applyGameAction(st, {
type: 'update_settings',
patch: { theme: 'classic' }
});
assert.equal(st.settings.theme, 'classic');

st = applyGameAction(st, {
type: 'update_settings',
patch: { theme: 'neon' }
});
assert.equal(st.settings.theme, 'neon');
});

test('solo 1-team mode tracks and persists soloRecord across games', () => {
let st = createInitialState();
// can remove down to 1 team, but never 0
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
assert.equal(st.soloRecord, 0);
assert.equal(st.newRecordBroken, false);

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
assert.equal(st.activeTeamIdx, 0);

// soloRecord survives reset_game and new start_game
st = applyGameAction(st, { type: 'reset_game' });
assert.equal(st.soloRecord, 500);
assert.equal(st.newRecordBroken, false);
assert.equal(st.teams[0].score, 0);

// set_team_count can scale to 4 teams and back to 1
st = applyGameAction(st, { type: 'set_team_count', count: 4 });
assert.equal(st.teams.length, 4);
st = applyGameAction(st, { type: 'set_team_count', count: 1 });
assert.equal(st.teams.length, 1);

// reset_solo_record zeroes record explicitly
st = applyGameAction(st, { type: 'reset_solo_record' });
assert.equal(st.soloRecord, 0);
});



