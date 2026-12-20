import type { SiteLanguage } from "@/lib/i18n/languages";
import { clockToMinuteIndex } from "@/lib/pricing/minute";
import type { CalendarDate } from "@/lib/pricing/types";

// Moments to explore. A registry that opens
// empty has nothing to browse, and a grid of grey minutes does not say what the idea is. These
// say it at once: a minute the world remembers, still free to claim like any other.
//
// Two kinds. A moment in history is on the clock where it happened, says whose
// clock that is, and records where the minute was checked; the Moon keeps no clock, so its two
// are in UTC, the owner's choice. A moment the calendar made is true by arithmetic and is the
// same minute on every clock. Content, not code: adding one is adding a row.

export type MomentKind = "history" | "calendar";

/** The five groups `/moments` lists them in (2026-10-04, the owner's plan), in that order. */
export const MOMENT_GROUPS = ["space", "firsts", "science", "culture", "calendar"] as const;
export type MomentGroup = (typeof MOMENT_GROUPS)[number];

/** What a moment is called and known for, in one language. */
export type MomentWords = {
  readonly title: string;
  readonly line: string;
  /** Whose clock the minute is on; null for a calendar moment, the same minute on every clock. */
  readonly clockNote: string | null;
};

export type Moment = MomentWords & {
  readonly id: string;
  readonly kind: MomentKind;
  readonly group: MomentGroup;
  readonly date: CalendarDate;
  /** `HH:MM`, on the clock `clockNote` names. */
  readonly clock: string;
  /** Where the minute was checked; null for a calendar moment. */
  readonly source: string | null;
  /**
   * The same words in each other language: Arabic, French and Spanish, Chinese
   * and Japanese. The English ones are the moment's own fields.
   */
  readonly words: Readonly<Record<Exclude<SiteLanguage, "en">, MomentWords>>;
};

