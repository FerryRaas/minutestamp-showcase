import type { DatedOccasion, DateRule, LocalizedName } from "@/lib/occasions/types";

// Fixed and computed occasions, in the order of their tables in the occasions spec.

type Options = { readonly isDefault?: boolean; readonly fromYear?: number; readonly skipYears?: readonly number[] };

function dated(id: string, en: string, ar: string, fr: string, es: string, zh: string, ja: string, rule: DateRule, options: Options = {}): DatedOccasion {
  const names: LocalizedName = { en, ar, fr, es, zh, ja };
  return {
    kind: "dated",
    id,
    names,
    rule,
    isDefault: options.isDefault ?? false,
    fromYear: options.fromYear ?? null,
    skipYears: options.skipYears ?? [],
    country: null,
  };
}

const on = (month: number, day: number): DateRule => ({ kind: "fixed", month, day });
const DEFAULT = { isDefault: true } as const;

export const FIXED_OCCASIONS: readonly DatedOccasion[] = [
  dated("new-years-day", "New Year's Day", "رأس السنة الميلادية", "Jour de l'An", "Año Nuevo", "元旦", "元日", on(1, 1), DEFAULT),
  dated("three-kings-day", "Three Kings' Day", "عيد الملوك الثلاثة", "Jour des Rois", "Día de Reyes", "三王节", "三賢王の日", on(1, 6)),
  dated("orthodox-christmas", "Orthodox Christmas", "عيد الميلاد عند الكنائس الشرقية", "Noël orthodoxe", "Navidad ortodoxa", "东正教圣诞节", "正教会のクリスマス", on(1, 7)),
  dated("valentines-day", "Valentine's Day", "عيد الحب", "Saint-Valentin", "San Valentín", "情人节", "バレンタインデー", on(2, 14), DEFAULT),
  dated("leap-day", "Leap Day", "يوم 29 فبراير", "Jour bissextile", "Día bisiesto", "闰日", "うるう日", on(2, 29), DEFAULT),
  dated("international-womens-day", "International Women's Day", "اليوم العالمي للمرأة", "Journée internationale des droits des femmes", "Día Internacional de la Mujer", "国际妇女节", "国際女性デー", on(3, 8), DEFAULT),
  dated("pi-day", "Pi Day", "يوم π", "Journée de Pi", "Día de Pi", "圆周率日", "円周率の日", on(3, 14), { fromYear: 1988 }),
  dated("white-day", "White Day", "اليوم الأبيض", "Journée blanche", "Día Blanco", "白色情人节", "ホワイトデー", on(3, 14), { fromYear: 1978 }),
  dated("saint-patricks-day", "Saint Patrick's Day", "عيد القديس باتريك", "Saint-Patrick", "San Patricio", "圣帕特里克节", "セント・パトリックス・デー", on(3, 17), DEFAULT),
  dated("fathers-day-southern-europe", "Father's Day (Spain, Italy, Portugal)", "عيد الأب", "Fête des pères (Espagne, Italie, Portugal)", "Día del Padre (España, Italia, Portugal)", "父亲节（西班牙、意大利、葡萄牙）", "父の日（スペイン・イタリア・ポルトガル）", on(3, 19)),
  dated("nowruz", "Nowruz", "عيد النوروز", "Norouz", "Nouruz", "诺鲁孜节", "ノウルーズ", on(3, 21), DEFAULT),
  dated("mothers-day-arab-world", "Mother's Day (Arab world)", "عيد الأم", "Fête des mères (monde arabe)", "Día de la Madre (mundo árabe)", "母亲节（阿拉伯世界）", "母の日（アラブ世界）", on(3, 21), { fromYear: 1956 }),
  dated("april-fools-day", "April Fools' Day", "كذبة أبريل", "Poisson d'avril", "Día de las bromas de abril", "愚人节", "エイプリルフール", on(4, 1)),
  dated("songkran", "Songkran", "مهرجان سونغكران", "Songkran", "Songkran", "宋干节", "ソンクラーン", on(4, 13)),
  dated("earth-day", "Earth Day", "يوم الأرض", "Jour de la Terre", "Día de la Tierra", "世界地球日", "アースデー", on(4, 22), { isDefault: true, fromYear: 1970 }),
  dated("international-workers-day", "International Workers' Day", "عيد العمال", "Fête du Travail", "Día Internacional de los Trabajadores", "国际劳动节", "メーデー", on(5, 1), DEFAULT),
  dated("cinco-de-mayo", "Cinco de Mayo", "سينكو دي مايو", "Cinco de Mayo", "Cinco de Mayo", "五月五日节", "シンコ・デ・マヨ", on(5, 5)),
  dated("mothers-day-latin-america", "Mother's Day (Mexico and much of Latin America)", "عيد الأم", "Fête des mères (Mexique et une grande partie de l'Amérique latine)", "Día de la Madre (México y gran parte de América Latina)", "母亲节（墨西哥及拉丁美洲大部分地区）", "母の日（メキシコとラテンアメリカの多くの国）", on(5, 10)),
  dated("international-childrens-day", "International Children's Day", "يوم الطفل العالمي", "Journée internationale de l'enfance", "Día Internacional del Niño", "国际儿童节", "国際子どもの日", on(6, 1)),
  dated("fathers-day-arab-world", "Father's Day (Arab world)", "عيد الأب", "Fête des pères (monde arabe)", "Día del Padre (mundo árabe)", "父亲节（阿拉伯世界）", "父の日（アラブ世界）", on(6, 21)),
  dated("tanabata", "Tanabata", "مهرجان تاناباتا", "Tanabata", "Tanabata", "七夕（日本）", "七夕", on(7, 7)),
  dated("halloween", "Halloween", "الهالوين", "Halloween", "Halloween", "万圣夜", "ハロウィン", on(10, 31), DEFAULT),
  dated("day-of-the-dead", "Day of the Dead", "يوم الموتى", "Jour des Morts", "Día de Muertos", "亡灵节", "死者の日", on(11, 1)),
  dated("singles-day", "Singles' Day", "يوم العزّاب", "Fête des célibataires", "Día de los Solteros", "光棍节", "独身の日", on(11, 11), { fromYear: 1993 }),
  dated("christmas-eve", "Christmas Eve", "ليلة عيد الميلاد", "Réveillon de Noël", "Nochebuena", "平安夜", "クリスマスイブ", on(12, 24), DEFAULT),
  dated("christmas", "Christmas", "عيد الميلاد", "Noël", "Navidad", "圣诞节", "クリスマス", on(12, 25), DEFAULT),
  dated("boxing-day", "Boxing Day", "يوم الهدايا (Boxing Day)", "Boxing Day", "Boxing Day", "节礼日", "ボクシング・デー", on(12, 26)),
  dated("new-years-eve", "New Year's Eve", "ليلة رأس السنة", "Saint-Sylvestre", "Nochevieja", "跨年夜", "大晦日", on(12, 31), DEFAULT),
];

