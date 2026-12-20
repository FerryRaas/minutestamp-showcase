import { defineCopy, type PluralForms } from "@/lib/i18n/copy";

// The words of `/about`: what the registry is
// and is not, and the published price schedule. The figures in the tables are the pricing
// config's, worded by lib/about/schedule.ts; these are the page's own words around them.
// The Arabic is the owner's to review.

const forms = (words: PluralForms): PluralForms => words;

export const ABOUT = defineCopy({
  en: {
    meta: {
      title: "About",
      description: "What MinuteStamp records and what it does not, and its published prices: the price of a minute never falls.",
    },
    eyebrow: "About",
    title: "A registry of minutes",
    lede:
      "MinuteStamp enters one minute of one date at a time, with a certificate for each entry. What follows is what it records, what it does not, and what every minute costs.",
    facts: {
      once: {
        title: "One minute, once",
        text: "Each of a day's {total} minutes can be claimed once, on any date from {start} to 31 December of next year, and another year opens each 1 January. Once a minute is claimed, the grid lights it and the registry refuses it to anyone else.",
      },
      clock: {
        title: "A date and a clock time",
        text: "An entry is the minute as it was lived where it happened: 09:41 in Montreal is entered as 09:41. The registry keeps no time zone, so one entry means the same minute to everyone who reads it.",
      },
      record: {
        title: "A record, not a right",
        text: "An entry records a moment, and a name if its registrant chose to show one. It is a novelty, and confers no legal right, to the minute or to anything else.",
      },
    },
    prices: {
      title: "Prices",
      promise: "The price of a minute never falls.",
      reason:
        "A minute's base price and its date's multiplier never change, and a date's step only rises. So no minute ever costs less than it did, and waiting never makes one cheaper.",
      made: "Three things set a minute's price: the minute itself, the step its date has reached, and the date's place in the calendar.",
      steps: { take: "Take the higher of the minute's price and the step.", multiply: "Multiply it by the date's multiplier, and round to the nearest dollar." },
      minute: { title: "The minute", name: "Minute", which: "Which", perDay: "Per day", price: "Price" },
      step: {
        title: "The step",
        text: "Every date climbs the same steps as it comes closer, and stays on the last once it has passed. A step is a floor under the minute's base price: a minute already above it keeps its price.",
        name: "Step",
        when: "When",
        floor: "Floor",
      },
      date: {
        title: "The date",
        text: "The same in every year, before a date and after it: 14 February is a marquee date in 1987 as in 2027.",
        name: "Date",
        which: "Which",
        multiplier: "Multiplier",
      },
      examples: { title: "Worked examples", minute: "Minute", date: "Date", step: "Step", sum: "Calculation", price: "Price" },
    },
    schedule: {
      minutes: {
        standard: "Every other minute",
        hourMark: "Every hour on the hour",
        hourMarkExcept: "Every hour on the hour, except {minutes}",
      },
      dates: {
        standard: "Standard date",
        standardWhich: "Every other date",
        notable: "Notable date",
        marquee: "Marquee date",
        none: "None",
        edges: "The {edges} day of every month",
        first: "first",
        last: "last",
        dayOfMonth: "every {day}",
        seasons: "the days of the solstices and equinoxes in UTC",
      },
      example: {
        standard: "A standard date",
        away: "{place}, {days} away",
        days: forms({ one: "{count} day", other: "{count} days" }),
      },
      rules: {
        clock: {
          title: "Steps change once a day, at 00:00 Anywhere on Earth.",
          text: "That is 00:00 at UTC−12, or 12:00 UTC, when a date has ended everywhere. One clock prices every visitor, so a minute has one price at any moment, wherever it is seen from.",
        },
        held: {
          title: "A price is held while you pay.",
          text: "It is fixed the moment a claim begins and held for {minutes}, the time checkout allows. Nothing recalculates it in that time.",
        },
        once: {
          title: "A claim is priced once.",
          text: "What a claim costs when it is made is final. A later step changes what the date's other minutes cost, never what was paid.",
        },
        minutes: forms({ one: "{count} minute", other: "{count} minutes" }),
      },
    },
    questions: "Questions",
    note: "What happens to a name on an entry is on the <privacy>Privacy</privacy> page. Prices for anything else the registry offers will be published here before it is offered.",
  },
  ar: {
    meta: {
      title: "عن السجل",
      description: "ما يسجّله MinuteStamp وما لا يسجّله، وأسعاره المعلنة: سعر الدقيقة لا ينخفض أبدًا.",
    },
    eyebrow: "عن السجل",
    title: "سجلّ للدقائق",
    lede:
      "يقيّد MinuteStamp دقيقة واحدة من تاريخ واحد في كل مرة، مع شهادة لكل قيد. وفيما يلي ما يسجّله، وما لا يسجّله، وكم تكلّف كل دقيقة.",
    facts: {
      once: {
        title: "دقيقة واحدة، مرة واحدة",
        text: "تُسجَّل كل دقيقة من دقائق اليوم الـ{total} مرة واحدة، في أي تاريخ من {start} حتى 31 ديسمبر من العام المقبل، ويُفتح عام آخر في 1 يناير من كل عام. وما إن تُسجَّل الدقيقة حتى تضيئها الشبكة، ويرفض السجل تسجيلها لأي أحد بعد ذلك.",
      },
      clock: {
        title: "تاريخ ووقت على الساعة",
        text: "القيد هو الدقيقة كما عيشت في المكان الذي حدثت فيه: الساعة 09:41 في مونتريال تُقيَّد 09:41. ولا يحفظ السجل أي منطقة زمنية، فالقيد الواحد يعني الدقيقة نفسها لكل من يقرؤه.",
      },
      record: {
        title: "قيد، لا حق",
        text: "يوثّق القيد لحظة، واسمًا إن اختار من سجّلها أن يظهره. وهو سجل تذكاري، ولا يترتب عليه أي حق قانوني، لا في الدقيقة ولا في غيرها.",
      },
    },
    prices: {
      title: "الأسعار",
      promise: "سعر الدقيقة لا ينخفض أبدًا.",
      reason:
        "سعر الدقيقة نفسها ومُضاعِف تاريخها لا يتغيران، ودرجة التاريخ لا تفعل إلا أن تصعد. فلا تكلّف أي دقيقة أقل مما كانت تكلّف، والانتظار لا يجعلها أرخص أبدًا.",
      made: "ثلاثة أشياء تحدد سعر الدقيقة: الدقيقة نفسها، والدرجة التي بلغها تاريخها، ومكانة التاريخ في التقويم.",
      steps: { take: "خذ الأكبر من سعر الدقيقة والدرجة.", multiply: "اضربه في مُضاعِف التاريخ، وقرّبه إلى أقرب دولار." },
      minute: { title: "الدقيقة", name: "الدقيقة", which: "أيّها", perDay: "في اليوم", price: "السعر" },
      step: {
        title: "الدرجة",
        text: "يصعد كل تاريخ الدرجات نفسها كلما اقترب، ويبقى على آخرها بعد أن يمضي. والدرجة حدّ أدنى تحت سعر الدقيقة نفسها: فالدقيقة التي يعلو سعرها عليه تحتفظ بسعرها.",
        name: "الدرجة",
        when: "متى",
        floor: "الحد الأدنى",
      },
      date: {
        title: "التاريخ",
        text: "هو نفسه في كل عام، قبل التاريخ وبعده: 14 فبراير يوم استثنائي في 1987 كما في 2027.",
        name: "التاريخ",
        which: "أيّها",
        multiplier: "المُضاعِف",
      },
      examples: { title: "أمثلة محسوبة", minute: "الدقيقة", date: "التاريخ", step: "الدرجة", sum: "الحساب", price: "السعر" },
    },
    schedule: {
      minutes: {
        standard: "كل الدقائق الأخرى",
        hourMark: "رأس كل ساعة",
        hourMarkExcept: "رأس كل ساعة، عدا {minutes}",
      },
      dates: {
        standard: "يوم عادي",
        standardWhich: "كل الأيام الأخرى",
        notable: "يوم مميز",
        marquee: "يوم استثنائي",
        none: "لا شيء",
        edges: "{edges} من كل شهر",
        first: "اليوم الأول",
        last: "اليوم الأخير",
        dayOfMonth: "اليوم {day} من كل شهر",
        seasons: "أيام الانقلابين والاعتدالين بتوقيت UTC",
      },
      example: {
        standard: "يوم عادي",
        away: "{place}، بعد {days}",
        days: forms({ zero: "{count} يوم", one: "يوم واحد", two: "يومين", few: "{count} أيام", many: "{count} يومًا", other: "{count} يوم" }),
      },
      rules: {
        clock: {
          title: "تتغير الدرجات مرة في اليوم، عند 00:00 بتوقيت «أي مكان على الأرض».",
          text: "أي عند 00:00 بتوقيت UTC−12، أو 12:00 بتوقيت UTC، حين يكون التاريخ قد انتهى في كل مكان. ساعة واحدة تسعّر لكل الزوار، فللدقيقة سعر واحد في أي لحظة، أينما شوهدت.",
        },
        held: {
          title: "يبقى السعر ثابتًا ريثما تدفع.",
          text: "يُحدَّد لحظة بدء التسجيل، ويبقى ثابتًا {minutes}، وهي المدة التي تتيحها صفحة الدفع. ولا شيء يعيد حسابه خلالها.",
        },
        once: {
          title: "يُسعَّر التسجيل مرة واحدة.",
          text: "ما يكلّفه التسجيل عند إجرائه نهائي. والدرجة اللاحقة تغيّر سعر دقائق التاريخ الأخرى، ولا تغيّر أبدًا ما دُفع.",
        },
        minutes: forms({ one: "دقيقة واحدة", two: "دقيقتين", few: "{count} دقائق", many: "{count} دقيقة", other: "{count} دقيقة" }),
      },
    },
    questions: "أسئلة",
    note: "ما يحدث للاسم على القيد مبيَّن في صفحة <privacy>الخصوصية</privacy>. وأسعار أي شيء آخر يقدّمه السجل ستُنشر هنا قبل أن يُقدَّم.",
  },
  fr: {
    meta: {
      title: "À propos",
      description: "Ce que MinuteStamp consigne et ce qu'il ne consigne pas, et ses prix publiés : le prix d'une minute ne baisse jamais.",
    },
    eyebrow: "À propos",
    title: "Un registre de minutes",
    lede:
      "MinuteStamp inscrit une minute d'une date à la fois, avec un certificat pour chaque inscription. Voici ce qu'il consigne, ce qu'il ne consigne pas, et ce que coûte chaque minute.",
    facts: {
      once: {
        title: "Une minute, une seule fois",
        text: "Chacune des {total} minutes d'une journée ne peut être enregistrée qu'une fois, à n'importe quelle date du {start} au 31 décembre de l'année prochaine, et une nouvelle année s'ouvre chaque 1er janvier. Une fois une minute enregistrée, la grille l'allume et le registre la refuse à quiconque d'autre.",
      },
      clock: {
        title: "Une date et une heure d'horloge",
        text: "Une inscription, c'est la minute telle qu'elle a été vécue là où elle a eu lieu : 09:41 à Montréal est inscrite 09:41. Le registre ne conserve aucun fuseau horaire, si bien qu'une inscription désigne la même minute pour tous ceux qui la lisent.",
      },
      record: {
        title: "Une trace, pas un droit",
        text: "Une inscription consigne un instant, et un nom si la personne qui l'a enregistrée a choisi de l'afficher. C'est un objet symbolique, qui ne confère aucun droit légal, ni sur la minute ni sur quoi que ce soit d'autre.",
      },
    },
    prices: {
      title: "Prix",
      promise: "Le prix d'une minute ne baisse jamais.",
      reason:
        "Le prix de base d'une minute et le multiplicateur de sa date ne changent jamais, et le palier d'une date ne fait que monter. Aucune minute ne coûte donc jamais moins qu'avant, et attendre ne la rend jamais moins chère.",
      made: "Trois éléments fixent le prix d'une minute : la minute elle-même, le palier atteint par sa date, et la place de la date dans le calendrier.",
      steps: { take: "Prenez le plus élevé du prix de la minute et du palier.", multiply: "Multipliez-le par le multiplicateur de la date, puis arrondissez au dollar le plus proche." },
      minute: { title: "La minute", name: "Minute", which: "Lesquelles", perDay: "Par jour", price: "Prix" },
      step: {
        title: "Le palier",
        text: "Chaque date gravit les mêmes paliers à mesure qu'elle approche, et reste sur le dernier une fois passée. Un palier est un plancher sous le prix de base de la minute : une minute déjà au-dessus garde son prix.",
        name: "Palier",
        when: "Quand",
        floor: "Plancher",
      },
      date: {
        title: "La date",
        text: "La même chaque année, avant une date comme après : le 14 février est une date d'exception en 1987 comme en 2027.",
        name: "Date",
        which: "Lesquelles",
        multiplier: "Multiplicateur",
      },
      examples: { title: "Exemples chiffrés", minute: "Minute", date: "Date", step: "Palier", sum: "Calcul", price: "Prix" },
    },
    schedule: {
      minutes: {
        standard: "Toutes les autres minutes",
        hourMark: "Chaque heure pile",
        hourMarkExcept: "Chaque heure pile, sauf {minutes}",
      },
      dates: {
        standard: "Date ordinaire",
        standardWhich: "Toutes les autres dates",
        notable: "Date remarquable",
        marquee: "Date d'exception",
        none: "Aucune",
        edges: "Le {edges} jour de chaque mois",
        first: "premier",
        last: "dernier",
        dayOfMonth: "chaque {day} du mois",
        seasons: "les jours des solstices et des équinoxes en UTC",
      },
      example: {
        standard: "Une date ordinaire",
        away: "{place}, dans {days}",
        days: forms({ one: "{count} jour", other: "{count} jours" }),
      },
      rules: {
        clock: {
          title: "Les paliers changent une fois par jour, à 00:00 « partout sur Terre ».",
          text: "C'est-à-dire à 00:00 en UTC−12, soit 12:00 UTC, quand une date est terminée partout. Une seule horloge fixe le prix pour tous les visiteurs : une minute a donc un seul prix à tout instant, d'où qu'on la regarde.",
        },
        held: {
          title: "Un prix est bloqué pendant que vous payez.",
          text: "Il est fixé dès qu'un enregistrement commence et bloqué pendant {minutes}, le temps que laisse le paiement. Rien ne le recalcule pendant ce temps.",
        },
        once: {
          title: "Un enregistrement n'a qu'un prix.",
          text: "Ce que coûte un enregistrement au moment où il est fait est définitif. Un palier ultérieur change ce que coûtent les autres minutes de la date, jamais ce qui a été payé.",
        },
        minutes: forms({ one: "{count} minute", other: "{count} minutes" }),
      },
    },
    questions: "Questions",
    note: "Ce qu'il advient d'un nom sur une inscription est expliqué sur la page <privacy>Confidentialité</privacy>. Les prix de tout ce que le registre proposera d'autre seront publiés ici avant d'être proposés.",
  },
  es: {
    meta: {
      title: "Acerca de",
      description: "Lo que MinuteStamp registra y lo que no, y sus precios publicados: el precio de un minuto nunca baja.",
    },
    eyebrow: "Acerca de",
    title: "Un registro de minutos",
    lede:
      "MinuteStamp inscribe un minuto de una fecha cada vez, con un certificado para cada inscripción. A continuación, lo que registra, lo que no y lo que cuesta cada minuto.",
    facts: {
      once: {
        title: "Un minuto, una sola vez",
        text: "Cada uno de los {total} minutos de un día puede registrarse una sola vez, en cualquier fecha desde el {start} hasta el 31 de diciembre del año que viene, y cada 1 de enero se abre un año más. Una vez registrado un minuto, la cuadrícula lo ilumina y el registro se lo niega a cualquier otra persona.",
      },
      clock: {
        title: "Una fecha y una hora de reloj",
        text: "Una inscripción es el minuto tal como se vivió donde ocurrió: las 09:41 en Montreal se inscriben como 09:41. El registro no guarda zona horaria, así que una inscripción significa el mismo minuto para todo el que la lee.",
      },
      record: {
        title: "Una constancia, no un derecho",
        text: "Una inscripción deja constancia de un momento, y de un nombre si quien la registró eligió mostrarlo. Es un objeto simbólico y no confiere ningún derecho legal, ni sobre el minuto ni sobre nada más.",
      },
    },
    prices: {
      title: "Precios",
      promise: "El precio de un minuto nunca baja.",
      reason:
        "El precio base de un minuto y el multiplicador de su fecha nunca cambian, y el escalón de una fecha solo sube. Así que ningún minuto cuesta nunca menos que antes, y esperar nunca lo abarata.",
      made: "Tres cosas fijan el precio de un minuto: el minuto en sí, el escalón que ha alcanzado su fecha y el lugar de la fecha en el calendario.",
      steps: { take: "Toma el mayor entre el precio del minuto y el escalón.", multiply: "Multiplícalo por el multiplicador de la fecha y redondea al dólar más cercano." },
      minute: { title: "El minuto", name: "Minuto", which: "Cuáles", perDay: "Por día", price: "Precio" },
      step: {
        title: "El escalón",
        text: "Cada fecha sube los mismos escalones a medida que se acerca, y se queda en el último una vez pasada. Un escalón es un suelo bajo el precio base del minuto: un minuto que ya está por encima conserva su precio.",
        name: "Escalón",
        when: "Cuándo",
        floor: "Suelo",
      },
      date: {
        title: "La fecha",
        text: "Igual cada año, antes y después de una fecha: el 14 de febrero es una fecha excepcional en 1987 como en 2027.",
        name: "Fecha",
        which: "Cuáles",
        multiplier: "Multiplicador",
      },
      examples: { title: "Ejemplos calculados", minute: "Minuto", date: "Fecha", step: "Escalón", sum: "Cálculo", price: "Precio" },
    },
    schedule: {
      minutes: {
        standard: "Todos los demás minutos",
        hourMark: "Cada hora en punto",
        hourMarkExcept: "Cada hora en punto, salvo {minutes}",
      },
      dates: {
        standard: "Fecha corriente",
        standardWhich: "Todas las demás fechas",
        notable: "Fecha destacada",
        marquee: "Fecha excepcional",
        none: "Ninguna",
        edges: "El {edges} día de cada mes",
        first: "primer",
        last: "último",
        dayOfMonth: "cada día {day}",
        seasons: "los días de los solsticios y equinoccios en UTC",
      },
      example: {
        standard: "Una fecha corriente",
        away: "{place}, dentro de {days}",
        days: forms({ one: "{count} día", other: "{count} días" }),
      },
      rules: {
        clock: {
          title: "Los escalones cambian una vez al día, a las 00:00 «en cualquier lugar de la Tierra».",
          text: "Es decir, a las 00:00 en UTC−12, o a las 12:00 UTC, cuando una fecha ha terminado en todas partes. Un solo reloj fija el precio para todos los visitantes, así que un minuto tiene un único precio en cada momento, se mire desde donde se mire.",
        },
        held: {
          title: "El precio queda fijado mientras pagas.",
          text: "Se fija en el momento en que empieza un registro y se mantiene durante {minutes}, el tiempo que permite el pago. Nada lo recalcula en ese tiempo.",
        },
        once: {
          title: "Un registro tiene un solo precio.",
          text: "Lo que cuesta un registro cuando se hace es definitivo. Un escalón posterior cambia lo que cuestan los demás minutos de la fecha, nunca lo que se pagó.",
        },
        minutes: forms({ one: "{count} minuto", other: "{count} minutos" }),
      },
    },
    questions: "Preguntas",
    note: "Lo que ocurre con un nombre en una inscripción se explica en la página de <privacy>Privacidad</privacy>. Los precios de cualquier otra cosa que ofrezca el registro se publicarán aquí antes de ofrecerla.",
  },
  zh: {
    meta: {
      title: "关于",
      description: "MinuteStamp 登记什么、不登记什么，以及公开的价格：一分钟的价格永不下降。",
    },
    eyebrow: "关于",
    title: "一本分钟的登记册",
    lede:
      "MinuteStamp 每次登记一个日期中的一分钟，每条记录都附有一份证书。下面说明它登记什么、不登记什么，以及每一分钟的价格。",
    facts: {
      once: {
        title: "一分钟，只此一次",
        text: "一天 {total} 分钟中的每一分钟都只能登记一次，日期可以是{start}至明年12月31日之间的任何一天，每年1月1日再开放一年。一分钟一经登记，网格就会点亮它，登记册也不会再让其他任何人登记。",
      },
      clock: {
        title: "日期与钟点",
        text: "一条记录就是那一分钟在发生地的时间：蒙特利尔的 09:41 就登记为 09:41。登记册不记录时区，所以同一条记录对每位读者来说都是同一分钟。",
      },
      record: {
        title: "是记录，不是权利",
        text: "一条记录记下一个时刻；如果登记人选择公开，还会记下一个名字。它是纪念性的，不赋予任何法律权利，无论是对这一分钟，还是对其他任何事物。",
      },
    },
    prices: {
      title: "价格",
      promise: "一分钟的价格永不下降。",
      reason:
        "一分钟的基础价格和其日期的倍数永不改变，日期所处的阶梯只升不降。所以任何一分钟的价格都不会低于从前，等待也永远不会让它更便宜。",
      made: "一分钟的价格由三项决定：分钟本身、其日期已到达的阶梯，以及该日期在日历中的位置。",
      steps: { take: "取分钟价格与阶梯中较高的一项。", multiply: "乘以日期的倍数，再四舍五入到整美元。" },
      minute: { title: "分钟", name: "分钟", which: "哪些", perDay: "每天", price: "价格" },
      step: {
        title: "阶梯",
        text: "每个日期在临近时都登上同样的阶梯，过去之后停在最后一级。阶梯是分钟基础价格之下的底价：已高于底价的分钟保持原价。",
        name: "阶梯",
        when: "何时",
        floor: "底价",
      },
      date: {
        title: "日期",
        text: "每年都一样，无论在日期之前还是之后：2月14日在1987年和在2027年一样，都是重大日期。",
        name: "日期",
        which: "哪些",
        multiplier: "倍数",
      },
      examples: { title: "计算示例", minute: "分钟", date: "日期", step: "阶梯", sum: "算式", price: "价格" },
    },
    schedule: {
      minutes: {
        standard: "其他所有分钟",
        hourMark: "每个整点",
        hourMarkExcept: "每个整点，但 {minutes} 除外",
      },
      dates: {
        standard: "普通日期",
        standardWhich: "其他所有日期",
        notable: "特别日期",
        marquee: "重大日期",
        none: "无",
        edges: "每月的{edges}",
        first: "第一天",
        last: "最后一天",
        dayOfMonth: "每月{day}日",
        seasons: "按 UTC 计算的春分、夏至、秋分和冬至",
      },
      example: {
        standard: "普通日期",
        away: "{place}，距今 {days}",
        days: forms({ other: "{count} 天" }),
      },
      rules: {
        clock: {
          title: "阶梯每天变化一次，时间为 AoE（地球上任何地方）00:00。",
          text: "即 UTC−12 的 00:00，也就是 UTC 的 12:00，此时这个日期在世界各地都已结束。所有访客都按同一个时钟定价，所以无论从哪里看，一分钟在任何时刻都只有一个价格。",
        },
        held: {
          title: "付款期间，价格保持不变。",
          text: "价格在登记开始的那一刻确定，并保留 {minutes}，即结账所允许的时间。在此期间不会重新计算。",
        },
        once: {
          title: "每次登记只定价一次。",
          text: "登记时的价格就是最终价格。之后的阶梯只改变该日期其他分钟的价格，从不改变已付的金额。",
        },
        minutes: forms({ other: "{count} 分钟" }),
      },
    },
    questions: "常见问题",
    note: "记录上的名字会如何处理，请见<privacy>隐私</privacy>页面。登记册今后提供的任何其他服务，都会先在这里公布价格，然后才提供。",
  },
  ja: {
    meta: {
      title: "概要",
      description: "MinuteStampが記録するもの、しないもの、そして公開している料金。1分の料金が下がることはありません。",
    },
    eyebrow: "概要",
    title: "1分ごとの登録簿",
    lede:
      "MinuteStampは、ひとつの日付の1分を、一度にひとつずつ記録し、記録ごとに登録証を発行します。以下では、記録するもの、しないもの、そして1分ごとの料金をご説明します。",
    facts: {
      once: {
        title: "1分を、一度だけ",
        text: "1日{total}分のそれぞれは、{start}から来年12月31日までのどの日付でも、一度だけ登録できます。毎年1月1日には、さらに1年分が開きます。登録された1分はグリッドで光り、登録簿はほかの誰にも登録させません。",
      },
      clock: {
        title: "日付と時刻",
        text: "記録は、その1分が起きた場所の時刻どおりです。モントリオールの09:41は、09:41として記録されます。登録簿はタイムゾーンを持たないため、ひとつの記録は、読む人すべてにとって同じ1分を指します。",
      },
      record: {
        title: "記録であり、権利ではありません",
        text: "記録はひとつの瞬間を記し、登録した人が表示を選んだ場合は名前も記します。記念のためのものであり、その1分にも、ほかの何に対しても、法的な権利は生じません。",
      },
    },
    prices: {
      title: "料金",
      promise: "1分の料金が下がることはありません。",
      reason:
        "1分の基本料金と日付の倍率は変わらず、日付の段階は上がるだけです。ですから、どの1分も以前より安くなることはなく、待っても安くはなりません。",
      made: "1分の料金は3つの要素で決まります。1分そのもの、日付が到達した段階、そして暦のなかでの日付の位置です。",
      steps: { take: "1分の料金と段階のうち、高いほうを取ります。", multiply: "日付の倍率を掛け、1ドル単位に四捨五入します。" },
      minute: { title: "1分", name: "1分", which: "対象", perDay: "1日あたり", price: "料金" },
      step: {
        title: "段階",
        text: "どの日付も、近づくにつれて同じ段階を上り、過ぎたあとは最後の段階にとどまります。段階は1分の基本料金を下支えする最低料金で、すでにそれより高い1分は料金が変わりません。",
        name: "段階",
        when: "時期",
        floor: "最低料金",
      },
      date: {
        title: "日付",
        text: "日付の前でもあとでも、毎年同じです。2月14日は、2027年と同じく1987年でも格別な日付です。",
        name: "日付",
        which: "対象",
        multiplier: "倍率",
      },
      examples: { title: "計算例", minute: "1分", date: "日付", step: "段階", sum: "計算", price: "料金" },
    },
    schedule: {
      minutes: {
        standard: "そのほかのすべての分",
        hourMark: "毎正時",
        hourMarkExcept: "毎正時（{minutes}を除く）",
      },
      dates: {
        standard: "通常の日付",
        standardWhich: "そのほかのすべての日付",
        notable: "特別な日付",
        marquee: "格別な日付",
        none: "なし",
        edges: "毎月の{edges}",
        first: "初日",
        last: "最終日",
        dayOfMonth: "毎月{day}日",
        seasons: "UTCでの春分・夏至・秋分・冬至の日",
      },
      example: {
        standard: "通常の日付",
        away: "{place}、{days}先",
        days: forms({ other: "{count}日" }),
      },
      rules: {
        clock: {
          title: "段階は1日1回、AoE（地球上のどこでも）の00:00に切り替わります。",
          text: "つまりUTC−12の00:00、UTCでは12:00で、その日付が世界中で終わった時点です。すべての訪問者に同じ時計で料金をつけるため、1分の料金は、どこから見てもその時点でひとつだけです。",
        },
        held: {
          title: "お支払いのあいだ、料金は確保されます。",
          text: "登録を始めた時点で確定し、決済に許された{minutes}のあいだ確保されます。そのあいだに再計算されることはありません。",
        },
        once: {
          title: "登録の料金は一度だけ決まります。",
          text: "登録した時点の料金が最終です。あとの段階が変えるのは、その日付のほかの分の料金であり、支払い済みの金額ではありません。",
        },
        minutes: forms({ other: "{count}分" }),
      },
    },
    questions: "よくある質問",
    note: "記録上の名前の扱いについては、<privacy>プライバシー</privacy>のページをご覧ください。登録簿がほかに何かを提供する場合は、その前にここで料金を公開します。",
  },
});
