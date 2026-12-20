import { defineCopy, type PluralForms } from "@/lib/i18n/copy";

// The words of `/occasions`, an occasion's page, `/national-days` and a country's page:
// their heads, what a page says in a search
// result, the next date and its price, the years open, and the lists that link on. When an
// occasion falls is worded in lib/occasions/pages.ts. The Arabic is the owner's to review.

const forms = (words: PluralForms): PluralForms => words;

export const OCCASIONS = defineCopy({
  en: {
    index: {
      meta: {
        title: "Occasions",
        description:
          "Valentine's Day, New Year's Eve, Ramadan and the Eids, a birth, a wedding and more, each with a certificate drawn for it. Claim one minute of the occasion; each is entered once.",
      },
      eyebrow: "Occasions",
      title: "A certificate drawn for the occasion",
      lede: "Choose what the minute was, and its certificate is drawn for it. Every design is free: a certificate costs the same, whatever its occasion.",
      groups: {
        year: { title: "Through the year", text: "Each on its day, every year." },
        calendar: { title: "Dated by you", text: "On a calendar the registry does not compute, so you choose the date." },
        life: { title: "Moments of a life", text: "On any date you choose." },
      },
      national: {
        title: "National days",
        text: "The national days of {countries}, each certificate in the colours of the national flag.",
        more: "Every national day, by month",
      },
    },
    national: {
      meta: {
        title: "National days",
        description:
          "The national day of every member and observer state of the United Nations, and of England, Scotland and Wales, by month. Claim one minute of any of them, with a certificate in the colours of the national flag.",
      },
      eyebrow: "National days",
      title: "National days, by month",
      lede: "{countries}: every member and observer state of the United Nations, and the nations of the United Kingdom. Each certificate is drawn in the colours of the national flag, and no flag is drawn.",
      months: "Months",
    },
    countries: forms({ one: "{count} country", other: "{count} countries" }),
    detail: {
      youChoose: "You choose the date",
      anyDate: "Any date",
    },
    page: {
      occasion: "Occasion",
      nationalDay: "National day",
      title: "{name}, to the minute",
      range: "from {start} to 31 December of next year",
      dated: {
        lede: "{when}. Choose the year and the minute, and the registry enters it once, under the name you choose, with a certificate drawn for the occasion.",
        description:
          "{name}: {when}. Claim one minute of it, in any past year or the next, with a certificate drawn for the occasion. Each minute is entered once, under the name you choose.",
      },
      buyerDated: {
        lede: "It follows the {calendar}, which the registry does not compute, so the date is yours to choose: the day it fell, or the day it will. Choose the minute, and the registry enters it once, under the name you choose, with a certificate drawn for the occasion.",
        description:
          "Claim a minute of {name} on the date it fell or will fall, with a certificate drawn for the occasion. You choose the date, since the registry does not compute the {calendar}. Each minute is entered once, under the name you choose.",
      },
      personal: {
        lede: "On any date you choose, {range}. Choose the minute, and the registry enters it once, under the name you choose, with a certificate drawn for the occasion.",
        description:
          "Claim the minute of {name}, on any date {range}, with a certificate drawn for the occasion. Each minute is entered once, under the name you choose.",
      },
      country: {
        lede: "{day}, {when}. Choose the year and the minute, and the registry enters it once, under the name you choose, with a certificate in the colours of the national flag.",
        title: "{country}: {day}, {short}",
        description:
          "{country}: {day}, {when}. Claim one minute of it, in any past year or the next, with a certificate in the colours of the national flag. Each minute is entered once, under the name you choose.",
      },
      calendars: {
        hijri: "Hijri calendar",
        chinese: "Chinese calendar",
        korean: "Korean calendar",
        hindu: "Hindu calendar",
        sikh: "Sikh calendar",
        buddhist: "Buddhist calendar",
        solarHijri: "Solar Hijri calendar",
        hebrew: "Hebrew calendar",
        nepali: "Nepali calendar",
      },
      sampleAlt: "Sample certificate, {name}",
      nearby: {
        year: "Near it in the year",
        calendar: "Also dated by you",
        life: "Other moments of a life",
      },
      chooseNote: {
        personal: "Choose the day, and its 1440 minutes open.",
        calendar: "Choose the day it fell or will fall, and its 1440 minutes open.",
      },
      free: "Every design is free: a certificate costs the same, whatever its occasion.",
      everyOccasion: "Every occasion",
      nationalDays: "National days",
      everyNationalDay: "Every national day",
      occasions: "Occasions",
      alsoIn: "Also in {month}",
      inMonth: "National days in {month}",
    },
    next: {
      today: "Today",
      next: "Next",
      last: "Last",
      price: "A minute of it",
      open: "Open {date}",
      anyDate: "Any date",
      choose: "Choose the date",
    },
    years: {
      title: "Another year",
      titleOf: "{name}, another year",
      text: "Every year open in the registry. Each opens the 1440 minutes of that day.",
    },
    also: {
      title: "Also marked",
      next: "Next: {date}",
      last: "Last: {date}",
    },
  },
  ar: {
    index: {
      meta: {
        title: "المناسبات",
        description:
          "عيد الحب، وليلة رأس السنة، ورمضان والعيدان، والولادة والزفاف وغيرها، ولكل منها شهادة مرسومة لها. سجّل دقيقة واحدة من المناسبة، ولا تُقيَّد الدقيقة إلا مرة واحدة.",
      },
      eyebrow: "المناسبات",
      title: "شهادة مرسومة للمناسبة",
      lede: "اختر ما كانت عليه الدقيقة، فتُرسم شهادتها لها. وكل التصاميم مجانية: الشهادة بالسعر نفسه، أيًّا كانت مناسبتها.",
      groups: {
        year: { title: "على مدار العام", text: "كلٌّ في يومه، كل عام." },
        calendar: { title: "تاريخها باختيارك", text: "على تقويم لا يحسبه السجل، فأنت تختار التاريخ." },
        life: { title: "لحظات من العمر", text: "في أي تاريخ تختاره." },
      },
      national: {
        title: "الأيام الوطنية",
        text: "الأيام الوطنية لـ{countries}، وكل شهادة بألوان العلم الوطني.",
        more: "كل الأيام الوطنية، حسب الشهر",
      },
    },
    national: {
      meta: {
        title: "الأيام الوطنية",
        description:
          "اليوم الوطني لكل دولة عضو أو مراقبة في الأمم المتحدة، ولإنجلترا واسكتلندا وويلز، حسب الشهر. سجّل دقيقة واحدة من أي منها، مع شهادة بألوان العلم الوطني.",
      },
      eyebrow: "الأيام الوطنية",
      title: "الأيام الوطنية، حسب الشهر",
      lede: "{countries}: كل الدول الأعضاء والمراقبة في الأمم المتحدة، ودول المملكة المتحدة. تُرسم كل شهادة بألوان العلم الوطني، ولا يُرسم العلم نفسه.",
      months: "الأشهر",
    },
    countries: forms({ one: "دولة واحدة", two: "دولتين", few: "{count} دول", many: "{count} دولة", other: "{count} دولة" }),
    detail: {
      youChoose: "أنت تختار التاريخ",
      anyDate: "أي تاريخ",
    },
    page: {
      occasion: "مناسبة",
      nationalDay: "يوم وطني",
      title: "{name}، دقيقةً بدقيقة",
      range: "من {start} حتى 31 ديسمبر من العام المقبل",
      dated: {
        lede: "{when}. اختر العام والدقيقة، فيقيّدها السجل مرة واحدة، بالاسم الذي تختاره، مع شهادة مرسومة للمناسبة.",
        description:
          "{name}: {when}. سجّل دقيقة واحدة من هذه المناسبة، في أي عام مضى أو في العام المقبل، مع شهادة مرسومة لها. ولا تُقيَّد الدقيقة إلا مرة واحدة، بالاسم الذي تختاره.",
      },
      buyerDated: {
        lede: "تتبع هذه المناسبة {calendar}، وهو تقويم لا يحسبه السجل، فالتاريخ لك أن تختاره: اليوم الذي وقعت فيه، أو اليوم الذي ستقع فيه. اختر الدقيقة، فيقيّدها السجل مرة واحدة، بالاسم الذي تختاره، مع شهادة مرسومة للمناسبة.",
        description:
          "سجّل دقيقة من {name} في التاريخ الذي وقعت فيه أو ستقع فيه، مع شهادة مرسومة للمناسبة. أنت تختار التاريخ، إذ لا يحسب السجل {calendar}. ولا تُقيَّد الدقيقة إلا مرة واحدة، بالاسم الذي تختاره.",
      },
      personal: {
        lede: "في أي تاريخ تختاره، {range}. اختر الدقيقة، فيقيّدها السجل مرة واحدة، بالاسم الذي تختاره، مع شهادة مرسومة للمناسبة.",
        description:
          "سجّل دقيقة {name}، في أي تاريخ {range}، مع شهادة مرسومة للمناسبة. ولا تُقيَّد الدقيقة إلا مرة واحدة، بالاسم الذي تختاره.",
      },
      country: {
        lede: "{day}، {when}. اختر العام والدقيقة، فيقيّدها السجل مرة واحدة، بالاسم الذي تختاره، مع شهادة بألوان العلم الوطني.",
        title: "{country}: {day}، {short}",
        description:
          "{country}: {day}، {when}. سجّل دقيقة واحدة من هذا اليوم، في أي عام مضى أو في العام المقبل، مع شهادة بألوان العلم الوطني. ولا تُقيَّد الدقيقة إلا مرة واحدة، بالاسم الذي تختاره.",
      },
      calendars: {
        hijri: "التقويم الهجري",
        chinese: "التقويم الصيني",
        korean: "التقويم الكوري",
        hindu: "التقويم الهندوسي",
        sikh: "التقويم السيخي",
        buddhist: "التقويم البوذي",
        solarHijri: "التقويم الهجري الشمسي",
        hebrew: "التقويم العبري",
        nepali: "التقويم النيبالي",
      },
      sampleAlt: "شهادة نموذجية، {name}",
      nearby: {
        year: "قريبة منها في العام",
        calendar: "تاريخها باختيارك أيضًا",
        life: "لحظات أخرى من العمر",
      },
      chooseNote: {
        personal: "اختر اليوم، فتنفتح دقائقه الـ1440.",
        calendar: "اختر اليوم الذي وقعت فيه أو ستقع فيه، فتنفتح دقائقه الـ1440.",
      },
      free: "كل التصاميم مجانية: الشهادة بالسعر نفسه، أيًّا كانت مناسبتها.",
      everyOccasion: "كل المناسبات",
      nationalDays: "الأيام الوطنية",
      everyNationalDay: "كل الأيام الوطنية",
      occasions: "المناسبات",
      alsoIn: "في {month} أيضًا",
      inMonth: "الأيام الوطنية في {month}",
    },
    next: {
      today: "اليوم",
      next: "الموعد القادم",
      last: "آخر مرة",
      price: "سعر الدقيقة",
      open: "افتح يوم {date}",
      anyDate: "أي تاريخ",
      choose: "اختر التاريخ",
    },
    years: {
      title: "عام آخر",
      titleOf: "{name}، في عام آخر",
      text: "كل عام مفتوح في السجل. ويفتح كل منها دقائق ذلك اليوم الـ1440.",
    },
    also: {
      title: "أيام أخرى تحتفل بها",
      next: "القادم: {date}",
      last: "آخر مرة: {date}",
    },
  },
  fr: {
    index: {
      meta: {
        title: "Occasions",
        description:
          "La Saint-Valentin, la Saint-Sylvestre, le ramadan et les Aïds, une naissance, un mariage et bien d'autres, chacune avec un certificat dessiné pour elle. Enregistrez une minute de l'occasion ; chacune n'est inscrite qu'une fois.",
      },
      eyebrow: "Occasions",
      title: "Un certificat dessiné pour l'occasion",
      lede: "Choisissez ce qu'a été la minute, et son certificat est dessiné pour elle. Chaque motif est gratuit : un certificat coûte le même prix, quelle que soit son occasion.",
      groups: {
        year: { title: "Au fil de l'année", text: "Chacune à son jour, chaque année." },
        calendar: { title: "Datées par vous", text: "Sur un calendrier que le registre ne calcule pas : c'est vous qui choisissez la date." },
        life: { title: "Moments d'une vie", text: "À n'importe quelle date de votre choix." },
      },
      national: {
        title: "Fêtes nationales",
        text: "Les fêtes nationales de {countries}, chaque certificat aux couleurs du drapeau national.",
        more: "Toutes les fêtes nationales, par mois",
      },
    },
    national: {
      meta: {
        title: "Fêtes nationales",
        description:
          "La fête nationale de chaque État membre ou observateur des Nations unies, ainsi que de l'Angleterre, de l'Écosse et du pays de Galles, par mois. Enregistrez une minute de n'importe laquelle, avec un certificat aux couleurs du drapeau national.",
      },
      eyebrow: "Fêtes nationales",
      title: "Les fêtes nationales, par mois",
      lede: "{countries} : chaque État membre ou observateur des Nations unies, et les nations du Royaume-Uni. Chaque certificat est dessiné aux couleurs du drapeau national, et aucun drapeau n'est dessiné.",
      months: "Mois",
    },
    countries: forms({ one: "{count} pays", other: "{count} pays" }),
    detail: {
      youChoose: "Vous choisissez la date",
      anyDate: "N'importe quelle date",
    },
    page: {
      occasion: "Occasion",
      nationalDay: "Fête nationale",
      title: "{name}, à la minute près",
      range: "de {start} au 31 décembre de l'année prochaine",
      dated: {
        lede: "{when}. Choisissez l'année et la minute, et le registre l'inscrit une seule fois, au nom que vous choisissez, avec un certificat dessiné pour l'occasion.",
        description:
          "{name} : {when}. Enregistrez-en une minute, n'importe quelle année passée ou la prochaine, avec un certificat dessiné pour l'occasion. Chaque minute n'est inscrite qu'une fois, au nom que vous choisissez.",
      },
      buyerDated: {
        lede: "Sa date suit le {calendar}, que le registre ne calcule pas : c'est donc vous qui la choisissez, le jour où elle est tombée ou celui où elle tombera. Choisissez la minute, et le registre l'inscrit une seule fois, au nom que vous choisissez, avec un certificat dessiné pour l'occasion.",
        description:
          "{name} : enregistrez-en une minute à la date où elle est tombée ou tombera, avec un certificat dessiné pour l'occasion. C'est vous qui choisissez la date, car le registre ne calcule pas le {calendar}. Chaque minute n'est inscrite qu'une fois, au nom que vous choisissez.",
      },
      personal: {
        lede: "À n'importe quelle date de votre choix, {range}. Choisissez la minute, et le registre l'inscrit une seule fois, au nom que vous choisissez, avec un certificat dessiné pour l'occasion.",
        description:
          "{name} : enregistrez-en la minute, à n'importe quelle date {range}, avec un certificat dessiné pour l'occasion. Chaque minute n'est inscrite qu'une fois, au nom que vous choisissez.",
      },
      country: {
        lede: "{day}, {when}. Choisissez l'année et la minute, et le registre l'inscrit une seule fois, au nom que vous choisissez, avec un certificat aux couleurs du drapeau national.",
        title: "{country} : {day}, {short}",
        description:
          "{country} : {day}, {when}. Enregistrez-en une minute, n'importe quelle année passée ou la prochaine, avec un certificat aux couleurs du drapeau national. Chaque minute n'est inscrite qu'une fois, au nom que vous choisissez.",
      },
      calendars: {
        hijri: "calendrier hégirien",
        chinese: "calendrier chinois",
        korean: "calendrier coréen",
        hindu: "calendrier hindou",
        sikh: "calendrier sikh",
        buddhist: "calendrier bouddhiste",
        solarHijri: "calendrier hégirien solaire",
        hebrew: "calendrier hébraïque",
        nepali: "calendrier népalais",
      },
      sampleAlt: "Exemple de certificat, {name}",
      nearby: {
        year: "Proches dans l'année",
        calendar: "Aussi datées par vous",
        life: "Autres moments d'une vie",
      },
      chooseNote: {
        personal: "Choisissez le jour, et ses 1440 minutes s'ouvrent.",
        calendar: "Choisissez la date, passée ou à venir, et ses 1440 minutes s'ouvrent.",
      },
      free: "Chaque motif est gratuit : un certificat coûte le même prix, quelle que soit son occasion.",
      everyOccasion: "Toutes les occasions",
      nationalDays: "Fêtes nationales",
      everyNationalDay: "Toutes les fêtes nationales",
      occasions: "Occasions",
      alsoIn: "Aussi en {month}",
      inMonth: "Fêtes nationales en {month}",
    },
    next: {
      today: "Aujourd'hui",
      next: "Prochaine",
      last: "Dernière",
      price: "Une de ses minutes",
      open: "Ouvrir le {date}",
      anyDate: "N'importe quelle date",
      choose: "Choisir la date",
    },
    years: {
      title: "Une autre année",
      titleOf: "{name}, une autre année",
      text: "Chaque année ouverte au registre. Chacune ouvre les 1440 minutes de ce jour.",
    },
    also: {
      title: "Autres jours célébrés",
      next: "Prochaine : {date}",
      last: "Dernière : {date}",
    },
  },
  es: {
    index: {
      meta: {
        title: "Ocasiones",
        description:
          "San Valentín, Nochevieja, el Ramadán y los Eid, un nacimiento, una boda y mucho más, cada una con un certificado dibujado para ella. Registra un minuto de la ocasión; cada uno se inscribe una sola vez.",
      },
      eyebrow: "Ocasiones",
      title: "Un certificado dibujado para la ocasión",
      lede: "Elige qué fue el minuto y su certificado se dibuja para él. Todos los diseños son gratuitos: un certificado cuesta lo mismo, sea cual sea su ocasión.",
      groups: {
        year: { title: "A lo largo del año", text: "Cada una en su día, todos los años." },
        calendar: { title: "Fechadas por ti", text: "En un calendario que el registro no calcula, así que tú eliges la fecha." },
        life: { title: "Momentos de una vida", text: "En cualquier fecha que elijas." },
      },
      national: {
        title: "Días nacionales",
        text: "Los días nacionales de {countries}, cada certificado con los colores de la bandera nacional.",
        more: "Todos los días nacionales, por mes",
      },
    },
    national: {
      meta: {
        title: "Días nacionales",
        description:
          "El día nacional de cada Estado miembro u observador de las Naciones Unidas, y de Inglaterra, Escocia y Gales, por mes. Registra un minuto de cualquiera de ellos, con un certificado con los colores de la bandera nacional.",
      },
      eyebrow: "Días nacionales",
      title: "Los días nacionales, por mes",
      lede: "{countries}: cada Estado miembro u observador de las Naciones Unidas, y las naciones del Reino Unido. Cada certificado se dibuja con los colores de la bandera nacional, y no se dibuja ninguna bandera.",
      months: "Meses",
    },
    countries: forms({ one: "{count} país", other: "{count} países" }),
    detail: {
      youChoose: "Tú eliges la fecha",
      anyDate: "Cualquier fecha",
    },
    page: {
      occasion: "Ocasión",
      nationalDay: "Día nacional",
      title: "{name}, al minuto",
      range: "desde {start} hasta el 31 de diciembre del año que viene",
      dated: {
        lede: "{when}. Elige el año y el minuto, y el registro lo inscribe una sola vez, con el nombre que elijas, con un certificado dibujado para la ocasión.",
        description:
          "{name}: {when}. Registra un minuto, en cualquier año pasado o el próximo, con un certificado dibujado para la ocasión. Cada minuto se inscribe una sola vez, con el nombre que elijas.",
      },
      buyerDated: {
        lede: "Sigue el {calendar}, que el registro no calcula, así que la fecha la eliges tú: el día en que cayó o el día en que caerá. Elige el minuto, y el registro lo inscribe una sola vez, con el nombre que elijas, con un certificado dibujado para la ocasión.",
        description:
          "Registra un minuto de {name} en la fecha en que cayó o caerá, con un certificado dibujado para la ocasión. Tú eliges la fecha, porque el registro no calcula el {calendar}. Cada minuto se inscribe una sola vez, con el nombre que elijas.",
      },
      personal: {
        lede: "En cualquier fecha que elijas, {range}. Elige el minuto, y el registro lo inscribe una sola vez, con el nombre que elijas, con un certificado dibujado para la ocasión.",
        description:
          "{name}: registra su minuto, en cualquier fecha {range}, con un certificado dibujado para la ocasión. Cada minuto se inscribe una sola vez, con el nombre que elijas.",
      },
      country: {
        lede: "{day}, {when}. Elige el año y el minuto, y el registro lo inscribe una sola vez, con el nombre que elijas, con un certificado con los colores de la bandera nacional.",
        title: "{country}: {day}, {short}",
        description:
          "{country}: {day}, {when}. Registra un minuto, en cualquier año pasado o el próximo, con un certificado con los colores de la bandera nacional. Cada minuto se inscribe una sola vez, con el nombre que elijas.",
      },
      calendars: {
        hijri: "calendario hijrí",
        chinese: "calendario chino",
        korean: "calendario coreano",
        hindu: "calendario hindú",
        sikh: "calendario sij",
        buddhist: "calendario budista",
        solarHijri: "calendario hijrí solar",
        hebrew: "calendario hebreo",
        nepali: "calendario nepalí",
      },
      sampleAlt: "Certificado de ejemplo, {name}",
      nearby: {
        year: "Cerca en el año",
        calendar: "También fechadas por ti",
        life: "Otros momentos de una vida",
      },
      chooseNote: {
        personal: "Elige el día y se abren sus 1440 minutos.",
        calendar: "Elige el día en que cayó o caerá, y se abren sus 1440 minutos.",
      },
      free: "Todos los diseños son gratuitos: un certificado cuesta lo mismo, sea cual sea su ocasión.",
      everyOccasion: "Todas las ocasiones",
      nationalDays: "Días nacionales",
      everyNationalDay: "Todos los días nacionales",
      occasions: "Ocasiones",
      alsoIn: "También en {month}",
      inMonth: "Días nacionales en {month}",
    },
    next: {
      today: "Hoy",
      next: "Próxima",
      last: "Última",
      price: "Un minuto de ella",
      open: "Abrir el {date}",
      anyDate: "Cualquier fecha",
      choose: "Elegir la fecha",
    },
    years: {
      title: "Otro año",
      titleOf: "{name}, otro año",
      text: "Cada año abierto en el registro. Cada uno abre los 1440 minutos de ese día.",
    },
    also: {
      title: "También se celebran",
      next: "Próxima: {date}",
      last: "Última: {date}",
    },
  },
  zh: {
    index: {
      meta: {
        title: "节日与纪念日",
        description:
          "情人节、跨年夜、斋月与开斋节和宰牲节、出生、婚礼等等，每一种都配有专门绘制的证书。登记这个场合中的一分钟；每一分钟只登记一次。",
      },
      eyebrow: "节日与纪念日",
      title: "为这个场合绘制的证书",
      lede: "选择这一分钟是什么时刻，证书就会为它而绘制。所有设计都免费：无论什么场合，证书的价格都一样。",
      groups: {
        year: { title: "一年之中", text: "每年都在各自的日子。" },
        calendar: { title: "由您定日期", text: "依据登记册不推算的历法，所以日期由您选择。" },
        life: { title: "人生时刻", text: "可选任何日期。" },
      },
      national: {
        title: "国庆日",
        text: "{countries}的国庆日，每份证书都采用该国国旗的颜色。",
        more: "按月份查看所有国庆日",
      },
    },
    national: {
      meta: {
        title: "国庆日",
        description:
          "联合国所有会员国和观察员国，以及英格兰、苏格兰和威尔士的国庆日，按月份排列。登记其中任何一天的一分钟，证书采用该国国旗的颜色。",
      },
      eyebrow: "国庆日",
      title: "国庆日，按月份",
      lede: "{countries}：联合国所有会员国和观察员国，以及英国的各组成国。每份证书都以该国国旗的颜色绘制，但不绘制国旗本身。",
      months: "月份",
    },
    countries: forms({ other: "{count} 个国家" }),
    detail: {
      youChoose: "由您选择日期",
      anyDate: "任何日期",
    },
    page: {
      occasion: "场合",
      nationalDay: "国庆日",
      title: "{name}，精确到分钟",
      range: "{start}至明年12月31日",
      dated: {
        lede: "{when}。选择年份和分钟，登记册就会以您选定的名字将它登记一次，并配上为这个场合绘制的证书。",
        description:
          "{name}：{when}。登记其中的一分钟，可以是过去的任何一年，也可以是明年，并配上为这个场合绘制的证书。每一分钟只登记一次，登记在您选定的名字下。",
      },
      buyerDated: {
        lede: "它遵循{calendar}，而登记册不推算这种历法，所以日期由您选择：它曾经落在的日子，或将要到来的日子。选择分钟，登记册就会以您选定的名字将它登记一次，并配上为这个场合绘制的证书。",
        description:
          "在{name}曾经或将要落在的日期登记一分钟，并配上为这个场合绘制的证书。日期由您选择，因为登记册不推算{calendar}。每一分钟只登记一次，登记在您选定的名字下。",
      },
      personal: {
        lede: "日期可选{range}之间的任何一天。选择分钟，登记册就会以您选定的名字将它登记一次，并配上为这个场合绘制的证书。",
        description:
          "登记{name}的那一分钟，日期可选{range}之间的任何一天，并配上为这个场合绘制的证书。每一分钟只登记一次，登记在您选定的名字下。",
      },
      country: {
        lede: "{day}，{when}。选择年份和分钟，登记册就会以您选定的名字将它登记一次，证书采用该国国旗的颜色。",
        title: "{country}：{day}，{short}",
        description:
          "{country}：{day}，{when}。登记其中的一分钟，可以是过去的任何一年，也可以是明年，证书采用该国国旗的颜色。每一分钟只登记一次，登记在您选定的名字下。",
      },
      calendars: {
        hijri: "伊斯兰历",
        chinese: "农历",
        korean: "韩国农历",
        hindu: "印度历",
        sikh: "锡克历",
        buddhist: "佛历",
        solarHijri: "伊朗历",
        hebrew: "希伯来历",
        nepali: "尼泊尔历",
      },
      sampleAlt: "证书样本：{name}",
      nearby: {
        year: "一年中与它相近的",
        calendar: "同样由您定日期的",
        life: "其他人生时刻",
      },
      chooseNote: {
        personal: "选择日期，这一天的 1440 分钟就会开放。",
        calendar: "选择它曾经或将要落在的日子，这一天的 1440 分钟就会开放。",
      },
      free: "所有设计都免费：无论什么场合，证书的价格都一样。",
      everyOccasion: "所有节日与纪念日",
      nationalDays: "国庆日",
      everyNationalDay: "所有国庆日",
      occasions: "节日与纪念日",
      alsoIn: "同在{month}",
      inMonth: "{month}的国庆日",
    },
    next: {
      today: "今天",
      next: "下一次",
      last: "上一次",
      price: "其中一分钟",
      open: "打开{date}",
      anyDate: "任何日期",
      choose: "选择日期",
    },
    years: {
      title: "其他年份",
      titleOf: "{name}，其他年份",
      text: "登记册中开放的每一年。每一年都会打开当天的 1440 分钟。",
    },
    also: {
      title: "该国的其他纪念日",
      next: "下一次：{date}",
      last: "上一次：{date}",
    },
  },
  ja: {
    index: {
      meta: {
        title: "記念日",
        description:
          "バレンタインデー、大晦日、ラマダンと二つのイード、誕生、結婚式など、それぞれに専用の登録証があります。その日の1分を登録できます。どの1分も一度だけ記録されます。",
      },
      eyebrow: "記念日",
      title: "その日のために描かれた登録証",
      lede: "その1分が何の時間だったかを選ぶと、それに合わせた登録証が描かれます。デザインはすべて無料です。どの記念日でも、登録証の料金は変わりません。",
      groups: {
        year: { title: "一年を通して", text: "毎年、それぞれの日に。" },
        calendar: { title: "日付はご自身で", text: "登録簿が計算しない暦に基づくため、日付はご自身で選びます。" },
        life: { title: "人生の節目", text: "お好きな日付で。" },
      },
      national: {
        title: "ナショナルデー",
        text: "{countries}のナショナルデー。登録証はそれぞれの国旗の色で描かれます。",
        more: "月ごとのすべてのナショナルデー",
      },
    },
    national: {
      meta: {
        title: "ナショナルデー",
        description:
          "国連のすべての加盟国とオブザーバー国、そしてイングランド、スコットランド、ウェールズのナショナルデーを月ごとに。どの日の1分も、国旗の色の登録証とともに登録できます。",
      },
      eyebrow: "ナショナルデー",
      title: "月ごとのナショナルデー",
      lede: "{countries}：国連のすべての加盟国とオブザーバー国、そして英国を構成する国々。登録証はそれぞれの国旗の色で描かれ、国旗そのものは描かれません。",
      months: "月",
    },
    countries: forms({ other: "{count}か国" }),
    detail: {
      youChoose: "日付はご自身で選びます",
      anyDate: "いつでも",
    },
    page: {
      occasion: "記念日",
      nationalDay: "ナショナルデー",
      title: "{name}を1分単位で",
      range: "{start}から来年12月31日まで",
      dated: {
        lede: "{when}。年と1分を選ぶと、登録簿がお選びの名前で一度だけ記録し、その日のために描かれた登録証をお届けします。",
        description:
          "{name}：{when}。過去のどの年でも来年でも、その1分を、その日のために描かれた登録証とともに登録できます。どの1分も、お選びの名前で一度だけ記録されます。",
      },
      buyerDated: {
        lede: "{calendar}に従う日で、登録簿はこの暦を計算しません。そのため、日付はご自身で選びます。その日が来た日でも、これから来る日でもかまいません。1分を選ぶと、登録簿がお選びの名前で一度だけ記録し、その日のために描かれた登録証をお届けします。",
        description:
          "{name}が来た日、またはこれから来る日の1分を、その日のために描かれた登録証とともに登録できます。登録簿は{calendar}を計算しないため、日付はご自身で選びます。どの1分も、お選びの名前で一度だけ記録されます。",
      },
      personal: {
        lede: "{range}のお好きな日付で。1分を選ぶと、登録簿がお選びの名前で一度だけ記録し、その日のために描かれた登録証をお届けします。",
        description:
          "{range}のお好きな日付で、{name}の1分を、そのために描かれた登録証とともに登録できます。どの1分も、お選びの名前で一度だけ記録されます。",
      },
      country: {
        lede: "{day}、{when}。年と1分を選ぶと、登録簿がお選びの名前で一度だけ記録し、国旗の色の登録証をお届けします。",
        title: "{country}：{day}、{short}",
        description:
          "{country}：{day}、{when}。過去のどの年でも来年でも、その1分を、国旗の色の登録証とともに登録できます。どの1分も、お選びの名前で一度だけ記録されます。",
      },
      calendars: {
        hijri: "ヒジュラ暦",
        chinese: "中国の旧暦",
        korean: "韓国の旧暦",
        hindu: "ヒンドゥー暦",
        sikh: "シク暦",
        buddhist: "仏暦",
        solarHijri: "イラン暦",
        hebrew: "ユダヤ暦",
        nepali: "ネパール暦",
      },
      sampleAlt: "登録証の見本：{name}",
      nearby: {
        year: "一年のなかで近い日",
        calendar: "ほかにも日付を選ぶ記念日",
        life: "ほかの人生の節目",
      },
      chooseNote: {
        personal: "日付を選ぶと、その日の1440分が開きます。",
        calendar: "その日が来た日、またはこれから来る日を選ぶと、その日の1440分が開きます。",
      },
      free: "デザインはすべて無料です。どの記念日でも、登録証の料金は変わりません。",
      everyOccasion: "すべての記念日",
      nationalDays: "ナショナルデー",
      everyNationalDay: "すべてのナショナルデー",
      occasions: "記念日",
      alsoIn: "同じ{month}に",
      inMonth: "{month}のナショナルデー",
    },
    next: {
      today: "今日",
      next: "次回",
      last: "前回",
      price: "この日の1分",
      open: "{date}を開く",
      anyDate: "いつでも",
      choose: "日付を選ぶ",
    },
    years: {
      title: "ほかの年",
      titleOf: "{name}、ほかの年",
      text: "登録簿で受付中のすべての年。それぞれ、その日の1440分が開きます。",
    },
    also: {
      title: "この国のほかの記念日",
      next: "次回：{date}",
      last: "前回：{date}",
    },
  },
});
