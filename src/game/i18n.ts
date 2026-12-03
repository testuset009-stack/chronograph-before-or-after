// uk and en text strings for tv and host ui
// keeps both screens synced on language switch
import { Lang } from './types';

export interface Dict {
gameTitle: string;
gameSubtitle: string;
startShow: string;
resume: string;
restart: string;
backToLobby: string;
paused: string;
gameOver: string;
playAgain: string;
round: string;
roundBank: string;
totalScore: string;
safeBanked: string;
hostPanel: string;
studioSplit: string;
tvScreen: string;
before: string;
after: string;
slot: string;
targetCorridor: string;
marginActiveLabel: string;
frozenLabel: string;
checkYear: string;
bankSafe: string;
riskNext: string;
nextTeam: string;
jackpotTitle: string;
jackpotSub: string;
hitTitle: string;
missTitle: string;
bankBurned: string;
truePlace: string;
hostOnly: string;
realYear: string;
hostFact: string;
selectSlotHint: string;
jokerMargin: string;
jokerFreeze: string;
timer: string;
startTimer: string;
pauseTimer: string;
skipCard: string;
tabLive: string;
tabCards: string;
tabSetup: string;
packLabel: string;
packPop: string;
packHistory: string;
packAll: string;
packCustom: string;
prioritizeCustom: string;
prioritizeCustomHint: string;
quickAddTitle: string;
yearPlaceholder: string;
eventPlaceholder: string;
factPlaceholder: string;
addCard: string;
bulkImportTitle: string;
bulkImportHint: string;
importBtn: string;
importedCount: string;
customCardsList: string;
noCustomCards: string;
brandingTitle: string;
brandNameLabel: string;
taglineLabel: string;
showFoxLabel: string;
teamsTitle: string;
addTeam: string;
rulesTitle: string;
timerSeconds: string;
timelineMode: string;
freshTimeline: string;
sharedTimeline: string;
targetRounds: string;
finishShow: string;
resetGame: string;
activeTurn: string;
winner: string;
bestStreak: string;
pts: string;
connectHost: string;
controlsHint: string;
soundOn: string;
soundOff: string;
customTag: string;
anchorTag: string;
mysteryHint: string;
errEmptyCard: string;
errBadYear: string;
errNoImportLines: string;
timeOutTitle: string;
enableSound: string;
soundReady: string;
fullscreen: string;
exitFullscreen: string;
waitingForHost: string;
earlyAnswerHint: string;
pauseShow: string;
referencePoint: string;
tvScreenLabel: string;
tvSoundOn: string;
tvSoundOff: string;
statusLobby: string;
statusPlaying: string;
statusPaused: string;
statusOver: string;
themeTitle: string;
themeNeon: string;
themeClassic: string;
soloModeTag: string;
soloRecordLabel: string;
newRecordBanner: string;
nextRound: string;
resetRecord: string;
backToTvDebug: string;
teamsModeHint: string;
}

