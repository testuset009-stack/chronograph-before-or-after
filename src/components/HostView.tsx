// smartphone host controller without boosters
// selector theme switcher and inline multi-team editor
import { useMemo, useState } from 'react';
import {
ArrowRight,
Check,
Crown,
Eye,
Lock,
Monitor,
Pause,
Pencil,
Play,
Plus,
RefreshCw,
RotateCcw,
Settings,
ShieldCheck,
Trash2,
Trophy,
Upload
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
import {
GameAction,
GameState,
PackId,
ThemeId
} from '../game/types';

interface HostViewProps {
state: GameState;
connected: boolean;
sendAction: (action: GameAction) => void;
hostIpInfo?: { ip: string; port: number } | null;
embedded?: boolean;
onBackToTv?: () => void;
}

type HostTab = 'live' | 'cards' | 'setup';

export function HostView({
state,
connected,
sendAction,
hostIpInfo,
embedded = false,
onBackToTv
}: HostViewProps) {
const t = DICT[state.settings.lang];
const isSolo = state.teams.length === 1;
const [tab, setTab] = useState<HostTab>('live');
const [editingTeams, setEditingTeams] = useState(false);

const [newYear, setNewYear] = useState('');
const [newTitle, setNewTitle] = useState('');
const [newFact, setNewFact] = useState('');
const [cardErr, setCardErr] = useState('');

const [bulkText, setBulkText] = useState('');
const [bulkMsg, setBulkMsg] = useState('');
const [bulkErr, setBulkErr] = useState('');

const [teamInput, setTeamInput] = useState('');

const activeTeam =
state.teams[state.activeTeamIdx] || state.teams[0];

const nextBankTarget =
BANK_LADDER[Math.min(MAX_CHAIN, state.streak + 1)] || 2000;

const tvStatusLabel =
state.status === 'LOBBY'
? t.statusLobby
: state.status === 'PLAYING'
? t.statusPlaying
: state.status === 'PAUSED'
? t.statusPaused
: t.statusOver;

const isLocalHost =
window.location.hostname === 'localhost' ||
window.location.hostname === '127.0.0.1';
const tvUrl =
isLocalHost &&
hostIpInfo &&
hostIpInfo.ip !== '127.0.0.1'
? `http://${hostIpInfo.ip}:${hostIpInfo.port}`
: window.location.origin;

const referenceCard = useMemo(() => {
if (state.lastResolvedCard) return state.lastResolvedCard;
const anchor = state.timeline.find((c) => c.isAnchor);
return anchor ? anchor.event : null;
}, [state.lastResolvedCard, state.timeline]);

const slotButtons = useMemo(() => {
const count = state.timeline.length + 1;
return Array.from({ length: count }, (_, idx) => {
const b = getSlotBounds(state.timeline, idx);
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
}, [state.timeline, t]);

const bulkPreviewCount = useMemo(() => {
if (!bulkText.trim()) return 0;
return parseBulkEvents(bulkText).length;
}, [bulkText]);

function onAddCustomCard(e: React.FormEvent): void {
e.preventDefault();
setCardErr('');
const yr = parseInt(newYear.trim(), 10);
if (Number.isNaN(yr) || yr < -3000 || yr > 2100) {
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
<div className="min-h-screen w-full bg-[#090D16] p-[10px] text-[#F1F5F9]">
<div
className={`mx-auto flex w-full flex-col pb-10 ${
embedded ? 'max-w-full' : 'max-w-[540px]'
}`}
>
{/* top network bar with debug return to tv */}
<div className="mb-2.5 flex items-center justify-between gap-2 rounded-lg border border-[#1E293B] bg-[#131C2E] px-3 py-2">
<div className="min-w-0 truncate text-xs text-[#94A3B8]">
<span>TV URL: </span>
<b className="font-mono-num text-[#38BDF8]">{tvUrl}</b>
</div>
<div className="flex shrink-0 items-center gap-1.5">
{onBackToTv && (
<button
type="button"
data-testid="host-back-to-tv-btn"
onClick={onBackToTv}
aria-label={t.backToTvDebug}
className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#38BDF8]/60 bg-[#0F172A] px-2.5 text-xs font-extrabold text-[#38BDF8] hover:bg-[#172554]"
>
<Monitor className="h-3.5 w-3.5" />
{t.backToTvDebug}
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
className="min-h-[34px] shrink-0 rounded-md border border-[#334155] bg-[#1E293B] px-2.5 text-xs font-extrabold text-[#F8FAFC] hover:border-[#38BDF8]"
>
LANG: {state.settings.lang.toUpperCase()}
</button>
</div>
</div>

{/* topBar host header */}
<header className="mb-3 rounded-lg border border-[#1E293B] bg-[#131C2E] p-3">
<div className="flex items-center justify-between gap-2">
<div className="min-w-0">
<div className="truncate text-[17px] font-extrabold leading-tight text-[#38BDF8]">
{t.hostPanel} · {t.gameTitle}
</div>
</div>
<div className="flex shrink-0 items-center gap-1.5">
<span
className={`h-2 w-2 rounded-full ${
connected ? 'bg-[#34D399]' : 'bg-[#A855F7]'
}`}
/>
<span className="whitespace-nowrap rounded-md bg-[#1D4ED8] px-2.5 py-1 font-mono-num text-xs font-extrabold text-white">
{t.round.toUpperCase()} {state.round}
</span>
</div>
</div>

{/* 3 crisp navigation buttons */}
<nav className="mt-2.5 grid grid-cols-3 gap-1.5">
<button
type="button"
onClick={() => setTab('live')}
className={`min-h-[42px] rounded-md border text-xs font-extrabold transition-colors ${
tab === 'live'
? 'border-[#38BDF8] bg-[#2563EB] text-white'
: 'border-[#1E293B] bg-[#090D16] text-[#94A3B8] hover:text-white'
}`}
>
{t.tabLive.toUpperCase()}
</button>
<button
type="button"
onClick={() => setTab('cards')}
className={`min-h-[42px] rounded-md border text-xs font-extrabold transition-colors ${
tab === 'cards'
? 'border-[#38BDF8] bg-[#2563EB] text-white'
: 'border-[#1E293B] bg-[#090D16] text-[#94A3B8] hover:text-white'
}`}
>
{t.tabCards.toUpperCase()} ({state.customCards.length})
</button>
<button
type="button"
onClick={() => setTab('setup')}
className={`inline-flex min-h-[42px] items-center justify-center gap-1 rounded-md border text-xs font-extrabold transition-colors ${
tab === 'setup'
? 'border-[#38BDF8] bg-[#2563EB] text-white'
: 'border-[#1E293B] bg-[#090D16] text-[#94A3B8] hover:text-white'
}`}
>
<Settings className="h-3.5 w-3.5" />
{t.tabSetup.toUpperCase()}
</button>
</nav>
</header>

{/* tab 1: live remote controls */}
{tab === 'live' && (
<div className="flex flex-col gap-3">
{/* statusCard */}
<section className="rounded-[10px] border border-[#1E293B] bg-[#131C2E] p-3">
<div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#94A3B8]">
<span>
{t.tvScreenLabel}:{' '}
<b className="text-[#34D399]">{tvStatusLabel}</b>
</span>
<span>
{t.roundBank}:{' '}
<b
data-testid="host-round-bank"
className="font-mono-num text-[#38BDF8]"
>
{state.roundBank}
</b>
</span>
<span>
{t.timer}:{' '}
<b className="font-mono-num text-[#F8FAFC]">
{state.settings.timerDuration > 0
? `${state.timer}s`
: '∞'}
</b>
</span>
</div>

{/* host-only secret answer summary panel */}
<div
data-testid="host-cheat-sheet"
className="rounded-md border border-[#1E293B] bg-[#090D16] p-3"
>
{state.status !== 'LOBBY' && state.currentCard ? (
<>
<div className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold text-[#38BDF8]">
<span className="inline-flex items-center gap-1">
<Eye className="h-3.5 w-3.5" />
{t.hostOnly.toUpperCase()}
</span>
<span className="font-mono-num text-[#94A3B8]">
{activeTeam.name} · {state.streak}/{MAX_CHAIN}
</span>
</div>
<div className="flex items-start justify-between gap-3">
<div className="text-[15px] font-extrabold leading-snug text-[#F8FAFC]">
{getCardTitle(
state.currentCard,
state.settings.lang
)}
</div>
<div
data-testid="host-real-year"
className="shrink-0 rounded-md bg-[#7C3AED] px-2.5 py-1 font-mono-num text-xl font-black text-white"
>
{state.currentCard.year}
</div>
</div>
{referenceCard && (
<div className="mt-2 text-xs text-[#94A3B8]">
{t.referencePoint}:{' '}
<b className="font-mono-num text-[#38BDF8]">
{referenceCard.year}
</b>{' '}
— {getCardTitle(referenceCard, state.settings.lang)}
</div>
)}
{getCardFact(
state.currentCard,
state.settings.lang
) && (
<p className="mt-2 border-t border-[#1E293B] pt-2 text-xs leading-relaxed text-[#CBD5E1]">
<b className="text-[#C4B5FD]">{t.hostFact}: </b>
{getCardFact(
state.currentCard,
state.settings.lang
)}
</p>
)}
</>
) : (
<div className="text-sm font-bold text-[#94A3B8]">
{t.readyToStart}
</div>
)}
</div>

{/* statusSubRow: tv sound, theme selector, and pause */}
<div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
<div className="flex flex-wrap items-center gap-2">
<button
type="button"
onClick={() =>
sendAction({
type: 'update_settings',
patch: { soundMuted: !state.settings.soundMuted }
})
}
className="min-h-[38px] rounded-md border border-[#334155] bg-[#1E293B] px-3 text-xs font-extrabold text-[#F8FAFC]"
>
{state.settings.soundMuted
? t.tvSoundOff
: t.tvSoundOn}
</button>

<select
aria-label={t.themeTitle}
data-testid="host-theme-select"
value={state.settings.theme}
onChange={(e) =>
sendAction({
type: 'update_settings',
patch: { theme: e.target.value as ThemeId }
})
}
className="min-h-[38px] rounded-md border border-[#A855F7]/60 bg-[#1B1230] px-2.5 text-xs font-extrabold text-[#F1F5F9]"
>
<option value="neon">{t.themeNeon}</option>
<option value="steampunk">{t.themeSteampunk}</option>
<option value="classic">{t.themeClassic}</option>
</select>
</div>

{(state.status === 'PLAYING' ||
state.status === 'PAUSED') && (
<button
type="button"
onClick={() =>
sendAction({
type:
state.status === 'PAUSED'
? 'resume_game'
: 'pause_game'
})
}
className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md border px-3 text-xs font-extrabold ${
state.status === 'PAUSED'
? 'border-[#34D399] bg-[#065F46] text-white'
: 'border-[#334155] bg-[#1E293B] text-[#F8FAFC]'
}`}
>
{state.status === 'PAUSED' ? (
<Play className="h-3.5 w-3.5" />
) : (
<Pause className="h-3.5 w-3.5" />
)}
{state.status === 'PAUSED' ? t.resume : t.pauseShow}
</button>
)}
</div>
</section>

{/* timeout or miss banner directly visible to host */}
{state.status === 'PLAYING' &&
state.phase === 'RESULT_LOSS' &&
state.revealResult && (
<div
data-testid="host-loss-banner"
className="rounded-lg border-2 border-[#F43F5E] bg-[#4C0519] px-3.5 py-2.5 text-sm font-extrabold text-[#FFE4E6]"
>
{state.revealResult.timedOut
? t.timeOutTitle
: t.missTitle}{' '}
· {t.bankBurned}
</div>
)}

{/* slot selector section during placing */}
{state.status === 'PLAYING' &&
state.phase === 'PLACING' && (
<section>
<div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 px-0.5 text-[12px] font-extrabold tracking-wide text-[#94A3B8]">
<span>{t.selectSlotHint.toUpperCase()}</span>
<span className="text-[11px] font-bold text-[#38BDF8]">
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
className={`flex min-h-[54px] items-center justify-between rounded-[10px] border-2 px-4 py-3 font-extrabold transition-all active:scale-[0.98] ${
selected
? 'border-[#38BDF8] bg-[#172554] text-white shadow-[0_0_0_2px_rgba(56,189,248,0.3)]'
: 'border-[#1E293B] bg-[#131C2E] text-[#F1F5F9] hover:border-[#38BDF8]/60'
}`}
>
<span className="font-mono-num text-sm text-[#38BDF8]">
{t.slot} {sb.idx + 1}
</span>
<span className="font-mono-num text-sm">
{sb.rangeLabel}
</span>
</button>
);
})}
</div>
</section>
)}

{/* primary round flow action dock */}
<div className="sticky bottom-2 z-20 rounded-xl border border-[#1E293B] bg-[#090D16]/95 p-2 shadow-2xl">
<PrimaryActionButtons
state={state}
t={t}
nextBankTarget={nextBankTarget}
sendAction={sendAction}
/>
</div>

{/* simplified timer & swap controls without boosters */}
{state.status === 'PLAYING' && (
<section className="grid grid-cols-2 gap-2">
<button
type="button"
disabled={
state.phase !== 'PLACING' ||
state.settings.timerDuration === 0
}
onClick={() => sendAction({ type: 'toggle_timer' })}
className="flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#334155] bg-[#131C2E] px-3 text-xs font-extrabold text-[#F8FAFC] disabled:opacity-40"
>
{state.timerRunning ? (
<Pause className="h-4 w-4 text-[#A855F7]" />
) : (
<Play className="h-4 w-4 text-[#34D399]" />
)}
{state.timerRunning ? t.pauseTimer : t.startTimer}
</button>

<button
type="button"
disabled={state.phase !== 'PLACING'}
onClick={() => sendAction({ type: 'skip_card' })}
className="flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#334155] bg-[#131C2E] px-3 text-xs font-extrabold text-[#F8FAFC] disabled:opacity-40"
>
<RefreshCw className="h-4 w-4 text-[#38BDF8]" />
{t.skipCard}
</button>
</section>
)}

{/* teams, inline editing, and quick score controls */}
<section className="rounded-[10px] border border-[#1E293B] bg-[#131C2E] p-3">
<div className="mb-2 flex items-center justify-between gap-2 text-[12px] font-extrabold tracking-wide text-[#94A3B8]">
<span>
{isSolo
? t.soloModeTag.toUpperCase()
: `${t.teamsTitle.toUpperCase()} (${state.teams.length}/6)`}
</span>
<div className="flex items-center gap-2">
{isSolo && (
<span
data-testid="host-solo-record"
className="inline-flex items-center gap-1 font-mono-num text-[#F472B6]"
>
<Crown className="h-3.5 w-3.5" />
{t.soloRecordLabel}: {state.soloRecord}
</span>
)}
<button
type="button"
data-testid="host-edit-teams-toggle"
onClick={() => setEditingTeams((v) => !v)}
className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-extrabold ${
editingTeams
? 'border-[#34D399] bg-[#065F46] text-white'
: 'border-[#334155] bg-[#1E293B] text-[#38BDF8]'
}`}
>
<Pencil className="h-3 w-3" />
{editingTeams ? t.doneEditing : t.editTeams}
</button>
</div>
</div>

{editingTeams ? (
<div className="space-y-2.5">
<div className="grid grid-cols-6 gap-1.5">
{[1, 2, 3, 4, 5, 6].map((cnt) => (
<button
key={cnt}
type="button"
data-testid={`host-live-team-count-${cnt}`}
onClick={() =>
sendAction({
type: 'set_team_count',
count: cnt
})
}
className={`min-h-[38px] rounded-lg border font-mono-num text-xs font-extrabold ${
state.teams.length === cnt
? cnt === 1
? 'border-[#EC4899] bg-[#3B0A45] text-[#F9A8D4]'
: 'border-[#38BDF8] bg-[#2563EB] text-white'
: 'border-[#334155] bg-[#090D16] text-[#CBD5E1]'
}`}
>
{cnt === 1 ? '1★' : cnt}
</button>
))}
</div>

{state.teams.map((tm) => (
<div key={tm.id} className="flex items-center gap-2">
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
className="min-h-[40px] flex-1 rounded-lg border border-[#334155] bg-[#090D16] px-3 text-sm text-[#F8FAFC]"
/>
{state.teams.length > 1 && (
<button
type="button"
aria-label={`Remove ${tm.name}`}
onClick={() =>
sendAction({
type: 'remove_team',
teamId: tm.id
})
}
className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#334155] text-[#FDA4AF]"
>
<Trash2 className="h-4 w-4" />
</button>
)}
</div>
))}

{state.teams.length < 6 && (
<div className="flex gap-2">
<input
type="text"
placeholder={t.addTeam}
value={teamInput}
onChange={(e) => setTeamInput(e.target.value)}
className="min-h-[42px] flex-1 rounded-lg border border-[#334155] bg-[#090D16] px-3 text-sm text-[#F8FAFC]"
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
className="min-h-[42px] rounded-lg bg-[#059669] px-4 text-white"
>
<Plus className="h-4 w-4" />
</button>
</div>
)}
</div>
) : (
<div className="space-y-2">
{state.teams.map((tm, idx) => {
const isCurrent = idx === state.activeTeamIdx;
return (
<div
key={tm.id}
className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
isCurrent
? 'border-[#38BDF8] bg-[#172554]'
: 'border-[#1E293B] bg-[#090D16]'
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
className="h-3 w-3 shrink-0 rounded-sm"
style={{ backgroundColor: tm.color }}
/>
<span className="truncate text-sm font-extrabold">
{tm.name}
</span>
<span className="ml-auto font-mono-num text-lg font-black text-[#38BDF8]">
{tm.score}
</span>
</button>
<div className="flex shrink-0 items-center gap-1">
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
className="flex h-10 w-10 items-center justify-center rounded-md border border-[#334155] bg-[#1E293B] font-mono-num text-xs font-extrabold text-[#FDA4AF]"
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
className="flex h-10 w-10 items-center justify-center rounded-md border border-[#334155] bg-[#1E293B] font-mono-num text-xs font-extrabold text-[#34D399]"
>
+50
</button>
</div>
</div>
);
})}
</div>
)}
</section>
</div>
)}

{/* tab 2: packs quick custom card editor and bulk import */}
{tab === 'cards' && (
<div className="flex flex-col gap-3">
<section className="space-y-3 rounded-[10px] border border-[#1E293B] bg-[#131C2E] p-3">
<label className="block text-xs font-extrabold text-[#94A3B8]">
{t.packLabel.toUpperCase()}
<select
value={state.settings.pack}
onChange={(e) =>
sendAction({
type: 'update_settings',
patch: { pack: e.target.value as PackId }
})
}
className="mt-1.5 min-h-[46px] w-full rounded-lg border border-[#334155] bg-[#090D16] px-3 text-sm font-bold text-[#F8FAFC]"
>
<option value="all">{t.packAll}</option>
<option value="pop_nostalgia">{t.packPop}</option>
<option value="history_science">
{t.packHistory}
</option>
<option value="custom_only">{t.packCustom}</option>
</select>
</label>

<label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#1E293B] bg-[#090D16] p-3">
<input
type="checkbox"
checked={state.settings.prioritizeCustom}
onChange={(e) =>
sendAction({
type: 'update_settings',
patch: { prioritizeCustom: e.target.checked }
})
}
className="mt-1 h-4 w-4 accent-[#38BDF8]"
/>
<div>
<div className="text-sm font-bold text-[#F8FAFC]">
{t.prioritizeCustom}
</div>
<div className="text-xs text-[#94A3B8]">
{t.prioritizeCustomHint}
</div>
</div>
</label>
</section>

<form
onSubmit={onAddCustomCard}
className="space-y-2.5 rounded-[10px] border border-[#1E293B] bg-[#131C2E] p-3"
>
<div className="text-xs font-extrabold text-[#38BDF8]">
{t.quickAddTitle.toUpperCase()}
</div>
<div className="grid grid-cols-[104px_1fr] gap-2">
<input
type="number"
aria-label={t.yearPlaceholder}
placeholder={t.yearPlaceholder}
value={newYear}
onChange={(e) => setNewYear(e.target.value)}
className="min-h-[46px] rounded-lg border border-[#334155] bg-[#090D16] px-3 font-mono-num text-sm text-[#F8FAFC]"
/>
<input
type="text"
aria-label={t.eventPlaceholder}
placeholder={t.eventPlaceholder}
value={newTitle}
onChange={(e) => setNewTitle(e.target.value)}
className="min-h-[46px] rounded-lg border border-[#334155] bg-[#090D16] px-3 text-sm text-[#F8FAFC]"
/>
</div>
<input
type="text"
aria-label={t.factPlaceholder}
placeholder={t.factPlaceholder}
value={newFact}
onChange={(e) => setNewFact(e.target.value)}
className="min-h-[46px] w-full rounded-lg border border-[#334155] bg-[#090D16] px-3 text-sm text-[#F8FAFC]"
/>
{cardErr && (
<div className="text-xs font-bold text-[#FDA4AF]">
{cardErr}
</div>
)}
<button
type="submit"
className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#059669] px-4 text-sm font-extrabold text-white"
>
<Plus className="h-4 w-4" />
{t.addCard}
</button>
</form>

<section className="space-y-2.5 rounded-[10px] border border-[#1E293B] bg-[#131C2E] p-3">
<div className="text-xs font-extrabold text-[#38BDF8]">
{t.bulkImportTitle.toUpperCase()}
</div>
<p className="text-xs text-[#94A3B8]">
{t.bulkImportHint}
</p>
<textarea
rows={4}
aria-label={t.bulkImportTitle}
placeholder={
'2018 | Відкриття першого офісу | У Львові\n2019 | Перший поцілунок Андрія та Олени | На набережній'
}
value={bulkText}
onChange={(e) => setBulkText(e.target.value)}
className="w-full rounded-lg border border-[#334155] bg-[#090D16] p-3 font-mono-num text-xs text-[#F8FAFC]"
/>
{bulkErr && (
<div className="text-xs font-bold text-[#FDA4AF]">
{bulkErr}
</div>
)}
{bulkMsg && (
<div className="text-xs font-bold text-[#34D399]">
{bulkMsg}
</div>
)}
<button
type="button"
onClick={onBulkImport}
className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-extrabold text-white"
>
<Upload className="h-4 w-4" />
{t.importBtn}
{bulkPreviewCount > 0 ? ` (${bulkPreviewCount})` : ''}
</button>
</section>

<section className="space-y-2 rounded-[10px] border border-[#1E293B] bg-[#131C2E] p-3">
<div className="flex items-center justify-between">
<span className="text-xs font-extrabold text-[#94A3B8]">
{t.customCardsList.toUpperCase()}
</span>
<span className="font-mono-num text-xs font-extrabold text-[#38BDF8]">
{state.customCards.length}
</span>
</div>
{state.customCards.length === 0 ? (
<p className="py-2 text-xs text-[#94A3B8]">
{t.noCustomCards}
</p>
) : (
<div className="max-h-64 space-y-2 overflow-y-auto">
{state.customCards.map((c) => (
<div
key={c.id}
className="flex items-center justify-between gap-2 rounded-lg border border-[#1E293B] bg-[#090D16] px-3 py-2"
>
<div className="min-w-0">
<div className="flex items-center gap-2">
<span className="font-mono-num text-sm font-extrabold text-[#C4B5FD]">
{c.year}
</span>
<span className="truncate text-sm font-bold">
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
className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#FDA4AF]"
>
<Trash2 className="h-4 w-4" />
</button>
</div>
))}
</div>
)}
</section>
</div>
)}

{/* tab 3: theme selector, branding, teams, rules, reset */}
{tab === 'setup' && (
<div className="flex flex-col gap-3">
{/* native select theme switcher */}
<section className="space-y-2 rounded-[10px] border border-[#1E293B] bg-[#131C2E] p-3">
<label className="block text-xs font-extrabold text-[#38BDF8]">
{t.themeTitle.toUpperCase()}
<select
data-testid="host-setup-theme-select"
value={state.settings.theme}
onChange={(e) =>
sendAction({
type: 'update_settings',
patch: { theme: e.target.value as ThemeId }
})
}
className="mt-1.5 min-h-[46px] w-full rounded-lg border border-[#A855F7]/60 bg-[#090D16] px-3 text-sm font-extrabold text-[#F8FAFC]"
>
<option value="neon">{t.themeNeon}</option>
<option value="steampunk">{t.themeSteampunk}</option>
<option value="classic">{t.themeClassic}</option>
</select>
</label>
</section>

<section className="space-y-2.5 rounded-[10px] border border-[#1E293B] bg-[#131C2E] p-3">
<div className="text-xs font-extrabold text-[#38BDF8]">
{t.brandingTitle.toUpperCase()}
</div>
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
className="mt-1 min-h-[44px] w-full rounded-lg border border-[#334155] bg-[#090D16] px-3 text-sm text-[#F8FAFC]"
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
className="mt-1 min-h-[44px] w-full rounded-lg border border-[#334155] bg-[#090D16] px-3 text-sm text-[#F8FAFC]"
/>
</label>
<label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold">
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

<section className="space-y-2.5 rounded-[10px] border border-[#1E293B] bg-[#131C2E] p-3">
<div className="flex items-center justify-between">
<span className="text-xs font-extrabold text-[#38BDF8]">
{t.teamsTitle.toUpperCase()} ({state.teams.length}/6)
</span>
<span className="text-[11px] text-[#94A3B8]">
{t.teamsModeHint}
</span>
</div>

{/* quick 1-6 team count bar (1 = solo vs record) */}
<div className="grid grid-cols-6 gap-1.5">
{[1, 2, 3, 4, 5, 6].map((cnt) => (
<button
key={cnt}
type="button"
data-testid={`host-team-count-${cnt}`}
onClick={() =>
sendAction({
type: 'set_team_count',
count: cnt
})
}
className={`min-h-[40px] rounded-lg border font-mono-num text-xs font-extrabold ${
state.teams.length === cnt
? cnt === 1
? 'border-[#EC4899] bg-[#3B0A45] text-[#F9A8D4]'
: 'border-[#38BDF8] bg-[#2563EB] text-white'
: 'border-[#334155] bg-[#090D16] text-[#CBD5E1]'
}`}
>
{cnt === 1 ? '1★' : cnt}
</button>
))}
</div>

{isSolo && (
<div className="flex items-center justify-between rounded-lg border border-[#EC4899]/50 bg-[#1B0930] px-3 py-2 text-xs">
<span className="inline-flex items-center gap-1.5 font-extrabold text-[#F9A8D4]">
<Crown className="h-4 w-4" />
{t.soloModeTag} · {t.soloRecordLabel}:{' '}
<b className="font-mono-num text-white">
{state.soloRecord}
</b>
</span>
{state.soloRecord > 0 && (
<button
type="button"
onClick={() =>
sendAction({ type: 'reset_solo_record' })
}
className="rounded border border-[#F43F5E]/60 px-2 py-1 text-[11px] font-bold text-[#FDA4AF]"
>
{t.resetRecord}
</button>
)}
</div>
)}

<div className="space-y-2">
{state.teams.map((tm) => (
<div key={tm.id} className="flex items-center gap-2">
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
className="min-h-[42px] flex-1 rounded-lg border border-[#334155] bg-[#090D16] px-3 text-sm text-[#F8FAFC]"
/>
{state.teams.length > 1 && (
<button
type="button"
aria-label={`Remove ${tm.name}`}
onClick={() =>
sendAction({
type: 'remove_team',
teamId: tm.id
})
}
className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#334155] text-[#FDA4AF]"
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
className="min-h-[44px] flex-1 rounded-lg border border-[#334155] bg-[#090D16] px-3 text-sm text-[#F8FAFC]"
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
className="min-h-[44px] rounded-lg bg-[#059669] px-4 text-white"
>
<Plus className="h-4 w-4" />
</button>
</div>
)}
</section>

<section className="space-y-3 rounded-[10px] border border-[#1E293B] bg-[#131C2E] p-3">
<div className="text-xs font-extrabold text-[#38BDF8]">
{t.rulesTitle.toUpperCase()}
</div>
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
className={`min-h-[42px] rounded-lg border font-mono-num text-xs font-extrabold ${
state.settings.timerDuration === sec
? 'border-[#38BDF8] bg-[#2563EB] text-white'
: 'border-[#334155] bg-[#090D16] text-[#CBD5E1]'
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
<div className="grid grid-cols-2 gap-2">
<button
type="button"
onClick={() =>
sendAction({
type: 'update_settings',
patch: { sharedTimeline: false }
})
}
className={`min-h-[44px] rounded-lg border px-2.5 text-xs font-bold ${
!state.settings.sharedTimeline
? 'border-[#38BDF8] bg-[#172554] text-white'
: 'border-[#334155] bg-[#090D16] text-[#94A3B8]'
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
className={`min-h-[44px] rounded-lg border px-2.5 text-xs font-bold ${
state.settings.sharedTimeline
? 'border-[#38BDF8] bg-[#172554] text-white'
: 'border-[#334155] bg-[#090D16] text-[#94A3B8]'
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
className={`min-h-[42px] rounded-lg border font-mono-num text-xs font-extrabold ${
state.settings.targetRounds === r
? 'border-[#38BDF8] bg-[#2563EB] text-white'
: 'border-[#334155] bg-[#090D16] text-[#CBD5E1]'
}`}
>
{r === 0 ? '∞' : r}
</button>
))}
</div>
</div>
</section>

<div className="grid grid-cols-2 gap-2">
<button
type="button"
onClick={() => sendAction({ type: 'finish_game' })}
className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-3 text-xs font-extrabold text-white"
>
<Trophy className="h-4 w-4" />
{t.finishShow}
</button>
<button
type="button"
onClick={() => sendAction({ type: 'reset_game' })}
className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg bg-[#DC2626] px-3 text-xs font-extrabold text-white"
>
<RotateCcw className="h-4 w-4" />
{t.resetGame}
</button>
</div>
</div>
)}
</div>
</div>
);
}

// high-contrast primary flow button bar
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
className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-lg bg-[#059669] px-5 text-base font-black text-white active:scale-[0.98]"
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
className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-lg bg-[#059669] px-5 text-base font-black text-white"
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
className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-lg bg-[#059669] px-5 text-base font-black text-white transition-all active:scale-[0.98] disabled:bg-[#1E293B] disabled:text-[#64748B]"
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
className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-lg border border-[#38BDF8]/50 bg-[#172554] px-5 font-mono-num text-base font-extrabold text-[#7DD3FC]"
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
<div className="grid grid-cols-2 gap-2">
<button
type="button"
data-testid="host-bank-btn"
onClick={() => sendAction({ type: 'bank_points' })}
className="flex min-h-[56px] flex-col items-center justify-center rounded-lg bg-[#059669] px-3 py-2 text-white active:scale-[0.98]"
>
<span className="inline-flex items-center gap-1 text-xs font-extrabold">
<ShieldCheck className="h-4 w-4" />
{t.bankSafe}
</span>
<span className="font-mono-num text-sm font-black">
+{state.roundBank}
</span>
</button>

<button
type="button"
data-testid="host-risk-btn"
onClick={() => sendAction({ type: 'risk_next' })}
className="flex min-h-[56px] flex-col items-center justify-center rounded-lg bg-[#7C3AED] px-3 py-2 text-white active:scale-[0.98]"
>
<span className="text-xs font-extrabold">
{t.riskNext}
</span>
<span className="font-mono-num text-sm font-black">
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
className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-5 text-base font-black text-white active:scale-[0.98]"
>
{state.teams.length === 1 ? t.nextRound : t.nextTeam}
<ArrowRight className="h-5 w-5" />
</button>
);
}