export const MOMENTS: readonly Moment[] = [
  {
    id: "everest",
    kind: "history",
    group: "firsts",
    date: "1953-05-29",
    clock: "11:30",
    title: "The summit of Everest",
    line: "Edmund Hillary and Tenzing Norgay stand on the top of the world.",
    clockNote: "Nepal time",
    source: "https://en.wikipedia.org/wiki/1953_British_Mount_Everest_expedition",
    words: {
      ar: { title: "قمة إيفرست", line: "إدموند هيلاري وتينزينغ نورغاي يقفان على سقف العالم.", clockNote: "بتوقيت نيبال" },
      fr: { title: "Le sommet de l'Everest", line: "Edmund Hillary et Tenzing Norgay se tiennent sur le toit du monde.", clockNote: "Heure du Népal" },
      es: { title: "La cima del Everest", line: "Edmund Hillary y Tenzing Norgay pisan el techo del mundo.", clockNote: "Hora de Nepal" },
      zh: { title: "登顶珠穆朗玛峰", line: "埃德蒙·希拉里与丹增·诺尔盖站上世界之巅。", clockNote: "尼泊尔时间" },
      ja: { title: "エベレスト登頂", line: "エドモンド・ヒラリーとテンジン・ノルゲイが世界の頂に立つ。", clockNote: "ネパール時間" },
    },
  },
  {
    id: "apollo-11-launch",
    kind: "history",
    group: "space",
    date: "1969-07-16",
    clock: "09:32",
    title: "Apollo 11 lifts off",
    line: "Three men leave Florida for the Moon.",
    clockNote: "Florida time",
    source: "https://www.nasa.gov/history/july-20-1969-one-giant-leap-for-mankind/",
    words: {
      ar: { title: "انطلاق أبولو 11", line: "ثلاثة رجال يغادرون فلوريدا إلى القمر.", clockNote: "بتوقيت فلوريدا" },
      fr: { title: "Apollo 11 décolle", line: "Trois hommes quittent la Floride pour la Lune.", clockNote: "Heure de Floride" },
      es: { title: "Despega el Apolo 11", line: "Tres hombres dejan Florida rumbo a la Luna.", clockNote: "Hora de Florida" },
      zh: { title: "阿波罗 11 号升空", line: "三个人从佛罗里达出发，飞向月球。", clockNote: "佛罗里达时间" },
      ja: { title: "アポロ11号、打ち上げ", line: "3人の男がフロリダから月へ向かう。", clockNote: "フロリダ時間" },
    },
  },
  {
    id: "moon-landing",
    kind: "history",
    group: "space",
    date: "1969-07-20",
    clock: "20:17",
    title: "The Eagle lands on the Moon",
    line: "Apollo 11's lunar module touches down in the Sea of Tranquility.",
    clockNote: "In UTC, since the Moon keeps no clock",
    source: "https://en.wikipedia.org/wiki/Apollo_11",
    words: {
      ar: { title: "النسر يهبط على القمر", line: "المركبة القمرية لأبولو 11 تحطّ في بحر السكون.", clockNote: "بالتوقيت العالمي، إذ لا ساعة للقمر" },
      fr: { title: "L'Eagle se pose sur la Lune", line: "Le module lunaire d'Apollo 11 se pose dans la mer de la Tranquillité.", clockNote: "En UTC, car la Lune n'a pas d'horloge" },
      es: { title: "El Eagle se posa en la Luna", line: "El módulo lunar del Apolo 11 aluniza en el mar de la Tranquilidad.", clockNote: "En UTC, porque la Luna no tiene reloj" },
      zh: { title: "“鹰”号登陆月球", line: "阿波罗 11 号的登月舱降落在静海。", clockNote: "采用协调世界时（UTC），因为月球上没有时钟" },
      ja: { title: "イーグル、月面に着陸", line: "アポロ11号の月着陸船が静かの海に降り立つ。", clockNote: "月には時計がないため、協定世界時（UTC）" },
    },
  },
  {
    id: "first-step",
    kind: "history",
    group: "space",
    date: "1969-07-21",
    clock: "02:56",
    title: "The first step on the Moon",
    line: "Neil Armstrong steps off the ladder and onto the Moon.",
    clockNote: "In UTC, since the Moon keeps no clock",
    source: "https://www.nasa.gov/history/july-20-1969-one-giant-leap-for-mankind/",
    words: {
      ar: { title: "الخطوة الأولى على القمر", line: "نيل أرمسترونغ ينزل عن السلّم إلى سطح القمر.", clockNote: "بالتوقيت العالمي، إذ لا ساعة للقمر" },
      fr: { title: "Le premier pas sur la Lune", line: "Neil Armstrong descend de l'échelle et pose le pied sur la Lune.", clockNote: "En UTC, car la Lune n'a pas d'horloge" },
      es: { title: "El primer paso en la Luna", line: "Neil Armstrong baja de la escalera y pisa la Luna.", clockNote: "En UTC, porque la Luna no tiene reloj" },
      zh: { title: "月球上的第一步", line: "尼尔·阿姆斯特朗走下舷梯，踏上月面。", clockNote: "采用协调世界时（UTC），因为月球上没有时钟" },
      ja: { title: "月面への第一歩", line: "ニール・アームストロングがはしごを降り、月面に立つ。", clockNote: "月には時計がないため、協定世界時（UTC）" },
    },
  },
  {
    id: "hubble",
    kind: "history",
    group: "space",
    date: "1990-04-24",
    clock: "08:33",
    title: "Hubble leaves for orbit",
    line: "Discovery lifts off with the Hubble Space Telescope aboard.",
    clockNote: "Florida time",
    source: "https://en.wikipedia.org/wiki/STS-31",
    words: {
      ar: { title: "هابل ينطلق إلى مداره", line: "المكوك ديسكفري ينطلق حاملًا تلسكوب هابل الفضائي.", clockNote: "بتوقيت فلوريدا" },
      fr: { title: "Hubble part pour son orbite", line: "Discovery décolle avec le télescope spatial Hubble à son bord.", clockNote: "Heure de Floride" },
      es: { title: "Hubble parte hacia su órbita", line: "El Discovery despega con el telescopio espacial Hubble a bordo.", clockNote: "Hora de Florida" },
      zh: { title: "哈勃飞向轨道", line: "“发现”号载着哈勃空间望远镜升空。", clockNote: "佛罗里达时间" },
      ja: { title: "ハッブル、軌道へ", line: "ディスカバリーがハッブル宇宙望遠鏡を載せて打ち上げられる。", clockNote: "フロリダ時間" },
    },
  },
  {
    id: "iphone",
    kind: "history",
    group: "science",
    date: "2007-01-09",
    clock: "09:41",
    title: "09:41 on the first iPhone",
    line: "The time every iPhone shows in Apple's pictures, chosen to match the moment it was first shown.",
    clockNote: "San Francisco time",
    source: "https://fortune.com/2007/01/10/iphone-macworld-keynote-report-card-time",
    words: {
      ar: { title: "09:41 على أول آيفون", line: "الوقت الذي يظهر على كل آيفون في صور أبل، اختير ليوافق لحظة عرضه الأول.", clockNote: "بتوقيت سان فرانسيسكو" },
      fr: { title: "09:41 sur le premier iPhone", line: "L'heure qu'affiche chaque iPhone sur les images d'Apple, choisie pour correspondre au moment de sa première présentation.", clockNote: "Heure de San Francisco" },
      es: { title: "Las 09:41 en el primer iPhone", line: "La hora que muestra cada iPhone en las imágenes de Apple, elegida para coincidir con el momento en que se presentó por primera vez.", clockNote: "Hora de San Francisco" },
      zh: { title: "第一部 iPhone 上的 09:41", line: "苹果宣传图中每部 iPhone 显示的时间，选的正是它首次亮相的那一刻。", clockNote: "旧金山时间" },
      ja: { title: "初代iPhoneの09:41", line: "Appleの写真に写るすべてのiPhoneが示す時刻。初めて披露された瞬間に合わせて選ばれた。", clockNote: "サンフランシスコ時間" },
    },
  },
  {
    id: "last-of-the-1900s",
    kind: "calendar",
    group: "calendar",
    date: "1999-12-31",
    clock: "23:59",
    title: "The last minute of the 1900s",
    line: "Every clock one minute from the year 2000.",
    clockNote: null,
    source: null,
    words: {
      ar: { title: "آخر دقيقة قبل عام 2000", line: "كل الساعات على بُعد دقيقة من عام 2000.", clockNote: null },
      fr: { title: "La dernière minute avant l'an 2000", line: "Toutes les horloges à une minute de l'an 2000.", clockNote: null },
      es: { title: "El último minuto antes del año 2000", line: "Todos los relojes a un minuto del año 2000.", clockNote: null },
      zh: { title: "1900年代的最后一分钟", line: "每一座时钟都离2000年只差一分钟。", clockNote: null },
      ja: { title: "1900年代最後の1分", line: "すべての時計が2000年まであと1分。", clockNote: null },
    },
  },
  {
    id: "year-2000",
    kind: "calendar",
    group: "calendar",
    date: "2000-01-01",
    clock: "00:00",
    title: "The first minute of 2000",
    line: "The minute every clock turned to 2000, each as midnight reached it.",
    clockNote: null,
    source: null,
    words: {
      ar: { title: "أول دقيقة من عام 2000", line: "الدقيقة التي بلغت فيها كل ساعة عام 2000، كلٌّ حين أدركها منتصف الليل.", clockNote: null },
      fr: { title: "La première minute de l'an 2000", line: "La minute où chaque horloge est passée à 2000, chacune quand minuit l'a atteinte.", clockNote: null },
      es: { title: "El primer minuto del año 2000", line: "El minuto en que cada reloj pasó a 2000, cada uno cuando le llegó la medianoche.", clockNote: null },
      zh: { title: "2000年的第一分钟", line: "每一座时钟在各自迎来午夜时，跨入2000年的那一分钟。", clockNote: null },
      ja: { title: "2000年最初の1分", line: "それぞれの時計が真夜中を迎え、2000年に変わった1分。", clockNote: null },
    },
  },
  {
    id: "eleven-eleven",
    kind: "calendar",
    group: "calendar",
    date: "2011-11-11",
    clock: "11:11",
    title: "11:11 on 11 November 2011",
    line: "Eleven, six times over.",
    clockNote: null,
    source: null,
    words: {
      ar: { title: "11:11 في 11 نوفمبر 2011", line: "الرقم أحد عشر، ست مرات.", clockNote: null },
      fr: { title: "11:11 le 11 novembre 2011", line: "Onze, six fois de suite.", clockNote: null },
      es: { title: "Las 11:11 del 11 de noviembre de 2011", line: "Once, seis veces seguidas.", clockNote: null },
      zh: { title: "2011年11月11日的 11:11", line: "六个十一。", clockNote: null },
      ja: { title: "2011年11月11日の11:11", line: "11が6つ並ぶ。", clockNote: null },
    },
  },
  {
    id: "twelve-twelve",
    kind: "calendar",
    group: "calendar",
    date: "2012-12-12",
    clock: "12:12",
    title: "12:12 on 12 December 2012",
    line: "The last date whose day, month and year are one number until 2101.",
    clockNote: null,
    source: null,
    words: {
      ar: { title: "12:12 في 12 ديسمبر 2012", line: "آخر تاريخ يكون فيه اليوم والشهر والسنة رقمًا واحدًا، حتى عام 2101.", clockNote: null },
      fr: { title: "12:12 le 12 décembre 2012", line: "La dernière date dont le jour, le mois et l'année sont un même nombre avant 2101.", clockNote: null },
      es: { title: "Las 12:12 del 12 de diciembre de 2012", line: "La última fecha cuyo día, mes y año son el mismo número hasta 2101.", clockNote: null },
      zh: { title: "2012年12月12日的 12:12", line: "在2101年之前，日、月、年同为一个数字的最后一个日期。", clockNote: null },
      ja: { title: "2012年12月12日の12:12", line: "日・月・年がひとつの数字でそろう、2101年までで最後の日付。", clockNote: null },
    },
  },
  {
    id: "pi",
    kind: "calendar",
    group: "calendar",
    date: "2015-03-14",
    clock: "09:26",
    title: "The minute of pi",
    line: "3/14/15 9:26, as Americans write it: the first eight digits of pi, 3.1415926.",
    clockNote: null,
    source: null,
    words: {
      ar: { title: "دقيقة باي", line: "3/14/15 9:26، كما يكتبها الأمريكيون: أول ثمانية أرقام من باي، 3.1415926.", clockNote: null },
      fr: { title: "La minute de pi", line: "3/14/15 9:26, comme l'écrivent les Américains : les huit premiers chiffres de pi, 3,1415926.", clockNote: null },
      es: { title: "El minuto de pi", line: "3/14/15 9:26, como lo escriben los estadounidenses: las ocho primeras cifras de pi, 3,1415926.", clockNote: null },
      zh: { title: "圆周率的那一分钟", line: "按美国人的写法是 3/14/15 9:26：圆周率的前八位数字 3.1415926。", clockNote: null },
      ja: { title: "円周率の1分", line: "アメリカ式に書くと3/14/15 9:26。円周率の最初の8桁、3.1415926。", clockNote: null },
    },
  },
  {
    id: "palindrome-2020",
    kind: "calendar",
    group: "calendar",
    date: "2020-02-02",
    clock: "20:20",
    title: "20:20 on 2 February 2020",
    line: "A date that reads the same backwards, 02 02 2020, at the minute that repeats its year.",
    clockNote: null,
    source: null,
    words: {
      ar: { title: "20:20 في 2 فبراير 2020", line: "تاريخ يُقرأ من الجهتين كما هو، 02 02 2020، في الدقيقة التي تكرر سنته.", clockNote: null },
      fr: { title: "20:20 le 2 février 2020", line: "Une date qui se lit de la même façon à l'envers, 02 02 2020, à la minute qui répète son année.", clockNote: null },
      es: { title: "Las 20:20 del 2 de febrero de 2020", line: "Una fecha que se lee igual al revés, 02 02 2020, en el minuto que repite su año.", clockNote: null },
      zh: { title: "2020年2月2日的 20:20", line: "一个倒着读也一样的日期 02 02 2020，恰在重复其年份的那一分钟。", clockNote: null },
      ja: { title: "2020年2月2日の20:20", line: "逆から読んでも同じ日付、02 02 2020。その年をくり返す1分に。", clockNote: null },
    },
  },
  {
    id: "twosday",
    kind: "calendar",
    group: "calendar",
    date: "2022-02-22",
    clock: "22:22",
    title: "Twosday",
    line: "22 February 2022, a Tuesday, at 22:22.",
    clockNote: null,
    source: null,
    words: {
      ar: { title: "ثلاثاء الاثنينات", line: "22 فبراير 2022، يوم ثلاثاء، الساعة 22:22.", clockNote: null },
      fr: { title: "Le mardi des deux", line: "Le 22 février 2022, un mardi, à 22:22.", clockNote: null },
      es: { title: "El martes de los doses", line: "El 22 de febrero de 2022, un martes, a las 22:22.", clockNote: null },
      zh: { title: "“二”的星期二", line: "2022年2月22日，一个星期二，22:22。", clockNote: null },
      ja: { title: "トゥーズデー", line: "2022年2月22日、火曜日の22:22。", clockNote: null },
    },
  },
  {
    id: "sputnik",
    kind: "history",
    group: "space",
    date: "1957-10-04",
    clock: "22:28",
    title: "The first satellite",
    line: "Sputnik 1 lifts off from Baikonur: the first artificial satellite.",
    clockNote: "Moscow time",
    source: "https://en.wikipedia.org/wiki/Sputnik_1",
    words: {
      ar: { title: "أول قمر صناعي", line: "سبوتنيك 1 ينطلق من بايكونور: أول جسم صنعه الإنسان يدور حول الأرض.", clockNote: "بتوقيت موسكو" },
      fr: { title: "Le premier satellite", line: "Spoutnik 1 décolle de Baïkonour\u00a0: le premier satellite artificiel.", clockNote: "Heure de Moscou" },
      es: { title: "El primer satélite", line: "El Sputnik 1 despega de Baikonur: el primer satélite artificial.", clockNote: "Hora de Moscú" },
      zh: { title: "第一颗人造卫星", line: "斯普特尼克 1 号从拜科努尔发射升空：第一颗人造地球卫星。", clockNote: "莫斯科时间" },
      ja: { title: "最初の人工衛星", line: "スプートニク1号がバイコヌールから打ち上げられる。最初の人工衛星。", clockNote: "モスクワ時間" },
    },
  },
  {
    id: "gagarin",
    kind: "history",
    group: "space",
    date: "1961-04-12",
    clock: "09:07",
    title: "The first human in space",
    line: "Yuri Gagarin lifts off aboard Vostok 1 and orbits the Earth once.",
    clockNote: "Moscow time",
    source: "https://en.wikipedia.org/wiki/Vostok_1",
    words: {
      ar: { title: "أول إنسان في الفضاء", line: "يوري غاغارين ينطلق على متن فوستوك 1 ويدور حول الأرض دورة واحدة.", clockNote: "بتوقيت موسكو" },
      fr: { title: "Le premier humain dans l'espace", line: "Iouri Gagarine décolle à bord de Vostok 1 et fait une fois le tour de la Terre.", clockNote: "Heure de Moscou" },
      es: { title: "El primer ser humano en el espacio", line: "Yuri Gagarin despega a bordo de la Vostok 1 y da una vuelta a la Tierra.", clockNote: "Hora de Moscú" },
      zh: { title: "第一位进入太空的人", line: "尤里·加加林乘“东方 1 号”升空，绕地球飞行一圈。", clockNote: "莫斯科时间" },
      ja: { title: "宇宙へ行った最初の人間", line: "ユーリ・ガガーリンがボストーク1号で打ち上げられ、地球を1周する。", clockNote: "モスクワ時間" },
    },
  },
  {
    id: "arab-astronaut",
    kind: "history",
    group: "space",
    date: "1985-06-17",
    clock: "07:33",
    title: "The first Arab in space",
    line: "Sultan bin Salman Al Saud lifts off aboard the space shuttle Discovery.",
    clockNote: "Florida time",
    source: "https://en.wikipedia.org/wiki/STS-51-G",
    words: {
      ar: { title: "أول عربي في الفضاء", line: "سلطان بن سلمان آل سعود ينطلق على متن مكوك الفضاء ديسكفري.", clockNote: "بتوقيت فلوريدا" },
      fr: { title: "Le premier Arabe dans l'espace", line: "Sultan ben Salmane Al Saoud décolle à bord de la navette spatiale Discovery.", clockNote: "Heure de Floride" },
      es: { title: "El primer árabe en el espacio", line: "Sultán bin Salmán Al Saud despega a bordo del transbordador Discovery.", clockNote: "Hora de Florida" },
      zh: { title: "第一位进入太空的阿拉伯人", line: "苏尔坦·本·萨勒曼·阿勒沙特乘“发现号”航天飞机升空。", clockNote: "佛罗里达时间" },
      ja: { title: "宇宙へ行った最初のアラブ人", line: "スルタン・ビン・サルマン・アール・サウードがスペースシャトル「ディスカバリー」で打ち上げられる。", clockNote: "フロリダ時間" },
    },
  },
  {
    id: "emirati-iss",
    kind: "history",
    group: "space",
    date: "2019-09-25",
    clock: "18:57",
    title: "The first Emirati in space",
    line: "Hazza Al Mansouri lifts off for the International Space Station.",
    clockNote: "Baikonur time",
    source: "https://en.wikipedia.org/wiki/Soyuz_MS-15",
    words: {
      ar: { title: "أول إماراتي في الفضاء", line: "هزاع المنصوري ينطلق إلى محطة الفضاء الدولية.", clockNote: "بتوقيت بايكونور" },
      fr: { title: "Le premier Émirati dans l'espace", line: "Hazza Al Mansouri décolle pour la Station spatiale internationale.", clockNote: "Heure de Baïkonour" },
      es: { title: "El primer emiratí en el espacio", line: "Hazza Al Mansouri despega hacia la Estación Espacial Internacional.", clockNote: "Hora de Baikonur" },
      zh: { title: "第一位进入太空的阿联酋人", line: "哈扎·曼苏里升空前往国际空间站。", clockNote: "拜科努尔时间" },
      ja: { title: "宇宙へ行った最初のUAE人", line: "ハッザー・アル・マンスーリが国際宇宙ステーションへ向けて打ち上げられる。", clockNote: "バイコヌール時間" },
    },
  },
  {
    id: "hope-launch",
    kind: "history",
    group: "space",
    date: "2020-07-20",
    clock: "06:58",
    title: "Hope leaves for Mars",
    line: "The Emirates Mars Mission lifts off from Tanegashima, the first interplanetary mission of an Arab nation.",
    clockNote: "Japan time",
    source: "https://gigazine.net/gsc_news/en/20200720-uae-hope-mars-lanuched-successfully/",
    words: {
      ar: { title: "الأمل يغادر نحو المريخ", line: "مسبار الأمل ينطلق من تانيغاشيما، أول مهمة بين الكواكب لدولة عربية.", clockNote: "بتوقيت اليابان" },
      fr: { title: "Hope part pour Mars", line: "La mission émiratie vers Mars décolle de Tanegashima, la première mission interplanétaire d'un pays arabe.", clockNote: "Heure du Japon" },
      es: { title: "Hope parte hacia Marte", line: "La Misión Emiratí a Marte despega de Tanegashima, la primera misión interplanetaria de un país árabe.", clockNote: "Hora de Japón" },
      zh: { title: "“希望号”飞向火星", line: "阿联酋火星任务从种子岛发射，这是阿拉伯国家的首次星际任务。", clockNote: "日本时间" },
      ja: { title: "「ホープ」が火星へ出発", line: "UAEの火星探査機が種子島から打ち上げられる。アラブ諸国初の惑星間ミッション。", clockNote: "日本時間" },
    },
  },
  {
    id: "hope-mars",
    kind: "history",
    group: "space",
    date: "2021-02-09",
    clock: "19:42",
    title: "Hope reaches Mars",
    line: "The probe enters orbit around Mars, making the UAE the first Arab country to reach it.",
    clockNote: "UAE time",
    source: "https://www.wam.ae/en/details/1395302908588",
    words: {
      ar: { title: "الأمل يصل إلى المريخ", line: "المسبار يدخل مدار المريخ، فتصبح الإمارات أول دولة عربية تصل إليه.", clockNote: "بتوقيت الإمارات" },
      fr: { title: "Hope atteint Mars", line: "La sonde entre en orbite autour de Mars\u00a0: les Émirats arabes unis sont le premier pays arabe à y parvenir.", clockNote: "Heure des Émirats" },
      es: { title: "Hope llega a Marte", line: "La sonda entra en órbita de Marte y los Emiratos Árabes Unidos son el primer país árabe en lograrlo.", clockNote: "Hora de los Emiratos" },
      zh: { title: "“希望号”抵达火星", line: "探测器进入火星轨道，阿联酋成为第一个抵达火星的阿拉伯国家。", clockNote: "阿联酋时间" },
      ja: { title: "「ホープ」が火星に到着", line: "探査機が火星の周回軌道に入り、UAEは火星に到達した最初のアラブの国となる。", clockNote: "UAE時間" },
    },
  },
  {
    id: "webb-launch",
    kind: "history",
    group: "space",
    date: "2021-12-25",
    clock: "09:20",
    title: "The James Webb Space Telescope lifts off",
    line: "Ariane 5 carries the telescope from Kourou on Christmas morning.",
    clockNote: "French Guiana time",
    source: "https://en.wikipedia.org/wiki/Ariane_flight_VA256",
    words: {
      ar: { title: "تلسكوب جيمس ويب ينطلق", line: "أريان 5 تحمل التلسكوب من كورو صباح عيد الميلاد.", clockNote: "بتوقيت غيانا الفرنسية" },
      fr: { title: "Le télescope spatial James Webb décolle", line: "Ariane 5 emporte le télescope depuis Kourou le matin de Noël.", clockNote: "Heure de la Guyane" },
      es: { title: "El telescopio espacial James Webb despega", line: "Ariane 5 lleva el telescopio desde Kourou la mañana de Navidad.", clockNote: "Hora de la Guayana Francesa" },
      zh: { title: "詹姆斯·韦伯空间望远镜升空", line: "阿丽亚娜 5 号在圣诞节早晨从库鲁运载望远镜升空。", clockNote: "法属圭亚那时间" },
      ja: { title: "ジェイムズ・ウェッブ宇宙望遠鏡の打ち上げ", line: "アリアン5がクリスマスの朝、クールーから望遠鏡を打ち上げる。", clockNote: "仏領ギアナ時間" },
    },
  },
  {
    id: "bannister",
    kind: "history",
    group: "firsts",
    date: "1954-05-06",
    clock: "18:00",
    title: "The four-minute mile",
    line: "Roger Bannister runs the first mile in under four minutes, at Iffley Road in Oxford.",
    clockNote: "Oxford time",
    source: "https://en.wikipedia.org/wiki/Roger_Bannister",
    words: {
      ar: { title: "ميل الأربع دقائق", line: "روجر بانيستر يجري أول ميل في أقل من أربع دقائق، في ملعب إيفلي رود بأكسفورد.", clockNote: "بتوقيت أكسفورد" },
      fr: { title: "Le mile en moins de quatre minutes", line: "Roger Bannister court le premier mile en moins de quatre minutes, à Iffley Road, à Oxford.", clockNote: "Heure d'Oxford" },
      es: { title: "La milla en menos de cuatro minutos", line: "Roger Bannister corre la primera milla en menos de cuatro minutos, en Iffley Road, Oxford.", clockNote: "Hora de Oxford" },
      zh: { title: "四分钟内跑完一英里", line: "罗杰·班尼斯特在牛津的伊夫利路球场首次跑出一英里不到四分钟。", clockNote: "牛津时间" },
      ja: { title: "4分を切った1マイル", line: "ロジャー・バニスターがオックスフォードのイフリー・ロードで、初めて1マイルを4分以内で走る。", clockNote: "オックスフォード時間" },
    },
  },
  {
    id: "louise-brown",
    kind: "history",
    group: "firsts",
    date: "1978-07-25",
    clock: "23:47",
    title: "The first baby born by IVF",
    line: "Louise Brown is born in Oldham, the first person conceived outside the body.",
    clockNote: "British time",
    source: "https://en.wikipedia.org/wiki/Louise_Brown",
    words: {
      ar: { title: "أول طفلة أنابيب", line: "لويز براون تولد في أولدهام، أول إنسان يُحمل به خارج الجسم.", clockNote: "بتوقيت بريطانيا" },
      fr: { title: "Le premier bébé-éprouvette", line: "Louise Brown naît à Oldham, la première personne conçue hors du corps.", clockNote: "Heure britannique" },
      es: { title: "El primer bebé probeta", line: "Louise Brown nace en Oldham, la primera persona concebida fuera del cuerpo.", clockNote: "Hora británica" },
      zh: { title: "第一个试管婴儿", line: "路易丝·布朗在奥尔德姆出生，是第一个在体外受孕的人。", clockNote: "英国时间" },
      ja: { title: "最初の試験管ベビー", line: "ルイーズ・ブラウンがオールダムで誕生する。体外で受精した最初の人間。", clockNote: "イギリス時間" },
    },
  },
  {
    id: "gravitational-waves",
    kind: "history",
    group: "science",
    date: "2015-09-14",
    clock: "09:50",
    title: "The first gravitational wave",
    line: "The two LIGO detectors feel two black holes merging, a billion light years away.",
    clockNote: "In UTC",
    source: "https://en.wikipedia.org/wiki/First_observation_of_gravitational_waves",
    words: {
      ar: { title: "أول موجة ثقالية", line: "كاشفا ليغو يرصدان اندماج ثقبين أسودين على بعد مليار سنة ضوئية.", clockNote: "بالتوقيت العالمي" },
      fr: { title: "La première onde gravitationnelle", line: "Les deux détecteurs LIGO perçoivent la fusion de deux trous noirs, à un milliard d'années-lumière.", clockNote: "En UTC" },
      es: { title: "La primera onda gravitacional", line: "Los dos detectores LIGO perciben la fusión de dos agujeros negros a mil millones de años luz.", clockNote: "En UTC" },
      zh: { title: "第一次探测到引力波", line: "两台 LIGO 探测器感知到十亿光年外两个黑洞的合并。", clockNote: "世界协调时" },
      ja: { title: "初めての重力波", line: "2台のLIGO検出器が、10億光年かなたでの2つのブラックホールの合体をとらえる。", clockNote: "UTC" },
    },
  },
  {
    id: "black-hole-image",
    kind: "history",
    group: "science",
    date: "2019-04-10",
    clock: "09:00",
    title: "The first picture of a black hole",
    line: "The Event Horizon Telescope shows the shadow of the black hole in the galaxy M87.",
    clockNote: "Washington time",
    source: "https://www.cfa.harvard.edu/news/press-conference-first-result-event-horizon-telescope-eht-project",
    words: {
      ar: { title: "أول صورة لثقب أسود", line: "تلسكوب أفق الحدث يُظهر ظل الثقب الأسود في المجرة M87.", clockNote: "بتوقيت واشنطن" },
      fr: { title: "La première image d'un trou noir", line: "L'Event Horizon Telescope montre l'ombre du trou noir de la galaxie M87.", clockNote: "Heure de Washington" },
      es: { title: "La primera imagen de un agujero negro", line: "El Event Horizon Telescope muestra la sombra del agujero negro de la galaxia M87.", clockNote: "Hora de Washington" },
      zh: { title: "第一张黑洞照片", line: "事件视界望远镜公布了星系 M87 中黑洞的阴影。", clockNote: "华盛顿时间" },
      ja: { title: "初めて撮影されたブラックホール", line: "イベント・ホライズン・テレスコープが、銀河M87のブラックホールの影を公開する。", clockNote: "ワシントン時間" },
    },
  },
  {
    id: "unix-billion",
    kind: "history",
    group: "science",
    date: "2001-09-09",
    clock: "01:46",
    title: "A billion seconds of Unix time",
    line: "The Unix clock, counting seconds from 1 January 1970, reaches 1,000,000,000.",
    clockNote: "In UTC",
    source: "https://en.wikipedia.org/wiki/Unix_time",
    words: {
      ar: { title: "مليار ثانية بتوقيت يونكس", line: "ساعة يونكس، التي تعدّ الثواني منذ 1 يناير 1970، تبلغ 1,000,000,000.", clockNote: "بالتوقيت العالمي" },
      fr: { title: "Un milliard de secondes Unix", line: "L'horloge Unix, qui compte les secondes depuis le 1er janvier 1970, atteint 1 000 000 000.", clockNote: "En UTC" },
      es: { title: "Mil millones de segundos Unix", line: "El reloj Unix, que cuenta los segundos desde el 1 de enero de 1970, llega a 1 000 000 000.", clockNote: "En UTC" },
      zh: { title: "十亿秒的 Unix 时间", line: "从 1970 年 1 月 1 日起计秒的 Unix 时钟，走到了 1000000000。", clockNote: "世界协调时" },
      ja: { title: "Unix時間の10億秒", line: "1970年1月1日から秒を数えるUnixの時計が、1000000000に達する。", clockNote: "UTC" },
    },
  },
  {
    id: "unix-1234567890",
    kind: "history",
    group: "science",
    date: "2009-02-13",
    clock: "23:31",
    title: "1234567890",
    line: "The Unix clock reads the digits in order.",
    clockNote: "In UTC",
    source: "https://en.wikipedia.org/wiki/Unix_time",
    words: {
      ar: { title: "1234567890", line: "ساعة يونكس تعرض الأرقام بالترتيب.", clockNote: "بالتوقيت العالمي" },
      fr: { title: "1234567890", line: "L'horloge Unix affiche les chiffres dans l'ordre.", clockNote: "En UTC" },
      es: { title: "1234567890", line: "El reloj Unix muestra las cifras en orden.", clockNote: "En UTC" },
      zh: { title: "1234567890", line: "Unix 时钟显示的数字依次排列。", clockNote: "世界协调时" },
      ja: { title: "1234567890", line: "Unixの時計が、数字を順番どおりに表示する。", clockNote: "UTC" },
    },
  },
  {
    id: "live-aid",
    kind: "history",
    group: "culture",
    date: "1985-07-13",
    clock: "12:00",
    title: "Live Aid begins",
    line: "Wembley opens the concert for famine relief in Ethiopia, watched around the world.",
    clockNote: "London time",
    source: "https://en.wikipedia.org/wiki/Live_Aid",
    words: {
      ar: { title: "بداية حفل لايف إيد", line: "ملعب ويمبلي يفتتح الحفل الخيري لإغاثة المجاعة في إثيوبيا، ويتابعه العالم.", clockNote: "بتوقيت لندن" },
      fr: { title: "Le début de Live Aid", line: "Wembley ouvre le concert pour les victimes de la famine en Éthiopie, suivi dans le monde entier.", clockNote: "Heure de Londres" },
      es: { title: "Comienza el Live Aid", line: "Wembley abre el concierto en favor de las víctimas del hambre en Etiopía, seguido en todo el mundo.", clockNote: "Hora de Londres" },
      zh: { title: "Live Aid 义演开场", line: "温布利球场拉开为埃塞俄比亚饥荒筹款的演唱会序幕，全世界同步收看。", clockNote: "伦敦时间" },
      ja: { title: "ライヴ・エイド開幕", line: "ウェンブリー・スタジアムが、エチオピアの飢饉を救うコンサートの幕を開け、世界中が見守る。", clockNote: "ロンドン時間" },
    },
  },
  {
    id: "beijing-2008",
    kind: "history",
    group: "culture",
    date: "2008-08-08",
    clock: "20:08",
    title: "The Beijing Olympics open",
    line: "The opening ceremony begins at the lucky minute: 20:08 on 08/08/08.",
    clockNote: "Beijing time",
    source: "https://en.wikipedia.org/wiki/2008_Summer_Olympics_opening_ceremony",
    words: {
      ar: { title: "افتتاح أولمبياد بكين", line: "يبدأ حفل افتتاح دورة بكين في الدقيقة المحظوظة: 20:08 يوم 08/08/08.", clockNote: "بتوقيت بكين" },
      fr: { title: "L'ouverture des Jeux de Pékin", line: "La cérémonie d'ouverture commence à la minute porte-bonheur\u00a0: 20:08 le 08/08/08.", clockNote: "Heure de Pékin" },
      es: { title: "La apertura de los Juegos de Pekín", line: "La ceremonia de apertura empieza en el minuto de la suerte: las 20:08 del 08/08/08.", clockNote: "Hora de Pekín" },
      zh: { title: "北京奥运会开幕", line: "开幕式在吉祥的那一分钟开始：08/08/08 的 20:08。", clockNote: "北京时间" },
      ja: { title: "北京オリンピック開幕", line: "開会式が縁起のよい1分に始まる。08/08/08の20:08。", clockNote: "北京時間" },
    },
  },
  {
    id: "saudi-argentina",
    kind: "history",
    group: "culture",
    date: "2022-11-22",
    clock: "13:00",
    title: "Kick-off: Saudi Arabia v Argentina",
    line: "The match Saudi Arabia won 2–1 at Lusail, one of the great upsets of the World Cup.",
    clockNote: "Qatar time",
    source: "https://en.wikipedia.org/wiki/2022_FIFA_World_Cup_Group_C",
    words: {
      ar: { title: "انطلاق مباراة السعودية والأرجنتين", line: "المباراة التي فازت بها السعودية 2-1 في لوسيل، من أكبر مفاجآت كأس العالم.", clockNote: "بتوقيت قطر" },
      fr: { title: "Coup d'envoi\u00a0: Arabie saoudite-Argentine", line: "Le match que l'Arabie saoudite a remporté 2-1 à Lusail, l'une des grandes surprises de la Coupe du monde.", clockNote: "Heure du Qatar" },
      es: { title: "Saque inicial: Arabia Saudita–Argentina", line: "El partido que Arabia Saudita ganó 2-1 en Lusail, una de las grandes sorpresas de los Mundiales.", clockNote: "Hora de Catar" },
      zh: { title: "开球：沙特阿拉伯对阵阿根廷", line: "沙特阿拉伯在卢赛尔以 2 比 1 获胜，是世界杯历史上最大的冷门之一。", clockNote: "卡塔尔时间" },
      ja: { title: "キックオフ：サウジアラビア対アルゼンチン", line: "サウジアラビアがルサイルで2対1と勝った試合。ワールドカップ屈指の番狂わせ。", clockNote: "カタール時間" },
    },
  },
  {
    id: "morocco-portugal",
    kind: "history",
    group: "culture",
    date: "2022-12-10",
    clock: "18:00",
    title: "Kick-off: Morocco v Portugal",
    line: "Morocco beat Portugal 1–0 and become the first African team in a World Cup semi-final.",
    clockNote: "Qatar time",
    source: "https://en.wikipedia.org/wiki/2022_FIFA_World_Cup_knockout_stage",
    words: {
      ar: { title: "انطلاق مباراة المغرب والبرتغال", line: "المغرب يهزم البرتغال 1-0 ويصبح أول منتخب إفريقي في نصف نهائي كأس العالم.", clockNote: "بتوقيت قطر" },
      fr: { title: "Coup d'envoi\u00a0: Maroc-Portugal", line: "Le Maroc bat le Portugal 1-0 et devient la première équipe africaine en demi-finale d'une Coupe du monde.", clockNote: "Heure du Qatar" },
      es: { title: "Saque inicial: Marruecos–Portugal", line: "Marruecos vence a Portugal 1-0 y es el primer equipo africano en unas semifinales de un Mundial.", clockNote: "Hora de Catar" },
      zh: { title: "开球：摩洛哥对阵葡萄牙", line: "摩洛哥以 1 比 0 击败葡萄牙，成为首支闯入世界杯四强的非洲球队。", clockNote: "卡塔尔时间" },
      ja: { title: "キックオフ：モロッコ対ポルトガル", line: "モロッコがポルトガルに1対0で勝ち、アフリカ勢として初めてワールドカップ準決勝に進む。", clockNote: "カタール時間" },
    },
  },
  {
    id: "world-cup-final-2022",
    kind: "history",
    group: "culture",
    date: "2022-12-18",
    clock: "18:00",
    title: "Kick-off: the 2022 World Cup final",
    line: "Argentina and France play the final at Lusail; Argentina win on penalties after 3–3.",
    clockNote: "Qatar time",
    source: "https://en.wikipedia.org/wiki/2022_FIFA_World_Cup_final",
    words: {
      ar: { title: "انطلاق نهائي كأس العالم 2022", line: "الأرجنتين وفرنسا في نهائي لوسيل، وتفوز الأرجنتين بركلات الترجيح بعد التعادل 3-3.", clockNote: "بتوقيت قطر" },
      fr: { title: "Coup d'envoi\u00a0: la finale de la Coupe du monde 2022", line: "Argentine-France à Lusail\u00a0: l'Argentine l'emporte aux tirs au but après 3-3.", clockNote: "Heure du Qatar" },
      es: { title: "Saque inicial: la final del Mundial 2022", line: "Argentina y Francia juegan la final en Lusail; Argentina gana en los penaltis tras el 3-3.", clockNote: "Hora de Catar" },
      zh: { title: "开球：2022 年世界杯决赛", line: "阿根廷与法国在卢赛尔争夺冠军，3 比 3 战平后阿根廷点球获胜。", clockNote: "卡塔尔时间" },
      ja: { title: "キックオフ：2022年ワールドカップ決勝", line: "アルゼンチンとフランスがルサイルで決勝を戦い、3対3のあとPK戦でアルゼンチンが勝つ。", clockNote: "カタール時間" },
    },
  },
  {
    id: "one-one-one",
    kind: "calendar",
    group: "calendar",
    date: "2001-01-01",
    clock: "01:01",
    title: "01:01 on 1 January 2001",
    line: "01 01 01, and the minute that matches.",
    clockNote: null,
    source: null,
    words: {
      ar: { title: "01:01 في 1 يناير 2001", line: "01 01 01، والدقيقة التي توافقها.", clockNote: null },
      fr: { title: "01:01 le 1er janvier 2001", line: "01 01 01, et la minute qui lui répond.", clockNote: null },
      es: { title: "Las 01:01 del 1 de enero de 2001", line: "01 01 01, y el minuto que le corresponde.", clockNote: null },
      zh: { title: "2001年1月1日的 01:01", line: "01 01 01，以及与它相配的那一分钟。", clockNote: null },
      ja: { title: "2001年1月1日の01:01", line: "01 01 01、そしてそれにそろう1分。", clockNote: null },
    },
  },
  {
    id: "palindrome-2002",
    kind: "calendar",
    group: "calendar",
    date: "2002-02-20",
    clock: "20:02",
    title: "20:02 on 20 February 2002",
    line: "Read as 20:02 20/02/2002, it is the same from either end.",
    clockNote: null,
    source: null,
    words: {
      ar: { title: "20:02 في 20 فبراير 2002", line: "20:02 20/02/2002: تُقرأ من الطرفين كما هي.", clockNote: null },
      fr: { title: "20:02 le 20 février 2002", line: "20:02 20/02/2002\u00a0: le même texte, lu dans un sens ou dans l'autre.", clockNote: null },
      es: { title: "Las 20:02 del 20 de febrero de 2002", line: "20:02 20/02/2002: igual leído de un extremo o del otro.", clockNote: null },
      zh: { title: "2002年2月20日的 20:02", line: "20:02 20/02/2002，从哪一端读都一样。", clockNote: null },
      ja: { title: "2002年2月20日の20:02", line: "20:02 20/02/2002。どちらの端から読んでも同じ。", clockNote: null },
    },
  },
  {
    id: "eight-eight-eight",
    kind: "calendar",
    group: "calendar",
    date: "2008-08-08",
    clock: "08:08",
    title: "08:08 on 8 August 2008",
    line: "08 08 08, at 08:08: the eights lined up.",
    clockNote: null,
    source: null,
    words: {
      ar: { title: "08:08 في 8 أغسطس 2008", line: "08 08 08 في الساعة 08:08: ثمانيات متراصّة.", clockNote: null },
      fr: { title: "08:08 le 8 août 2008", line: "08 08 08 à 08:08\u00a0: les huit alignés.", clockNote: null },
      es: { title: "Las 08:08 del 8 de agosto de 2008", line: "08 08 08 a las 08:08: los ochos alineados.", clockNote: null },
      zh: { title: "2008年8月8日的 08:08", line: "08 08 08，08:08，一连串的八。", clockNote: null },
      ja: { title: "2008年8月8日の08:08", line: "08 08 08の08:08、八がずらりと並ぶ。", clockNote: null },
    },
  },
  {
    id: "ten-ten-ten",
    kind: "calendar",
    group: "calendar",
    date: "2010-10-10",
    clock: "10:10",
    title: "10:10 on 10 October 2010",
    line: "10 10 10, at 10:10.",
    clockNote: null,
    source: null,
    words: {
      ar: { title: "10:10 في 10 أكتوبر 2010", line: "10 10 10 في الساعة 10:10.", clockNote: null },
      fr: { title: "10:10 le 10 octobre 2010", line: "10 10 10 à 10:10.", clockNote: null },
      es: { title: "Las 10:10 del 10 de octubre de 2010", line: "10 10 10 a las 10:10.", clockNote: null },
      zh: { title: "2010年10月10日的 10:10", line: "10 10 10，10:10。", clockNote: null },
      ja: { title: "2010年10月10日の10:10", line: "10 10 10の10:10。", clockNote: null },
    },
  },
  {
    id: "one-to-eight",
    kind: "calendar",
    group: "calendar",
    date: "1978-06-05",
    clock: "12:34",
    title: "12:34 on 5 June 1978",
    line: "12:34 5/6/78, as the day-first world writes it: the digits one to eight in order.",
    clockNote: null,
    source: null,
    words: {
      ar: { title: "12:34 في 5 يونيو 1978", line: "12:34 5/6/78 كما يُكتب بالأيام أولًا: الأرقام من 1 إلى 8 بالترتيب.", clockNote: null },
      fr: { title: "12:34 le 5 juin 1978", line: "12:34 5/6/78, écrit comme on le fait en France\u00a0: les chiffres de 1 à 8 dans l'ordre.", clockNote: null },
      es: { title: "Las 12:34 del 5 de junio de 1978", line: "12:34 5/6/78, escrito con el día primero: las cifras del 1 al 8 en orden.", clockNote: null },
      zh: { title: "1978年6月5日的 12:34", line: "按日在前的写法是 12:34 5/6/78：数字 1 到 8 依次排列。", clockNote: null },
      ja: { title: "1978年6月5日の12:34", line: "日を先に書くと12:34 5/6/78。1から8までの数字が順に並ぶ。", clockNote: null },
    },
  },
];