export const DICT: Record<Lang, Dict> = {
uk: {
gameTitle: 'Хронограф',
gameSubtitle: 'До чи Після?',
startShow: 'Почати шоу',
resume: 'Продовжити',
restart: 'Почати заново',
backToLobby: 'На головний екран',
paused: 'Пауза',
gameOver: 'Фінал шоу',
playAgain: 'Зіграти ще раз',
round: 'Раунд',
roundBank: 'Банк раунду',
totalScore: 'Рахунок',
safeBanked: 'У сейфі',
hostPanel: 'Пульт ведучого',
studioSplit: 'Режим студії (ТВ + Пульт)',
tvScreen: 'Екран ТВ',
before: 'До',
after: 'Після',
slot: 'Слот',
targetCorridor: 'Цільовий коридор',
marginActiveLabel: 'Джокер ±3 роки активний',
frozenLabel: 'ЧАС ЗАМОРОЖЕНО',
checkYear: 'Перевірити рік',
bankSafe: 'Забрати в сейф',
riskNext: 'Ризикнути далі',
nextTeam: 'Наступна команда',
jackpotTitle: 'Ідеальна серія 5 із 5!',
jackpotSub: '+2000 автоматично в сейф',
hitTitle: 'Точно в ціль!',
missTitle: 'Промах!',
bankBurned: 'Банк раунду згорів',
truePlace: 'Справжнє місце на стрічці',
hostOnly: 'Тільки для ведучого',
realYear: 'Точний рік',
hostFact: 'Цікавий факт у мікрофон',
selectSlotHint: 'Оберіть слот, який назвала команда',
jokerMargin: 'Похибка ±3 р.',
jokerFreeze: 'Заморозка',
timer: 'Таймер',
startTimer: 'Старт',
pauseTimer: 'Пауза',
skipCard: 'Замінити картку',
tabLive: 'Пульт',
tabCards: 'Картки',
tabSetup: 'Шоу',
packLabel: 'Ігровий пакет',
packPop: 'Україна та Світ: Поп-культура (1990–2026)',
packHistory: 'Великі відкриття та Історія',
packAll: 'Усі пакети разом',
packCustom: 'Тільки власні події',
prioritizeCustom: 'Пріоритет власних подій',
prioritizeCustomHint: 'Підмішувати особисті картки в кожен раунд поміж світовими',
quickAddTitle: 'Швидко додати свою подію',
yearPlaceholder: 'Рік (напр. 2019)',
eventPlaceholder: 'Подія (напр. Перший поцілунок Андрія та Олени)',
factPlaceholder: 'Коментар ведучому (необов’язково)',
addCard: 'Додати картку',
bulkImportTitle: 'Масовий імпорт (Google Таблиці / Форми)',
bulkImportHint: 'Вставте рядки формату: 2018 | Подія | Коментар (або через кому / табуляцію)',
importBtn: 'Імпортувати в гру',
importedCount: 'Імпортовано карток',
customCardsList: 'Ваші власні події',
noCustomCards: 'Поки немає власних подій. Додайте першу вище!',
brandingTitle: 'Брендинг та локація',
brandNameLabel: 'Назва студії / закладу',
taglineLabel: 'Підзаголовок на ТВ',
showFoxLabel: 'Емблема Purple Fox Studio',
teamsTitle: 'Команди',
addTeam: 'Додати команду',
rulesTitle: 'Правила гри',
timerSeconds: 'Таймер на хід (сек)',
timelineMode: 'Режим стрічки часу',
freshTimeline: 'Нова стрічка кожному ходу',
sharedTimeline: 'Спільна стрічка для всіх команд',
targetRounds: 'Кількість раундів',
finishShow: 'Завершити шоу (Подіум)',
resetGame: 'Скинути гру',
activeTurn: 'Зараз ходить',
winner: 'Переможець',
bestStreak: 'Найкраща серія',
pts: 'очок',
connectHost: 'Пульт ведучого на смартфоні',
controlsHint: 'Enter / Пробіл — Старт · Esc — Пауза · M — Звук',
soundOn: 'Звук увімкнено',
soundOff: 'Звук вимкнено',
customTag: 'Власна подія',
anchorTag: 'Опорна дата',
mysteryHint: 'Коли це сталося? Оберіть слот на стрічці часу',
errEmptyCard: 'Введіть назву події',
errBadYear: 'Введіть коректний рік (-3000..2100)',
errNoImportLines: 'Не знайдено коректних рядків формату «Рік | Подія»',
timeOutTitle: 'Час вийшов!',
enableSound: 'Увімкнути звук',
soundReady: 'Звук активовано',
fullscreen: 'На весь екран',
exitFullscreen: 'Вийти з повного екрана',
waitingForHost: 'Керування грою — з пульта ведучого',
earlyAnswerHint: 'Можна відповідати достроково до завершення таймера',
pauseShow: 'Пауза шоу',
referencePoint: 'Точка відліку',
tvScreenLabel: 'ЕКРАН ТВ',
tvSoundOn: '🔊 ЗВУК ТВ: ВКЛ',
tvSoundOff: '🔇 ЗВУК ТВ: ВИКЛ',
statusLobby: 'ОЧІКУВАННЯ',
statusPlaying: 'ЕФІР',
statusPaused: 'ПАУЗА',
statusOver: 'ФІНАЛ',
themeTitle: 'Тема оформлення ТВ',
themeNeon: 'Неоновий Хронограф',
themeClassic: 'Класика ТВ',
soloModeTag: 'Соло проти рекорду',
soloRecordLabel: 'Рекорд',
newRecordBanner: 'Новий рекорд!',
nextRound: 'Наступний раунд',
resetRecord: 'Скинути рекорд',
backToTvDebug: 'На екран ТВ',
teamsModeHint: '1 команда — гра на рекорд · 2–6 — по черзі'
},
en: {
gameTitle: 'Chronograph',
gameSubtitle: 'Before or After?',
startShow: 'Start Show',
resume: 'Resume',
restart: 'Restart',
backToLobby: 'Title Screen',
paused: 'Paused',
gameOver: 'Show Finale',
playAgain: 'Play Again',
round: 'Round',
roundBank: 'Round Bank',
totalScore: 'Score',
safeBanked: 'In Safe',
hostPanel: 'Host Controller',
studioSplit: 'Studio Mode (TV + Host)',
tvScreen: 'TV Screen',
before: 'Before',
after: 'After',
slot: 'Slot',
targetCorridor: 'Target Corridor',
marginActiveLabel: '±3 Years Margin Active',
frozenLabel: 'TIMER FROZEN',
checkYear: 'Reveal Year',
bankSafe: 'Bank to Safe',
riskNext: 'Risk Next Card',
nextTeam: 'Next Team',
jackpotTitle: 'Perfect 5-in-a-Row!',
jackpotSub: '+2000 locked in Safe',
hitTitle: 'Spot On!',
missTitle: 'Missed Corridor!',
bankBurned: 'Round Bank burned to 0',
truePlace: 'True chronological spot',
hostOnly: 'Host Only',
realYear: 'Exact Year',
hostFact: 'Fun fact for the mic',
selectSlotHint: 'Tap the slot called by the team',
jokerMargin: '±3 Yr Margin',
jokerFreeze: 'Freeze Timer',
timer: 'Timer',
startTimer: 'Start',
pauseTimer: 'Pause',
skipCard: 'Swap Card',
tabLive: 'Live',
tabCards: 'Cards',
tabSetup: 'Setup',
packLabel: 'Event Deck',
packPop: 'Ukraine & World: Pop Culture (1990–2026)',
packHistory: 'Great Discoveries & History',
packAll: 'All Built-in Packs',
packCustom: 'Custom Events Only',
prioritizeCustom: 'Prioritize Custom Events',
prioritizeCustomHint: 'Mix personal/company events into every round alongside world history',
quickAddTitle: 'Quick Add Custom Event',
yearPlaceholder: 'Year (e.g. 2019)',
eventPlaceholder: 'Event (e.g. First office opening)',
factPlaceholder: 'Host note (optional)',
addCard: 'Add Card',
bulkImportTitle: 'Bulk Import (Google Sheets / Forms)',
bulkImportHint: 'Paste lines like: 2018 | Event Title | Host Note (supports CSV & TSV)',
importBtn: 'Import Events',
importedCount: 'Imported cards',
customCardsList: 'Your Custom Events',
noCustomCards: 'No custom events yet. Add your first one above!',
brandingTitle: 'Branding & Venue',
brandNameLabel: 'Studio / Venue Name',
taglineLabel: 'TV Subtitle',
showFoxLabel: 'Purple Fox Studio Emblem',
teamsTitle: 'Teams',
addTeam: 'Add Team',
rulesTitle: 'Show Rules',
timerSeconds: 'Turn Timer (sec)',
timelineMode: 'Timeline Mode',
freshTimeline: 'Fresh timeline each turn',
sharedTimeline: 'Shared timeline for all teams',
targetRounds: 'Target Rounds',
finishShow: 'Finish Show (Podium)',
resetGame: 'Reset Game',
activeTurn: 'Active Team',
winner: 'Champion',
bestStreak: 'Best Streak',
pts: 'pts',
connectHost: 'Smartphone Host Remote',
controlsHint: 'Enter / Space — Start · Esc — Pause · M — Mute',
soundOn: 'Sound On',
soundOff: 'Sound Muted',
customTag: 'Personal Event',
anchorTag: 'Anchor Date',
mysteryHint: 'When did this happen? Pick a slot on the timeline',
errEmptyCard: 'Please enter an event title',
errBadYear: 'Enter a valid year (-3000..2100)',
errNoImportLines: 'No valid "Year | Event" lines found',
timeOutTitle: 'Time’s Up!',
enableSound: 'Enable Sound',
soundReady: 'Sound Active',
fullscreen: 'Fullscreen',
exitFullscreen: 'Exit Fullscreen',
waitingForHost: 'Game is controlled from Host Phone',
earlyAnswerHint: 'Team ready early? Pick a slot and reveal anytime',
pauseShow: 'Pause Show',
referencePoint: 'Reference Point',
tvScreenLabel: 'TV SCREEN',
tvSoundOn: '🔊 TV SOUND: ON',
tvSoundOff: '🔇 TV SOUND: OFF',
statusLobby: 'WAITING',
statusPlaying: 'LIVE',
statusPaused: 'PAUSED',
statusOver: 'FINALE',
themeTitle: 'TV Visual Theme',
themeNeon: 'Neon Chronograph',
themeClassic: 'Classic TV',
soloModeTag: 'Solo vs Record',
soloRecordLabel: 'Best Record',
newRecordBanner: 'New Record!',
nextRound: 'Next Round',
resetRecord: 'Clear Record',
backToTvDebug: 'Back to TV',
teamsModeHint: '1 team — beat the record · 2–6 — turn by turn'
}
};

export function getCardTitle(
ev: { title_uk: string; title_en: string },
lang: Lang
): string {
// pick localized card title with fallback
// avoids empty text if custom card has one lang
if (lang === 'uk') {
return ev.title_uk || ev.title_en;
}
return ev.title_en || ev.title_uk;
}

export function getCardFact(
ev: { fact_uk: string; fact_en: string },
lang: Lang
): string {
// pick localized host fun fact
// falls back to other language if missing
if (lang === 'uk') {
return ev.fact_uk || ev.fact_en;
}
return ev.fact_en || ev.fact_uk;
}
