// built-in verified event packs in uk and en
// zero external files so game boots fast
import { ChronoEvent } from './types';

export const BUILTIN_EVENTS: ChronoEvent[] = [
// pack 1: ukraine and world pop culture 1990-2026
// iconic tech movies hits and ukraine milestones
{
id: 'pop-01',
title_uk: 'Проголошення Незалежності України',
title_en: 'Ukraine Declares Independence',
year: 1991,
fact_uk: '24 серпня Верховна Рада ухвалила Акт проголошення незалежності, який у грудні підтримали понад 90% громадян.',
fact_en: 'On August 24, parliament passed the Act of Independence, backed by over 90% of voters in December.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-02',
title_uk: 'Вихід культової гри DOOM на ПК',
title_en: 'Original DOOM Launches on PC',
year: 1993,
fact_uk: 'Гру настільки масово встановлювали в офісах, що на деяких комп’ютерах її було більше, ніж Windows 95.',
fact_en: 'It was installed on so many office PCs that some surveys found it on more machines than Windows 95.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-03',
title_uk: 'Прем’єра серіалу «Друзі» (Friends)',
title_en: 'Premiere of TV Sitcom "Friends"',
year: 1994,
fact_uk: 'Фінальну серію через десять років подивилися понад 52 мільйони глядачів лише у США.',
fact_en: 'Ten years later, its series finale drew more than 52 million viewers in the United States alone.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-04',
title_uk: 'Запровадження української гривні',
title_en: 'Introduction of the Ukrainian Hryvnia',
year: 1996,
fact_uk: 'Грошова реформа тривала два тижні, а перші банкноти друкували в Канаді та Великій Британії.',
fact_en: 'The currency reform took two weeks, with the very first banknotes printed in Canada and the UK.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-05',
title_uk: 'Вихід фільму «Титанік» Джеймса Кемерона',
title_en: 'James Cameron’s "Titanic" Hits Cinemas',
year: 1997,
fact_uk: 'Стрічка стала першим фільмом в історії, чиї світові касові збори перевищили 1 мільярд доларів.',
fact_en: 'It became the first film in cinema history to cross 1 billion dollars at the global box office.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-06',
title_uk: 'Заснування пошуковика Google у гаражі',
title_en: 'Google Founded in a California Garage',
year: 1998,
fact_uk: 'Першою назвою проєкту Ларрі Пейджа та Сергія Бріна була BackRub — через аналіз зворотних посилань.',
fact_en: 'Larry Page and Sergey Brin originally named their search engine BackRub after backlink analysis.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-07',
title_uk: 'Прем’єра фільму «Матриця» (The Matrix)',
title_en: 'Release of "The Matrix"',
year: 1999,
fact_uk: 'Знаменитий зелений код, що падає на екрані, насправді складається із символів японських рецептів суші.',
fact_en: 'The iconic falling green digital rain was actually scanned from Japanese sushi cookbook symbols.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-08',
title_uk: 'Вихід легендарного телефону Nokia 3310',
title_en: 'Launch of the Legendary Nokia 3310',
year: 2000,
fact_uk: 'По світу продали понад 126 мільйонів цих телефонів, а гра «Змійка II» стала хітом покоління.',
fact_en: 'Over 126 million units were sold worldwide, turning Snake II into a generational obsession.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-09',
title_uk: 'Запуск онлайн-енциклопедії Вікіпедія',
title_en: 'Launch of Wikipedia',
year: 2001,
fact_uk: 'Перші слова, написані на головній сторінці енциклопедії 15 січня, були класичним "Hello, World!".',
fact_en: 'The very first words typed onto the site on January 15 were the classic "Hello, World!".',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-10',
title_uk: 'Перемога Руслани з «Дикими танцями» на Євробаченні',
title_en: 'Ruslana Wins Eurovision with "Wild Dances"',
year: 2004,
fact_uk: 'Це була перша в історії перемога України на конкурсі, причому вже на другій участі країни.',
fact_en: 'It was Ukraine’s first-ever Eurovision victory, achieved on only the country’s second appearance.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-11',
title_uk: 'Завантаження першого відео на YouTube',
title_en: 'First Video Uploaded to YouTube',
year: 2005,
fact_uk: '18-секундний ролик "Me at the zoo" зняв співзасновник Джавед Карім біля вольєра зі слонами.',
fact_en: 'The 18-second clip "Me at the zoo" featured co-founder Jawed Karim standing in front of elephants.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-12',
title_uk: 'Вихід першого iPhone від Стіва Джобса',
title_en: 'Steve Jobs Unveils the First iPhone',
year: 2007,
fact_uk: 'У першій версії iPhone не було ні App Store, ні функції копіювати-вставити, ні запису відео.',
fact_en: 'The original iPhone launched without an App Store, copy-and-paste, or even video recording.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-13',
title_uk: 'Створення першого блоку мережі Bitcoin',
title_en: 'First Block of Bitcoin Mined',
year: 2009,
fact_uk: 'Наступного року програміст Ласло Ханеч купив за 10 000 біткоїнів дві піци Papa John’s.',
fact_en: 'The following year, a programmer famously paid 10,000 bitcoins for two delivered pizzas.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-14',
title_uk: 'Запуск фотододатку Instagram',
title_en: 'Launch of Instagram App',
year: 2010,
fact_uk: 'Першим фото в історії сервісу став знімок собаки біля кіоску з тако в Мексиці.',
fact_en: 'The first photo ever posted was a golden retriever sitting next to a taco stand in Mexico.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-15',
title_uk: 'Прем’єра серіалу «Гра престолів»',
title_en: 'Premiere of "Game of Thrones"',
year: 2011,
fact_uk: 'За вісім сезонів серіал здобув рекордні 59 премій «Еммі» — більше за будь-яку іншу драму.',
fact_en: 'Across eight seasons, the show won a record 59 Emmy Awards, more than any scripted drama.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-16',
title_uk: 'Чемпіонат Європи з футболу Євро-2012 в Україні та Польщі',
title_en: 'UEFA Euro 2012 Hosted by Ukraine & Poland',
year: 2012,
fact_uk: 'Фінальний матч на київському НСК «Олімпійський» зібрав понад 63 тисячі вболівальників на трибунах.',
fact_en: 'The final at Kyiv’s Olimpiyskiy Stadium packed over 63,000 fans into the stands.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-17',
title_uk: 'Кліп «Gangnam Style» першим набирає мільярд переглядів',
title_en: '"Gangnam Style" Hits 1 Billion Views',
year: 2012,
fact_uk: 'Хіт PSY буквально зламав 32-бітний лічильник переглядів YouTube, який довелося терміново переписувати.',
fact_en: 'PSY’s viral hit later overflowed YouTube’s 32-bit view counter, forcing engineers to upgrade it.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-18',
title_uk: 'Світовий бум гри Pokémon GO',
title_en: 'Global Launch of Pokémon GO',
year: 2016,
fact_uk: 'За перші два місяці після релізу гравці пройшли пішки понад 4,6 мільярда кілометрів у пошуках покемонів.',
fact_en: 'In its first two months, players walked more than 4.6 billion kilometers hunting virtual creatures.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-19',
title_uk: 'Запуск українського застосунку «Дія»',
title_en: 'Launch of Ukraine’s "Diia" App',
year: 2020,
fact_uk: 'Україна стала першою країною у світі, де цифровий паспорт у смартфоні юридично прирівняли до паперового.',
fact_en: 'Ukraine became the first nation to make smartphone digital passports legally equal to paper ones.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-20',
title_uk: 'Вихід корейського хіта «Гра в кальмара» на Netflix',
title_en: '"Squid Game" Premieres on Netflix',
year: 2021,
fact_uk: 'Автор серіалу Хван Дон Хьок писав сценарій ще у 2008-му, але десять років отримував відмови від студій.',
fact_en: 'Creator Hwang Dong-hyuk wrote the script back in 2008, only to face a decade of studio rejections.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-21',
title_uk: 'Реліз ChatGPT від OpenAI',
title_en: 'Public Release of ChatGPT',
year: 2022,
fact_uk: 'За перші п’ять днів після запуску сервісом скористалися мільйон людей — абсолютний рекорд для веб-продуктів.',
fact_en: 'It reached one million users in just five days, setting an all-time adoption record for web apps.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-22',
title_uk: 'Прем’єра феномену «Барбінгеймер» (Барбі + Оппенгеймер)',
title_en: '"Barbenheimer" Double Feature Premiere',
year: 2023,
fact_uk: 'Два абсолютно протилежні фільми вийшли в один день і разом зібрали майже 2,4 мільярда доларів у прокаті.',
fact_en: 'Two wildly opposite films opened on the same day and grossed nearly 2.4 billion dollars combined.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-23',
title_uk: 'Вихід української гри S.T.A.L.K.E.R. 2: Серце Чорнобиля',
title_en: 'Release of S.T.A.L.K.E.R. 2: Heart of Chornobyl',
year: 2024,
fact_uk: 'У день релізу гра розійшлася мільйонним накладом і настільки навантажила інтернет, що в Україні фіксували рекордний трафік.',
fact_en: 'It sold a million copies right after launch and caused nationwide peak internet traffic spikes in Ukraine.',
category: 'pop_nostalgia',
isCustom: false
},
{
id: 'pop-24',
title_uk: 'Олімпійське золото Ярослави Магучіх у Парижі',
title_en: 'Yaroslava Mahuchikh Wins Olympic Gold in Paris',
year: 2024,
fact_uk: 'Перед перемогою на Олімпіаді українка побила світовий рекорд у стрибках у висоту (2,10 м), який тримався 37 років.',
fact_en: 'Just weeks before Paris gold, she broke a 37-year-old women’s high jump world record at 2.10 meters.',
category: 'pop_nostalgia',
isCustom: false
},

// pack 2: great discoveries and world history
// broad range from printing press to james webb telescope
{
id: 'his-01',
title_uk: 'Винахід друкарського верстата Гутенбергом',
title_en: 'Gutenberg Invents the Printing Press',
year: 1440,
fact_uk: 'Металевий рухомий шрифт знизив вартість книг у сотні разів і запустив європейську революцію знань.',
fact_en: 'Movable metal type cut book costs dramatically and sparked an explosion of literacy across Europe.',
category: 'history_science',
isCustom: false
},
{
id: 'his-02',
title_uk: 'Перша експедиція Колумба до берегів Америки',
title_en: 'Columbus Reaches the Americas',
year: 1492,
fact_uk: 'Колумб до кінця життя був упевнений, що знайшов короткий морський шлях до Азії, а не новий континент.',
fact_en: 'Until the end of his life, Columbus remained convinced he had reached islands off the coast of Asia.',
category: 'history_science',
isCustom: false
},
{
id: 'his-03',
title_uk: 'Леонардо да Вінчі починає писати «Мону Лізу»',
title_en: 'Leonardo da Vinci Begins the "Mona Lisa"',
year: 1503,
fact_uk: 'Художник возив картину із собою аж до смерті у Франції та постійно допрацьовував її тонкі шари фарби.',
fact_en: 'Leonardo carried the portrait with him to France and kept refining its translucent glazes for years.',
category: 'history_science',
isCustom: false
},
{
id: 'his-04',
title_uk: 'Галілео Галілей наводить телескоп на Юпітер',
title_en: 'Galileo Observes Jupiter’s Moons',
year: 1610,
fact_uk: 'Відкриття чотирьох супутників Юпітера стало першим прямим доказом, що не всі тіла обертаються навколо Землі.',
fact_en: 'Spotting four moons orbiting Jupiter proved directly that not everything revolves around Earth.',
category: 'history_science',
isCustom: false
},
{
id: 'his-05',
title_uk: 'Ісаак Ньютон публікує закон всесвітнього тяжіння',
title_en: 'Isaac Newton Publishes "Principia"',
year: 1687,
fact_uk: 'Астроном Едмонд Галлей оплатив друк книги Ньютона з власної кишені, бо Королівське товариство витратило бюджет на атлас риб.',
fact_en: 'Edmond Halley funded the printing himself because the Royal Society had spent its budget on a book about fish.',
category: 'history_science',
isCustom: false
},
{
id: 'his-06',
title_uk: 'Ухвалення Конституції Пилипа Орлика',
title_en: 'Constitution of Pylyp Orlyk Adopted',
year: 1710,
fact_uk: 'Документ закріплював поділ влади між гетьманом, радою та судом задовго до більшості європейських конституцій.',
fact_en: 'The pact outlined checks between executive, council, and courts decades before most European charters.',
category: 'history_science',
isCustom: false
},
{
id: 'his-07',
title_uk: 'Перший політ повітряної кулі братів Монгольф’є',
title_en: 'First Montgolfier Hot-Air Balloon Flight',
year: 1783,
fact_uk: 'Першими пасажирами стали вівця, качка та півень — щоб перевірити, чи безпечно дихати на висоті.',
fact_en: 'The first passengers were a sheep, a duck, and a rooster sent aloft to test high-altitude survival.',
category: 'history_science',
isCustom: false
},
{
id: 'his-08',
title_uk: 'Вихід першого видання «Кобзаря» Тараса Шевченка',
title_en: 'First Edition of Taras Shevchenko’s "Kobzar"',
year: 1840,
fact_uk: 'Перший збірник містив усього вісім поезій, але миттєво змінив історію української літератури.',
fact_en: 'That debut volume contained only eight poems, yet it reshaped Ukrainian literature overnight.',
category: 'history_science',
isCustom: false
},
{
id: 'his-09',
title_uk: 'Чарльз Дарвін публікує «Походження видів»',
title_en: 'Charles Darwin Publishes "Origin of Species"',
year: 1859,
fact_uk: 'Перший наклад у 1250 примірників розкупили книгарні в перший же день продажів у Лондоні.',
fact_en: 'The entire initial print run of 1,250 copies was claimed by London booksellers on day one.',
category: 'history_science',
isCustom: false
},
{
id: 'his-10',
title_uk: 'Александер Белл патентує телефон',
title_en: 'Alexander Graham Bell Patents the Telephone',
year: 1876,
fact_uk: 'Перша фраза по телефону звучала так: «Містере Ватсоне, зайдіть сюди — ви мені потрібні».',
fact_en: 'The first sentence spoken over the wire was: "Mr. Watson, come here — I want to see you."',
category: 'history_science',
isCustom: false
},
{
id: 'his-11',
title_uk: 'Відкриття Ейфелевої вежі в Парижі',
title_en: 'Eiffel Tower Opens in Paris',
year: 1889,
fact_uk: 'Вежу планували розібрати через 20 років, але її врятувало встановлення радіоантени на верхівці.',
fact_en: 'It was slated for demolition after 20 years, but a radio antenna mounted on top saved it.',
category: 'history_science',
isCustom: false
},
{
id: 'his-12',
title_uk: 'Перший політ літака братів Райт',
title_en: 'Wright Brothers’ First Powered Flight',
year: 1903,
fact_uk: 'Історичний перший політ у Кітті-Хок тривав лише 12 секунд і подолав 36 метрів — менше за довжину сучасного Боїнга.',
fact_en: 'The inaugural flight lasted just 12 seconds and covered 36 meters — shorter than a modern jetliner’s wing.',
category: 'history_science',
isCustom: false
},
{
id: 'his-13',
title_uk: 'Альберт Ейнштейн публікує Загальну теорію відносності',
title_en: 'Einstein Publishes General Relativity',
year: 1915,
fact_uk: 'Без поправок цієї теорії сучасні GPS-навігатори помилялися б на понад 10 кілометрів щодня.',
fact_en: 'Without relativistic time corrections from this theory, modern GPS would drift by over 10 km a day.',
category: 'history_science',
isCustom: false
},
{
id: 'his-14',
title_uk: 'Александер Флемінг відкриває пеніцилін',
title_en: 'Alexander Fleming Discovers Penicillin',
year: 1928,
fact_uk: 'Антибіотик знайшли випадково — Флемінг повернувся з відпустки й помітив плісняву, що знищила бактерії в чашці Петрі.',
fact_en: 'He found it by accident after returning from holiday to a mold-contaminated Petri dish killing bacteria.',
category: 'history_science',
isCustom: false
},
{
id: 'his-15',
title_uk: 'Відкриття структури подвійної спіралі ДНК',
title_en: 'Discovery of the DNA Double Helix',
year: 1953,
fact_uk: 'Ключовий рентгенівський знімок «Фото 51», зроблений Розалінд Франклін, став вирішальним доказом форми молекули.',
fact_en: 'Rosalind Franklin’s famous X-ray diffraction image "Photo 51" was critical to solving the helix.',
category: 'history_science',
isCustom: false
},
{
id: 'his-16',
title_uk: 'Запуск першого штучного супутника Землі',
title_en: 'Launch of First Artificial Satellite (Sputnik)',
year: 1957,
fact_uk: 'Сфера вагою 83 кг під керівництвом Сергія Корольова подавала радіосигнали, які ловили радіоаматори по всьому світу.',
fact_en: 'Led by Ukrainian-born chief designer Serhiy Korolov, its radio beeps were heard by operators worldwide.',
category: 'history_science',
isCustom: false
},
{
id: 'his-17',
title_uk: 'Перша висадка людини на Місяць (Аполлон-11)',
title_en: 'Apollo 11 First Moon Landing',
year: 1969,
fact_uk: 'Бортовий комп’ютер Аполлона мав у мільйони разів менше оперативної пам’яті, ніж звичайний сучасний смартфон.',
fact_en: 'The Apollo guidance computer had millions of times less memory than a modern budget smartphone.',
category: 'history_science',
isCustom: false
},
{
id: 'his-18',
title_uk: 'Перший політ українського літака-гіганта Ан-225 «Мрія»',
title_en: 'Maiden Flight of the Antonov An-225 "Mriya"',
year: 1988,
fact_uk: 'Найбільший транспортний літак в історії встановив 240 світових рекордів авіації.',
fact_en: 'The largest cargo aircraft ever built went on to set 240 world aviation records.',
category: 'history_science',
isCustom: false
},
{
id: 'his-19',
title_uk: 'Тім Бернерс-Лі створює Всесвітню павутину (WWW)',
title_en: 'Tim Berners-Lee Invents the World Wide Web',
year: 1989,
fact_uk: 'Перший вебсайт у світі, створений у CERN, досі працює онлайн за своєю історичною адресою.',
fact_en: 'The world’s very first website, built at CERN, is still online today at its original URL.',
category: 'history_science',
isCustom: false
},
{
id: 'his-20',
title_uk: 'Запуск космічного телескопа Джеймса Вебба',
title_en: 'Launch of the James Webb Space Telescope',
year: 2021,
fact_uk: 'Його 18 золотих дзеркал розгорталися в космосі за 1,5 мільйона кілометрів від Землі, щоб зазирнути у перші галактики.',
fact_en: 'Its 18 gold-coated mirrors unfolded 1.5 million km from Earth to peer back at the earliest galaxies.',
category: 'history_science',
isCustom: false
}
];