const easter = (offsetDays: number, calendar: "gregorian" | "julian" = "gregorian"): DateRule => ({ kind: "easter", calendar, offsetDays });

export const COMPUTED_OCCASIONS: readonly DatedOccasion[] = [
  dated("march-equinox", "March Equinox", "اعتدال مارس", "Équinoxe de mars", "Equinoccio de marzo", "三月分点", "3月の分点", { kind: "season", month: 3 }, DEFAULT),
  dated("june-solstice", "June Solstice", "انقلاب يونيو", "Solstice de juin", "Solsticio de junio", "六月至点", "6月の至点", { kind: "season", month: 6 }, DEFAULT),
  dated("september-equinox", "September Equinox", "اعتدال سبتمبر", "Équinoxe de septembre", "Equinoccio de septiembre", "九月分点", "9月の分点", { kind: "season", month: 9 }, DEFAULT),
  dated("december-solstice", "December Solstice", "انقلاب ديسمبر", "Solstice de décembre", "Solsticio de diciembre", "十二月至点", "12月の至点", { kind: "season", month: 12 }, DEFAULT),
  dated("easter", "Easter", "عيد الفصح", "Pâques", "Pascua", "复活节", "イースター", easter(0)),
  dated("orthodox-easter", "Orthodox Easter", "عيد الفصح عند الكنائس الشرقية", "Pâques orthodoxe", "Pascua ortodoxa", "东正教复活节", "正教会のイースター", easter(0, "julian")),
  dated("carnival", "Carnival", "الكرنفال", "Carnaval", "Carnaval", "狂欢节", "カーニバル", easter(-47)),
  dated("mothering-sunday", "Mothering Sunday", "عيد الأم في بريطانيا", "Fête des mères (Royaume-Uni)", "Día de la Madre (Reino Unido)", "母亲节（英国）", "母の日（イギリス）", easter(-21)),
  dated("mothers-day", "Mother's Day", "عيد الأم", "Fête des mères", "Día de la Madre", "母亲节", "母の日", { kind: "nth-weekday", month: 5, weekday: 0, nth: 2, offsetDays: 0 }),
  dated("midsummer-eve", "Midsummer Eve", "عشية منتصف الصيف", "Midsommar", "Midsommar", "仲夏节", "夏至祭", { kind: "weekday-on-or-after", month: 6, day: 19, weekday: 5 }),
  dated(
    "oktoberfest-opening",
    "Oktoberfest opening",
    "افتتاح مهرجان أكتوبر",
    "Ouverture de l'Oktoberfest",
    "Inauguración del Oktoberfest",
    "慕尼黑啤酒节开幕",
    "オクトーバーフェスト開幕",
    { kind: "weekday-on-or-after", month: 9, day: 16, weekday: 6 },
    { skipYears: [2020, 2021] },
  ),
  dated("fathers-day", "Father's Day", "عيد الأب", "Fête des pères", "Día del Padre", "父亲节", "父の日", { kind: "nth-weekday", month: 6, weekday: 0, nth: 3, offsetDays: 0 }),
  dated("thanksgiving-us", "Thanksgiving (United States)", "عيد الشكر", "Thanksgiving (États-Unis)", "Acción de Gracias (Estados Unidos)", "感恩节（美国）", "感謝祭（アメリカ）", { kind: "nth-weekday", month: 11, weekday: 4, nth: 4, offsetDays: 0 }),
  dated("thanksgiving-canada", "Thanksgiving (Canada)", "عيد الشكر في كندا", "Action de grâce (Canada)", "Acción de Gracias (Canadá)", "感恩节（加拿大）", "感謝祭（カナダ）", { kind: "nth-weekday", month: 10, weekday: 1, nth: 2, offsetDays: 0 }),
];
