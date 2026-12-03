// smartphone host controller for one-hand live show
// expands to 2-column studio console on desktop screens
import { useMemo, useState } from 'react';
import {
ArrowRight,
Check,
Eye,
Lock,
Pause,
Play,
Plus,
RefreshCw,
RotateCcw,
ShieldCheck,
Snowflake,
Trash2,
Trophy,
Tv,
Upload,
Volume2,
VolumeX,
Zap
} from 'lucide-react';
import {
BANK_LADDER,
getSlotBounds,
MAX_CHAIN,
parseBulkEvents
} from '../game/engine';
import {
DICT,
getCardFact,
getCardTitle
} from '../game/i18n';
import { GameAction, GameState, PackId } from '../game/types';
import { PurpleFoxMark } from './FoxLogo';

interface HostViewProps {
state: GameState;
connected: boolean;
sendAction: (action: GameAction) => void;
embedded?: boolean;
}

type HostTab = 'live' | 'cards' | 'setup';

export function HostView({
state,
connected,
sendAction,
embedded = false
}: HostViewProps) {
const t = DICT[state.settings.lang];
const [tab, setTab] = useState<HostTab>('live');

// quick custom card form fields and validation error
const [newYear, setNewYear] = useState('');
const [newTitle, setNewTitle] = useState('');
const [newFact, setNewFact] = useState('');
const [cardErr, setCardErr] = useState('');

// bulk import textarea and status feedback
const [bulkText, setBulkText] = useState('');
const [bulkMsg, setBulkMsg] = useState('');
const [bulkErr, setBulkErr] = useState('');

// new team input for setup tab
const [teamInput, setTeamInput] = useState('');

const activeTeam =
state.teams[state.activeTeamIdx] || state.teams[0];

const nextBankTarget =
BANK_LADDER[Math.min(MAX_CHAIN, state.streak + 1)] || 2000;

// build slot button labels matching current timeline
const slotButtons = useMemo(() => {
const count = state.timeline.length + 1;
return Array.from({ length: count }, (_, idx) => {
const b = getSlotBounds(
state.timeline,
idx,
state.marginActive
);
let rangeLabel = '';
if (b.minYear === null && b.maxYear !== null) {
rangeLabel = `${t.before} ${b.maxYear}`;
} else if (b.minYear !== null && b.maxYear === null) {
rangeLabel = `${t.after} ${b.minYear}`;
} else {
rangeLabel = `${b.minYear} — ${b.maxYear}`;
}
return { idx, rangeLabel };
});
}, [state.timeline, state.marginActive, t]);

const bulkPreviewCount = useMemo(() => {
if (!bulkText.trim()) return 0;
return parseBulkEvents(bulkText).length;
}, [bulkText]);

// validate and submit single custom event card
function onAddCustomCard(e: React.FormEvent): void {
e.preventDefault();
setCardErr('');
const yr = parseInt(newYear.trim(), 10);
if (
Number.isNaN(yr) ||
yr < -3000 ||
yr > 2100
) {
setCardErr(t.errBadYear);
return;
}
if (!newTitle.trim()) {
setCardErr(t.errEmptyCard);
return;
}
sendAction({
type: 'add_custom_card',
year: yr,
title: newTitle.trim(),
fact: newFact.trim()
});
setNewYear('');
setNewTitle('');
setNewFact('');
}

// validate and submit pasted csv tsv or pipe list
function onBulkImport(): void {
setBulkErr('');
setBulkMsg('');
const parsed = parseBulkEvents(bulkText);
if (parsed.length === 0) {
setBulkErr(t.errNoImportLines);
return;
}
sendAction({
type: 'import_custom_cards',
rawText: bulkText
});
setBulkText('');
setBulkMsg(`${t.importedCount}: ${parsed.length}`);
}

return (
<div className="flex min-h-screen w-full flex-col bg-[#0A0C14] text-[#F8F6F0]">
{/* compact top app bar keeping sticky chrome <= 15% */}
<header className="sticky top-0 z-30 border-b border-white/10 bg-[#0D101B] px-4 py-2.5">
<div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
<div className="flex items-center gap-2.5 min-w-0">
<PurpleFoxMark size={28} />
<div className="min-w-0">
<div className="truncate text-sm font-bold leading-tight text-[#F8F6F0]">
{t.hostPanel}
</div>
<div className="flex items-center gap-1.5 text-[11px] text-[#94A3B8] whitespace-nowrap">
<span
className={`h-1.5 w-1.5 shrink-0 rounded-full ${
connected ? 'bg-emerald-400' : 'bg-amber-400'
}`}
/>
<span className="shrink-0">
{t.round} {state.round}
</span>
<span aria-hidden="true" className="shrink-0">·</span>
<span className="truncate text-[#E6B85C]">
{activeTeam.name}
</span>
</div>
</div>
</div>

<div className="flex items-center gap-1.5 shrink-0">
{(state.status === 'PLAYING' ||
state.status === 'PAUSED') && (
<button
type="button"
aria-label={
state.status === 'PAUSED' ? t.resume : t.pauseShow
}
onClick={() =>
sendAction({
type:
state.status === 'PAUSED'
? 'resume_game'
: 'pause_game'
})
}
className={`flex h-[38px] w-[38px] items-center justify-center rounded-lg border ${
state.status === 'PAUSED'
? 'border-[#E6B85C] bg-[#E6B85C]/20 text-[#FDE68A]'
: 'border-white/15 bg-[#151828] text-[#F8F6F0]'
}`}
>
{state.status === 'PAUSED' ? (
<Play className="h-4 w-4" />
) : (
<Pause className="h-4 w-4" />
)}
</button>
)}
<button
type="button"
onClick={() =>
sendAction({
type: 'update_settings',
patch: {
lang: state.settings.lang === 'uk' ? 'en' : 'uk'
}
})
}
className="min-h-[38px] rounded-lg border border-white/15 bg-[#151828] px-2.5 text-xs font-bold text-[#F8F6F0] hover:border-[#E6B85C]"
>
{state.settings.lang.toUpperCase()}
</button>
<button
type="button"
aria-label={
state.settings.soundMuted ? t.soundOff : t.soundOn
}
onClick={() =>
sendAction({
type: 'update_settings',
patch: { soundMuted: !state.settings.soundMuted }
})
}
className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-white/15 bg-[#151828] text-[#E6B85C]"
>
{state.settings.soundMuted ? (
<VolumeX className="h-4 w-4" />
) : (
<Volume2 className="h-4 w-4" />
)}
</button>
</div>
</div>

{/* segmented 3-tab controller navigation */}
<nav className="mx-auto mt-2.5 grid max-w-5xl grid-cols-3 gap-1.5 rounded-xl bg-[#141726] p-1">
{(
[
['live', t.tabLive],
['cards', `${t.tabCards} (${state.customCards.length})`],
['setup', t.tabSetup]
] as [HostTab, string][]
).map(([id, label]) => (
<button
key={id}
type="button"
onClick={() => setTab(id)}
className={`min-h-[40px] rounded-lg px-3 text-xs font-bold transition-colors whitespace-nowrap ${
tab === id
? 'bg-[#E6B85C] text-[#08090E]'
: 'text-[#A3A8BD] hover:text-white'
}`}
>
{label}
</button>
))}
</nav>
</header>

{/* tab 1: live game flow and one-hand thumb controls */}
{tab === 'live' && (
<main
className={`mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 pb-6 pt-4 ${
embedded
? ''
: 'lg:grid lg:grid-cols-[1.1fr_0.9fr] lg:items-start lg:gap-6'
}`}
>
{/* left column: status + host-only cheat sheet + slots */}
<div className="flex flex-col gap-4">
{/* active team bank and timer strip */}
<section className="grid grid-cols-3 gap-2.5 rounded-2xl border border-white/10 bg-[#12141F] p-3.5">
<div>
<div className="text-[11px] text-[#94A3B8]">
{t.activeTurn}
</div>
<div className="mt-0.5 truncate text-sm font-bold text-[#F8F6F0]">
{activeTeam.name}
</div>
</div>
<div className="text-center">
<div className="text-[11px] text-[#94A3B8]">
{t.roundBank}
</div>
<div
data-testid="host-round-bank"
className="mt-0.5 font-mono-num text-xl font-extrabold text-[#E6B85C]"
>
{state.roundBank}
</div>
</div>
<div className="text-right">
<div className="text-[11px] text-[#94A3B8]">
{t.timer}
</div>
<div className="mt-0.5 font-mono-num text-xl font-extrabold text-[#F8F6F0]">
{state.timerFrozen
? '❄'
: `${state.timer}s`}
</div>
</div>
</section>

{/* host-only secret answer card with real year and fact */}
{state.status !== 'LOBBY' && state.currentCard && (
<section
data-testid="host-cheat-sheet"
className="rounded-2xl border border-[#E6B85C]/40 bg-[#161929] p-4"
>
<div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#E6B85C]">
<span className="inline-flex items-center gap-1.5">
<Eye className="h-3.5 w-3.5" />
{t.hostOnly}
</span>
<span className="font-mono-num text-xs text-[#94A3B8]">
{state.streak}/{MAX_CHAIN}
</span>
</div>

<div className="mt-2 flex items-start justify-between gap-4">
<h2 className="font-display text-lg font-bold leading-snug text-[#F8F6F0]">
{getCardTitle(
state.currentCard,
state.settings.lang
)}
</h2>
<div
data-testid="host-real-year"
className="shrink-0 rounded-xl bg-[#E6B85C] px-3 py-1.5 font-mono-num text-2xl font-extrabold text-[#08090E]"
>
{state.currentCard.year}
</div>
</div>

{getCardFact(
state.currentCard,
state.settings.lang
) && (
<p className="mt-2.5 border-t border-white/10 pt-2.5 text-xs leading-relaxed text-[#CBD5E1]">
<span className="font-semibold text-[#E6B85C]">
{t.hostFact}:{' '}
</span>
{getCardFact(
state.currentCard,
state.settings.lang
)}
</p>
)}
</section>
)}

{/* timeout or loss alert directly on host phone */}
{state.status === 'PLAYING' &&
state.phase === 'RESULT_LOSS' &&
state.revealResult && (
<section
data-testid="host-loss-banner"
className="rounded-xl border border-red-500/45 bg-red-950/45 px-4 py-3 text-sm font-bold text-red-300"
>
{state.revealResult.timedOut
? t.timeOutTitle
: t.missTitle}{' '}
· {t.bankBurned}
</section>
)}

{/* big touch-friendly slot selection buttons */}
{state.status === 'PLAYING' &&
state.phase === 'PLACING' && (
<section className="space-y-2">
<div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold text-[#94A3B8]">
<span>{t.selectSlotHint}</span>
<span className="text-[11px] font-medium text-[#E6B85C]/90">
{t.earlyAnswerHint}
</span>
</div>
<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
{slotButtons.map((sb) => {
const selected = state.selectedSlot === sb.idx;
return (
<button
key={sb.idx}
type="button"
data-testid={`host-slot-${sb.idx + 1}`}
onClick={() =>
sendAction({
type: 'select_slot',
slot: sb.idx
})
}
className={`flex min-h-[54px] items-center justify-between rounded-xl border-2 px-4 py-3 text-left font-semibold transition-all active:scale-[0.98] ${
selected
? 'border-[#E6B85C] bg-[#E6B85C]/20 text-[#FDE68A]'
: 'border-white/15 bg-[#12141F] text-[#F8F6F0] hover:border-[#E6B85C]/60'
}`}
>
<span className="font-mono-num text-sm font-bold text-[#E6B85C]">
{t.slot} {sb.idx + 1}
</span>
<span className="font-mono-num text-sm font-bold">
{sb.rangeLabel}
</span>
</button>
);
})}
</div>
</section>
)}
</div>

{/* right column: quick controls jokers and score adjustments */}
<div className="flex flex-col gap-4">
{/* timer and joker action grid */}
{state.status === 'PLAYING' && (
<section className="grid grid-cols-2 gap-2.5">
<button
type="button"
disabled={
state.phase !== 'PLACING' ||
state.timerFrozen ||
state.settings.timerDuration === 0
}
onClick={() => sendAction({ type: 'toggle_timer' })}
className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#12141F] px-3 text-xs font-bold text-[#F8F6F0] disabled:opacity-40"
>
{state.timerRunning ? (
<Pause className="h-4 w-4 text-[#E6B85C]" />
) : (
<Play className="h-4 w-4 text-emerald-400" />
)}
{state.timerRunning ? t.pauseTimer : t.startTimer}
</button>

<button
type="button"
disabled={state.phase !== 'PLACING'}
onClick={() => sendAction({ type: 'skip_card' })}
className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#12141F] px-3 text-xs font-bold text-[#F8F6F0] disabled:opacity-40"
>
<RefreshCw className="h-4 w-4 text-[#A855F7]" />
{t.skipCard}
</button>

<button
type="button"
data-testid="joker-margin-btn"
disabled={
state.phase !== 'PLACING' ||
state.marginActive ||
activeTeam.jokers.margin <= 0
}
onClick={() =>
sendAction({ type: 'use_joker_margin' })
}
className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition-colors disabled:opacity-40 ${
state.marginActive
? 'border-[#E6B85C] bg-[#E6B85C]/20 text-[#FDE68A]'
: 'border-white/15 bg-[#12141F] text-[#E6B85C]'
}`}
>
<Zap className="h-4 w-4" />
<span>
{t.jokerMargin} ({activeTeam.jokers.margin})
</span>
</button>

<button
type="button"
data-testid="joker-freeze-btn"
disabled={
state.phase !== 'PLACING' ||
state.timerFrozen ||
activeTeam.jokers.freeze <= 0
}
onClick={() =>
sendAction({ type: 'use_joker_freeze' })
}
className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition-colors disabled:opacity-40 ${
state.timerFrozen
? 'border-sky-400 bg-sky-500/20 text-sky-200'
: 'border-white/15 bg-[#12141F] text-sky-300'
}`}
>
<Snowflake className="h-4 w-4" />
<span>
{t.jokerFreeze} ({activeTeam.jokers.freeze})
</span>
</button>
</section>
)}

{/* manual score adjustments and team switch */}
<section className="space-y-2 rounded-2xl border border-white/10 bg-[#12141F] p-3.5">
<div className="text-xs font-semibold text-[#94A3B8]">
{t.teamsTitle}
</div>
<div className="space-y-2">
{state.teams.map((tm, idx) => {
const isCurrent = idx === state.activeTeamIdx;
return (
<div
key={tm.id}
className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
isCurrent
? 'border-[#E6B85C]/70 bg-[#191D2F]'
: 'border-white/10 bg-[#0D101B]'
}`}
>
<button
type="button"
onClick={() =>
sendAction({
type: 'set_active_team',
index: idx
})
}
className="flex min-w-0 flex-1 items-center gap-2 text-left"
>
<span
className="h-2.5 w-2.5 shrink-0 rounded-sm"
style={{ backgroundColor: tm.color }}
/>
<span className="truncate text-sm font-semibold">
{tm.name}
</span>
<span className="ml-auto font-mono-num text-base font-extrabold text-[#E6B85C]">
{tm.score}
</span>
</button>
<div className="flex items-center gap-1 shrink-0">
<button
type="button"
aria-label={`-50 ${tm.name}`}
onClick={() =>
sendAction({
type: 'adjust_score',
teamId: tm.id,
delta: -50
})
}
className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#151828] font-mono-num text-xs font-bold text-red-300"
>
-50
</button>
<button
type="button"
aria-label={`+50 ${tm.name}`}
onClick={() =>
sendAction({
type: 'adjust_score',
teamId: tm.id,
delta: 50
})
}
className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#151828] font-mono-num text-xs font-bold text-emerald-300"
>
+50
</button>
</div>
</div>
);
})}
</div>
</section>

{/* unified sticky primary thumb-zone action bar */}
<div
className={
embedded
? 'sticky bottom-0 z-20 -mx-4 mt-auto border-t border-white/10 bg-[#0D101B] p-3'
: 'sticky bottom-0 z-20 -mx-4 mt-auto border-t border-white/10 bg-[#0D101B] p-3 lg:static lg:mx-0 lg:mt-0 lg:border-0 lg:bg-transparent lg:p-0'
}
>
<PrimaryActionButtons
state={state}
t={t}
nextBankTarget={nextBankTarget}
sendAction={sendAction}
/>
</div>
</div>
</main>
)}

{/* tab 2: packs quick custom card editor and bulk importer */}
{tab === 'cards' && (
<main
className={`mx-auto grid w-full max-w-5xl gap-5 px-4 py-5 ${
embedded ? 'grid-cols-1' : 'lg:grid-cols-2'
}`}
>
<div className="space-y-5">
{/* pack selector and custom priority toggle */}
<section className="space-y-3 rounded-2xl border border-white/10 bg-[#12141F] p-4">
<label className="block text-xs font-semibold text-[#94A3B8]">
{t.packLabel}
<select
value={state.settings.pack}
onChange={(e) =>
sendAction({
type: 'update_settings',
patch: { pack: e.target.value as PackId }
})
}
className="mt-1.5 min-h-[46px] w-full rounded-xl border border-white/15 bg-[#0A0C14] px-3 text-sm font-semibold text-[#F8F6F0]"
>
<option value="all">{t.packAll}</option>
<option value="pop_nostalgia">{t.packPop}</option>
<option value="history_science">
{t.packHistory}
</option>
<option value="custom_only">{t.packCustom}</option>
</select>
</label>

<label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-[#0D101B] p-3">
<input
type="checkbox"
checked={state.settings.prioritizeCustom}
onChange={(e) =>
sendAction({
type: 'update_settings',
patch: { prioritizeCustom: e.target.checked }
})
}
className="mt-1 h-4 w-4 accent-[#E6B85C]"
/>
<div>
<div className="text-sm font-semibold text-[#F8F6F0]">
{t.prioritizeCustom}
</div>
<div className="text-xs text-[#94A3B8]">
{t.prioritizeCustomHint}
</div>
</div>
</label>
</section>

{/* quick add single personal or company event */}
<form
onSubmit={onAddCustomCard}
className="space-y-3 rounded-2xl border border-white/10 bg-[#12141F] p-4"
>
<h3 className="text-sm font-bold text-[#F8F6F0]">
{t.quickAddTitle}
</h3>
<div className="grid grid-cols-[110px_1fr] gap-2.5">
<input
type="number"
aria-label={t.yearPlaceholder}
placeholder={t.yearPlaceholder}
value={newYear}
onChange={(e) => setNewYear(e.target.value)}
className="min-h-[46px] rounded-xl border border-white/15 bg-[#0A0C14] px-3 font-mono-num text-sm text-[#F8F6F0] placeholder:text-[#64748B]"
/>
<input
type="text"
aria-label={t.eventPlaceholder}
placeholder={t.eventPlaceholder}
value={newTitle}
onChange={(e) => setNewTitle(e.target.value)}
className="min-h-[46px] rounded-xl border border-white/15 bg-[#0A0C14] px-3 text-sm text-[#F8F6F0] placeholder:text-[#64748B]"
/>
</div>
<input
type="text"
aria-label={t.factPlaceholder}
placeholder={t.factPlaceholder}
value={newFact}
onChange={(e) => setNewFact(e.target.value)}
className="min-h-[46px] w-full rounded-xl border border-white/15 bg-[#0A0C14] px-3 text-sm text-[#F8F6F0] placeholder:text-[#64748B]"
/>
{cardErr && (
<div className="text-xs font-semibold text-red-400">
{cardErr}
</div>
)}
<button
type="submit"
className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#E6B85C] px-4 text-sm font-bold text-[#08090E] hover:bg-[#F1C974]"
>
<Plus className="h-4 w-4" />
{t.addCard}
</button>
</form>
</div>

<div className="space-y-5">
{/* google sheets and google forms bulk text importer */}
<section className="space-y-3 rounded-2xl border border-white/10 bg-[#12141F] p-4">
<h3 className="text-sm font-bold text-[#F8F6F0]">
{t.bulkImportTitle}
</h3>
<p className="text-xs text-[#94A3B8]">
{t.bulkImportHint}
</p>
<textarea
rows={5}
aria-label={t.bulkImportTitle}
placeholder={
'2018 | Відкриття першого офісу | У центрі міста\n2019 | Перший поцілунок Андрія та Олени | На набережній'
}
value={bulkText}
onChange={(e) => setBulkText(e.target.value)}
className="w-full rounded-xl border border-white/15 bg-[#0A0C14] p-3 font-mono-num text-xs text-[#F8F6F0] placeholder:text-[#64748B]"
/>
{bulkErr && (
<div className="text-xs font-semibold text-red-400">
{bulkErr}
</div>
)}
{bulkMsg && (
<div className="text-xs font-semibold text-emerald-400">
{bulkMsg}
</div>
)}
<button
type="button"
onClick={onBulkImport}
className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#E6B85C]/60 bg-[#1B1E30] px-4 text-sm font-bold text-[#FDE68A] hover:bg-[#242840]"
>
<Upload className="h-4 w-4" />
{t.importBtn}
{bulkPreviewCount > 0 ? ` (${bulkPreviewCount})` : ''}
</button>
</section>

{/* list of added custom events with delete controls */}
<section className="space-y-2.5 rounded-2xl border border-white/10 bg-[#12141F] p-4">
<div className="flex items-center justify-between">
<h3 className="text-sm font-bold text-[#F8F6F0]">
{t.customCardsList}
</h3>
<span className="font-mono-num text-xs font-bold text-[#E6B85C]">
{state.customCards.length}
</span>
</div>

{state.customCards.length === 0 ? (
<p className="py-3 text-xs text-[#94A3B8]">
{t.noCustomCards}
</p>
) : (
<div className="max-h-72 space-y-2 overflow-y-auto pr-1">
{state.customCards.map((c) => (
<div
key={c.id}
className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0D101B] px-3 py-2.5"
>
<div className="min-w-0">
<div className="flex items-center gap-2">
<span className="font-mono-num text-sm font-bold text-[#E6B85C]">
{c.year}
</span>
<span className="truncate text-sm font-semibold text-[#F8F6F0]">
{c.title_uk}
</span>
</div>
{c.fact_uk && (
<div className="truncate text-xs text-[#94A3B8]">
{c.fact_uk}
</div>
)}
</div>
<button
type="button"
aria-label={`Delete ${c.title_uk}`}
onClick={() =>
sendAction({
type: 'delete_custom_card',
id: c.id
})
}
className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-red-400 hover:bg-red-500/10"
>
<Trash2 className="h-4 w-4" />
</button>
</div>
))}
</div>
)}
</section>
</div>
</main>
)}

{/* tab 3: branding teams rules and reset controls */}
{tab === 'setup' && (
<main
className={`mx-auto grid w-full max-w-5xl gap-5 px-4 py-5 ${
embedded ? 'grid-cols-1' : 'lg:grid-cols-2'
}`}
>
<div className="space-y-5">
{/* studio and venue branding settings */}
<section className="space-y-3 rounded-2xl border border-white/10 bg-[#12141F] p-4">
<h3 className="text-sm font-bold text-[#F8F6F0]">
{t.brandingTitle}
</h3>
<label className="block text-xs text-[#94A3B8]">
{t.brandNameLabel}
<input
type="text"
value={state.branding.brandName}
onChange={(e) =>
sendAction({
type: 'update_branding',
patch: { brandName: e.target.value }
})
}
className="mt-1 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#0A0C14] px-3 text-sm text-[#F8F6F0]"
/>
</label>
<label className="block text-xs text-[#94A3B8]">
{t.taglineLabel}
<input
type="text"
value={state.branding.tagline}
onChange={(e) =>
sendAction({
type: 'update_branding',
patch: { tagline: e.target.value }
})
}
className="mt-1 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#0A0C14] px-3 text-sm text-[#F8F6F0]"
/>
</label>
<label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#F8F6F0]">
<input
type="checkbox"
checked={state.branding.showPurpleFox}
onChange={(e) =>
sendAction({
type: 'update_branding',
patch: { showPurpleFox: e.target.checked }
})
}
className="h-4 w-4 accent-[#A855F7]"
/>
{t.showFoxLabel}
</label>
</section>

{/* team names add and remove controls */}
<section className="space-y-3 rounded-2xl border border-white/10 bg-[#12141F] p-4">
<h3 className="text-sm font-bold text-[#F8F6F0]">
{t.teamsTitle} ({state.teams.length}/6)
</h3>
<div className="space-y-2">
{state.teams.map((tm) => (
<div
key={tm.id}
className="flex items-center gap-2"
>
<span
className="h-3.5 w-3.5 shrink-0 rounded-sm"
style={{ backgroundColor: tm.color }}
/>
<input
type="text"
aria-label={tm.name}
value={tm.name}
onChange={(e) =>
sendAction({
type: 'rename_team',
teamId: tm.id,
name: e.target.value
})
}
className="min-h-[42px] flex-1 rounded-xl border border-white/15 bg-[#0A0C14] px-3 text-sm text-[#F8F6F0]"
/>
{state.teams.length > 2 && (
<button
type="button"
aria-label={`Remove ${tm.name}`}
onClick={() =>
sendAction({
type: 'remove_team',
teamId: tm.id
})
}
className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-red-400"
>
<Trash2 className="h-4 w-4" />
</button>
)}
</div>
))}
</div>
{state.teams.length < 6 && (
<div className="flex gap-2">
<input
type="text"
placeholder={t.addTeam}
value={teamInput}
onChange={(e) => setTeamInput(e.target.value)}
className="min-h-[44px] flex-1 rounded-xl border border-white/15 bg-[#0A0C14] px-3 text-sm text-[#F8F6F0]"
/>
<button
type="button"
onClick={() => {
sendAction({
type: 'add_team',
name: teamInput
});
setTeamInput('');
}}
className="min-h-[44px] rounded-xl bg-[#E6B85C] px-4 text-xs font-bold text-[#08090E]"
>
<Plus className="h-4 w-4" />
</button>
</div>
)}
</section>
</div>

<div className="space-y-5">
{/* round timer and shared timeline rules */}
<section className="space-y-4 rounded-2xl border border-white/10 bg-[#12141F] p-4">
<h3 className="text-sm font-bold text-[#F8F6F0]">
{t.rulesTitle}
</h3>

<div>
<div className="mb-1.5 text-xs text-[#94A3B8]">
{t.timerSeconds}
</div>
<div className="grid grid-cols-5 gap-1.5">
{[0, 15, 20, 25, 30].map((sec) => (
<button
key={sec}
type="button"
onClick={() =>
sendAction({
type: 'update_settings',
patch: { timerDuration: sec }
})
}
className={`min-h-[42px] rounded-lg border font-mono-num text-xs font-bold ${
state.settings.timerDuration === sec
? 'border-[#E6B85C] bg-[#E6B85C] text-[#08090E]'
: 'border-white/15 bg-[#0A0C14] text-[#CBD5E1]'
}`}
>
{sec === 0 ? 'OFF' : `${sec}s`}
</button>
))}
</div>
</div>

<div>
<div className="mb-1.5 text-xs text-[#94A3B8]">
{t.timelineMode}
</div>
<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
<button
type="button"
onClick={() =>
sendAction({
type: 'update_settings',
patch: { sharedTimeline: false }
})
}
className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold ${
!state.settings.sharedTimeline
? 'border-[#E6B85C] bg-[#E6B85C]/20 text-[#FDE68A]'
: 'border-white/15 bg-[#0A0C14] text-[#94A3B8]'
}`}
>
{t.freshTimeline}
</button>
<button
type="button"
onClick={() =>
sendAction({
type: 'update_settings',
patch: { sharedTimeline: true }
})
}
className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold ${
state.settings.sharedTimeline
? 'border-[#E6B85C] bg-[#E6B85C]/20 text-[#FDE68A]'
: 'border-white/15 bg-[#0A0C14] text-[#94A3B8]'
}`}
>
{t.sharedTimeline}
</button>
</div>
</div>

<div>
<div className="mb-1.5 text-xs text-[#94A3B8]">
{t.targetRounds}
</div>
<div className="grid grid-cols-4 gap-1.5">
{[3, 5, 8, 0].map((r) => (
<button
key={r}
type="button"
onClick={() =>
sendAction({
type: 'update_settings',
patch: { targetRounds: r }
})
}
className={`min-h-[42px] rounded-lg border font-mono-num text-xs font-bold ${
state.settings.targetRounds === r
? 'border-[#E6B85C] bg-[#E6B85C] text-[#08090E]'
: 'border-white/15 bg-[#0A0C14] text-[#CBD5E1]'
}`}
>
{r === 0 ? '∞' : r}
</button>
))}
</div>
</div>
</section>

{/* finish show and hard reset buttons */}
<section className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
<button
type="button"
onClick={() => sendAction({ type: 'finish_game' })}
className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#E6B85C]/50 bg-[#1B1E30] px-4 text-xs font-bold text-[#FDE68A]"
>
<Trophy className="h-4 w-4" />
{t.finishShow}
</button>
<button
type="button"
onClick={() => sendAction({ type: 'reset_game' })}
className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-red-500/40 bg-red-950/35 px-4 text-xs font-bold text-red-300"
>
<RotateCcw className="h-4 w-4" />
{t.resetGame}
</button>
</section>
</div>
</main>
)}
</div>
);
}

// huge contextual primary action buttons for thumb zone
// switches smoothly across lobby reveal win and loss
function PrimaryActionButtons({
state,
t,
nextBankTarget,
sendAction
}: {
state: GameState;
t: (typeof DICT)['uk'];
nextBankTarget: number;
sendAction: (action: GameAction) => void;
}) {
if (state.status === 'LOBBY' || state.status === 'GAME_OVER') {
return (
<button
type="button"
data-testid="host-start-btn"
onClick={() => sendAction({ type: 'start_game' })}
className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#E6B85C] px-5 text-base font-extrabold text-[#08090E] active:scale-[0.98]"
>
<Play className="h-5 w-5" />
{state.status === 'GAME_OVER' ? t.playAgain : t.startShow}
</button>
);
}

if (state.status === 'PAUSED') {
return (
<button
type="button"
onClick={() => sendAction({ type: 'resume_game' })}
className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#E6B85C] px-5 text-base font-extrabold text-[#08090E]"
>
<Play className="h-5 w-5" />
{t.resume}
</button>
);
}

if (state.phase === 'PLACING') {
const ready = state.selectedSlot !== null;
return (
<button
type="button"
data-testid="host-reveal-btn"
disabled={!ready}
onClick={() => sendAction({ type: 'reveal_year' })}
className="flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#E6B85C] px-5 text-base font-extrabold text-[#08090E] transition-all active:scale-[0.98] disabled:bg-white/10 disabled:text-[#64748B]"
>
<Check className="h-5 w-5" />
{t.checkYear}
</button>
);
}

if (state.phase === 'REVEALING') {
return (
<button
type="button"
disabled
className="flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl border border-[#E6B85C]/50 bg-[#1B1E30] px-5 font-mono-num text-base font-bold text-[#FDE68A]"
>
<Lock className="h-4 w-4" />
...
</button>
);
}

if (
state.phase === 'RESULT_WIN' &&
!state.revealResult?.autoBanked
) {
return (
<div className="grid grid-cols-2 gap-2.5">
<button
type="button"
data-testid="host-bank-btn"
onClick={() => sendAction({ type: 'bank_points' })}
className="flex min-h-[58px] flex-col items-center justify-center rounded-xl bg-emerald-500 px-3 py-2 text-[#052E16] active:scale-[0.98]"
>
<span className="inline-flex items-center gap-1 text-xs font-extrabold">
<ShieldCheck className="h-4 w-4" />
{t.bankSafe}
</span>
<span className="font-mono-num text-sm font-extrabold">
+{state.roundBank}
</span>
</button>

<button
type="button"
data-testid="host-risk-btn"
onClick={() => sendAction({ type: 'risk_next' })}
className="flex min-h-[58px] flex-col items-center justify-center rounded-xl bg-[#E6B85C] px-3 py-2 text-[#08090E] active:scale-[0.98]"
>
<span className="text-xs font-extrabold">
{t.riskNext}
</span>
<span className="font-mono-num text-sm font-extrabold">
→ {nextBankTarget}
</span>
</button>
</div>
);
}

return (
<button
type="button"
data-testid="host-next-team-btn"
onClick={() => sendAction({ type: 'next_team' })}
className="flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#A855F7] px-5 text-base font-extrabold text-white active:scale-[0.98]"
>
{t.nextTeam}
<ArrowRight className="h-5 w-5" />
</button>
);
}
