import type { PersonalOccasion } from "@/lib/occasions/types";

// Personal occasions, offered on any date, in the order of the occasions spec.

function personal(id: string, en: string, ar: string, fr: string, es: string, zh: string, ja: string): PersonalOccasion {
  return { kind: "personal", id, names: { en, ar, fr, es, zh, ja } };
}

export const PERSONAL_OCCASIONS: readonly PersonalOccasion[] = [
  personal("birth", "A birth", "ولادة", "Une naissance", "Un nacimiento", "出生", "誕生"),
  personal("birthday", "A birthday", "عيد ميلاد", "Un anniversaire", "Un cumpleaños", "生日", "誕生日"),
  personal("adoption", "An adoption", "تبنٍّ", "Une adoption", "Una adopción", "领养", "養子縁組"),
  personal("christening", "A christening", "معمودية", "Un baptême", "Un bautizo", "洗礼", "洗礼"),
  personal("bar-bat-mitzvah", "A bar or bat mitzvah", "بار متسفا أو بات متسفا", "Une bar ou bat mitzvah", "Un bar o bat mitzvá", "犹太成人礼", "バル・ミツワー / バト・ミツワー"),
  personal("quinceanera", "A quinceañera", "حفل الخامسة عشرة (كينسينيرا)", "Une quinceañera", "Una quinceañera", "十五岁成人礼", "キンセアニェーラ"),
  personal("first-day-of-school", "A first day of school", "أول يوم في المدرسة", "Un premier jour d'école", "Un primer día de colegio", "开学第一天", "初登校の日"),
  personal("graduation", "A graduation", "تخرّج", "Une remise de diplôme", "Una graduación", "毕业", "卒業"),
  personal("first-meeting", "A first meeting", "أول لقاء", "Une première rencontre", "Un primer encuentro", "初次相遇", "初めての出会い"),
  personal("engagement", "An engagement", "خطوبة", "Des fiançailles", "Un compromiso", "订婚", "婚約"),
  personal("wedding", "A wedding", "زفاف", "Un mariage", "Una boda", "婚礼", "結婚式"),
  personal("anniversary", "An anniversary", "ذكرى سنوية", "Une date anniversaire", "Un aniversario", "纪念日", "記念日"),
  personal("journey", "A journey", "رحلة", "Un voyage", "Un viaje", "旅程", "旅"),
  personal("pilgrimage", "A pilgrimage", "رحلة حج أو عمرة أو زيارة", "Un pèlerinage", "Una peregrinación", "朝圣", "巡礼"),
  personal("new-home", "A new home", "منزل جديد", "Une nouvelle maison", "Un nuevo hogar", "新家", "新居"),
  personal("new-pet", "A new pet", "حيوان أليف جديد", "Un nouvel animal de compagnie", "Una nueva mascota", "新宠物", "新しいペット"),
  personal("new-job", "A new job", "عمل جديد", "Un nouvel emploi", "Un nuevo trabajo", "新工作", "新しい仕事"),
  personal("achievement", "An achievement", "إنجاز", "Une réussite", "Un logro", "成就", "達成"),
  personal("new-citizenship", "A new citizenship", "جنسية جديدة", "Une nouvelle nationalité", "Una nueva nacionalidad", "取得新国籍", "国籍取得"),
  personal("retirement", "A retirement", "تقاعد", "Un départ à la retraite", "Una jubilación", "退休", "退職"),
  personal("in-memory", "In memory", "في الذكرى", "En mémoire", "En memoria", "追思", "追悼"),
];
