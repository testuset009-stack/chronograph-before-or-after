// core data models for chronograph tv game
// shared by server reducer and react views

export type Lang = 'uk' | 'en';

export type ThemeId = 'neon' | 'classic';

export type PackId =
| 'pop_nostalgia'
| 'history_science'
| 'all'
| 'custom_only';

export type GameStatus =
| 'LOBBY'
| 'PLAYING'
| 'PAUSED'
| 'GAME_OVER';

export type TurnPhase =
| 'PLACING'
| 'REVEALING'
| 'RESULT_WIN'
| 'RESULT_LOSS';

export type SoundCue =
| 'none'
| 'start'
| 'slot'
| 'odometer'
| 'win'
| 'jackpot'
| 'loss'
| 'bank'
| 'joker'
| 'tick'
| 'timeup';

export interface ChronoEvent {
id: string;
title_uk: string;
title_en: string;
year: number;
fact_uk: string;
fact_en: string;
category: 'pop_nostalgia' | 'history_science' | 'custom';
isCustom: boolean;
}

export interface TimelineCard {
event: ChronoEvent;
isAnchor: boolean;
justPlaced?: boolean;
placedCorrectly?: boolean;
}

export interface Team {
id: string;
name: string;
color: string;
score: number;
bestStreak: number;
jokers: {
margin: number;
freeze: number;
};
}

export interface BrandingConfig {
brandName: string;
tagline: string;
showPurpleFox: boolean;
}

export interface GameSettings {
lang: Lang;
theme: ThemeId;
pack: PackId;
timerDuration: number;
sharedTimeline: boolean;
prioritizeCustom: boolean;
targetRounds: number;
soundMuted: boolean;
}

export interface RevealResult {
card: ChronoEvent;
chosenSlot: number;
trueSlot: number;
isCorrect: boolean;
timedOut?: boolean;
minYear: number | null;
maxYear: number | null;
marginUsed: boolean;
odometerStartYear: number;
autoBanked: boolean;
awardedPoints: number;
burnedPoints: number;
}

export interface GameState {
version: number;
status: GameStatus;
phase: TurnPhase;
round: number;
turnCount: number;
teams: Team[];
activeTeamIdx: number;
soloRecord: number;
newRecordBroken: boolean;
timeline: TimelineCard[];
currentCard: ChronoEvent | null;
lastResolvedCard: ChronoEvent | null;
selectedSlot: number | null;
streak: number;
roundBank: number;
timer: number;
timerRunning: boolean;
timerFrozen: boolean;
marginActive: boolean;
usedIds: string[];
customCards: ChronoEvent[];
revealResult: RevealResult | null;
branding: BrandingConfig;
settings: GameSettings;
soundCue: SoundCue;
soundSeq: number;
}

export interface SlotBounds {
index: number;
minYear: number | null;
maxYear: number | null;
effectiveMin: number | null;
effectiveMax: number | null;
}

export type GameAction =
| { type: 'start_game' }
| { type: 'pause_game' }
| { type: 'resume_game' }
| { type: 'finish_game' }
| { type: 'reset_game' }
| { type: 'select_slot'; slot: number }
| { type: 'reveal_year' }
| { type: 'complete_reveal' }
| { type: 'bank_points' }
| { type: 'risk_next' }
| { type: 'next_team' }
| { type: 'toggle_timer' }
| { type: 'tick_timer' }
| { type: 'reset_timer' }
| { type: 'use_joker_margin' }
| { type: 'use_joker_freeze' }
| { type: 'adjust_score'; teamId: string; delta: number }
| { type: 'set_active_team'; index: number }
| { type: 'set_team_count'; count: number }
| { type: 'reset_solo_record' }
| { type: 'add_team'; name: string }
| { type: 'remove_team'; teamId: string }
| { type: 'rename_team'; teamId: string; name: string }
| {
type: 'add_custom_card';
year: number;
title: string;
fact: string;
}
| {
type: 'import_custom_cards';
rawText: string;
}
| { type: 'delete_custom_card'; id: string }
| { type: 'update_settings'; patch: Partial<GameSettings> }
| { type: 'update_branding'; patch: Partial<BrandingConfig> }
| { type: 'skip_card' };