/** The six the home page shows, in its order: both kinds, the best known first. */
export const HOME_MOMENTS = ["first-step", "everest", "iphone", "year-2000", "eleven-eleven", "pi"] as const;

export function momentsOfKind(kind: MomentKind): Moment[] {
  return MOMENTS.filter((moment) => moment.kind === kind);
}

/** A group's moments, the oldest first. */
export function momentsOfGroup(group: MomentGroup): Moment[] {
  return MOMENTS.filter((moment) => moment.group === group).sort((a, b) => a.date.localeCompare(b.date) || a.clock.localeCompare(b.clock));
}

/**
 * The six the home page shows, from the moments still free: the best known first as listed,
 * and where one has been claimed the next of the rest, in the list's order, takes its place.
 */
export function homeMoments(available: readonly Moment[] = MOMENTS): Moment[] {
  const free = new Set(available.map((moment) => moment.id));
  const listed = HOME_MOMENTS.filter((id) => free.has(id)).map((id) => {
    const moment = MOMENTS.find((candidate) => candidate.id === id);
    if (moment === undefined) throw new Error(`the home page names a moment the list does not hold: ${id}`);
    return moment;
  });
  const rest = available.filter((moment) => !(HOME_MOMENTS as readonly string[]).includes(moment.id));
  return [...listed, ...rest].slice(0, HOME_MOMENTS.length);
}

/** A moment's words in the page's language. */
export function momentWords(moment: Moment, language: SiteLanguage = "en"): MomentWords {
  return language === "en" ? moment : moment.words[language];
}

export function momentMinute(moment: Moment): number {
  return clockToMinuteIndex(moment.clock);
}

/** The moment a minute is known for, for its own page; null for almost every minute there is. */
export function momentAt(date: CalendarDate, minuteIndex: number): Moment | null {
  return MOMENTS.find((moment) => moment.date === date && momentMinute(moment) === minuteIndex) ?? null;
}
