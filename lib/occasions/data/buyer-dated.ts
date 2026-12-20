import type { BuyerCalendar, BuyerDatedOccasion } from "@/lib/occasions/types";

// Occasions on calendars the product does not compute, in the order of the occasions spec.
// The buyer decides which Gregorian date is theirs.

function buyerDated(
  id: string,
  en: string,
  ar: string,
  fr: string,
  es: string,
  zh: string,
  ja: string,
  calendar: BuyerCalendar,
  country: string | null = null,
): BuyerDatedOccasion {
  return { kind: "buyer-dated", id, names: { en, ar, fr, es, zh, ja }, calendar, country };
}

export const BUYER_DATED_OCCASIONS: readonly BuyerDatedOccasion[] = [
  buyerDated("ramadan", "Ramadan", "رمضان", "Ramadan", "Ramadán", "斋月", "ラマダン", "hijri"),
  buyerDated("eid-al-fitr", "Eid al-Fitr", "عيد الفطر", "Aïd el-Fitr", "Eid al-Fitr", "开斋节", "イード・アル＝フィトル", "hijri"),
  buyerDated("eid-al-adha", "Eid al-Adha", "عيد الأضحى", "Aïd al-Adha", "Eid al-Adha", "宰牲节", "イード・アル＝アドハー", "hijri"),
  buyerDated("islamic-new-year", "Islamic New Year", "رأس السنة الهجرية", "Nouvel An islamique", "Año Nuevo islámico", "伊斯兰新年", "イスラム暦の新年", "hijri"),
  buyerDated("mawlid", "Mawlid", "المولد النبوي", "Mawlid", "Mawlid", "圣纪节", "マウリド", "hijri"),
  buyerDated("lunar-new-year", "Lunar New Year", "رأس السنة القمرية", "Nouvel An lunaire", "Año Nuevo lunar", "农历新年", "旧正月", "chinese"),
  buyerDated("dragon-boat-festival", "Dragon Boat Festival", "عيد قوارب التنين", "Fête des bateaux-dragons", "Festival del Bote del Dragón", "端午节", "端午節", "chinese"),
  buyerDated("qixi", "Qixi", "عيد الحب الصيني (تشيشي)", "Qixi", "Qixi", "七夕节", "中国の七夕", "chinese"),
  buyerDated("mid-autumn-festival", "Mid-Autumn Festival", "عيد منتصف الخريف", "Fête de la mi-automne", "Festival del Medio Otoño", "中秋节", "中秋節", "chinese"),
  buyerDated("chuseok", "Chuseok", "عيد تشوسوك", "Chuseok", "Chuseok", "秋夕（韩国）", "チュソク", "korean"),
  buyerDated("diwali", "Diwali", "ديوالي", "Diwali", "Diwali", "排灯节", "ディワリ", "hindu"),
  buyerDated("holi", "Holi", "هولي", "Holi", "Holi", "洒红节", "ホーリー", "hindu"),
  buyerDated("raksha-bandhan", "Raksha Bandhan", "راكشا باندان", "Raksha Bandhan", "Raksha Bandhan", "拉克沙班丹节", "ラクシャ・バンダン", "hindu"),
  buyerDated("ganesh-chaturthi", "Ganesh Chaturthi", "غانيش تشاتورثي", "Ganesh Chaturthi", "Ganesh Chaturthi", "象头神节", "ガネーシャ・チャトゥルティ", "hindu"),
  buyerDated("dussehra", "Dussehra", "دسهرا", "Dussehra", "Dussehra", "十胜节", "ダシャラー", "hindu"),
  buyerDated("vaisakhi", "Vaisakhi", "فيساكي", "Vaisakhi", "Vaisakhi", "维萨基节", "ヴァイサーキー", "sikh"),
  buyerDated("vesak", "Vesak", "عيد فيساك", "Vesak", "Vesak", "卫塞节", "ウェーサーカ祭", "buddhist"),
  buyerDated("yalda-night", "Yalda Night", "ليلة يلدا", "Nuit de Yalda", "Noche de Yalda", "雅尔达之夜", "ヤルダーの夜", "solar-hijri"),
  buyerDated("rosh-hashanah", "Rosh Hashanah", "رأس السنة العبرية", "Roch Hachana", "Rosh Hashaná", "犹太新年", "ローシュ・ハッシャーナー", "hebrew"),
  buyerDated("purim", "Purim", "عيد المساخر (بوريم)", "Pourim", "Purim", "普珥节", "プーリーム", "hebrew"),
  buyerDated("passover", "Passover", "عيد الفصح اليهودي", "Pessah", "Pésaj", "逾越节", "過越祭", "hebrew"),
  buyerDated("hanukkah", "Hanukkah", "عيد الأنوار (حانوكا)", "Hanoukka", "Janucá", "光明节", "ハヌカー", "hebrew"),
  buyerDated("national-il-independence-day", "Independence Day (Israel)", "يوم الاستقلال (إسرائيل)", "Jour de l'Indépendance (Israël)", "Día de la Independencia (Israel)", "独立日（以色列）", "独立記念日（イスラエル）", "hebrew", "IL"),
  buyerDated("national-np-constitution-day", "Constitution Day (Nepal)", "يوم الدستور (نيبال)", "Jour de la Constitution (Népal)", "Día de la Constitución (Nepal)", "宪法日（尼泊尔）", "憲法記念日（ネパール）", "nepali", "NP"),
];
