import { languagesInWords } from "@/lib/certificate/languages";
import type { SiteLanguage } from "@/lib/i18n/languages";

// The questions the home page answers under "Plainly", and /about in full (the architecture spec:
// About carries the FAQ). One list, so the two pages never answer differently. In
// each of the site's languages, French and Spanish, Chinese and Japanese since
// M7.24, the translations the owner's to review.

export type Question = { readonly question: string; readonly answer: string };

export const QUESTIONS: Readonly<Record<SiteLanguage, readonly Question[]>> = {
  en: [
    {
      question: "What do I receive?",
      answer: `An entry in the registry: the date, the minute and its number within the day, on a public page, with the name you chose if you choose to show it. With it comes a certificate in ${languagesInWords()}, to download, print or share.`,
    },
    {
      question: "Can the same minute be claimed twice?",
      answer: "No. Each minute of each date is entered exactly once. Once it is claimed, the grid shows it lit and nobody else can claim it.",
    },
    {
      question: "How far ahead can I claim?",
      answer:
        "To 31 December of next year. Every date from 1 January 1950 up to then is open, and each 1 January another year opens, so there are always between twelve and twenty-four months ahead to choose from. A date that has just opened starts on the lowest step of the price schedule, and like every date, it never gets cheaper.",
    },
    {
      question: "Which time zone is a minute in?",
      answer:
        "None. A minute is entered as the clock read where it happened: if it was 09:41 in Montreal, the entry is 09:41. The registry keeps no time zone, so an entry means the same minute to everyone who reads it, wherever they are.",
    },
    {
      question: "Why does a date cost more as it comes closer?",
      answer:
        "Every date climbs the same published steps as it approaches and passes. The price of a minute never falls, so waiting never makes it cheaper.",
    },
    {
      question: "Can I claim a minute for someone else?",
      answer:
        "Yes. Put their name on the entry, add a line of message if you like, and send them its page or the certificate. Names and messages are reviewed before they appear.",
    },
    {
      question: "Does an entry give any right to the time itself?",
      answer: "No. MinuteStamp is a novelty registry. An entry records a moment and the name attached to it, and confers no legal right.",
    },
  ],
  ar: [
    {
      question: "ماذا أحصل عليه؟",
      answer: `قيدًا في السجل: التاريخ، والدقيقة وترتيبها في يومها، على صفحة عامة، مع الاسم الذي اخترته إن اخترت أن يظهر. ومعه شهادة باللغة ${languagesInWords(undefined, "ar")}، تنزّلها أو تطبعها أو تشاركها.`,
    },
    {
      question: "هل يمكن تسجيل الدقيقة نفسها مرتين؟",
      answer: "لا. تُقيَّد كل دقيقة من كل تاريخ مرة واحدة فقط. وحين تُسجَّل، تظهر مضاءة في الشبكة ولا يستطيع أحد غيرك تسجيلها.",
    },
    {
      question: "إلى متى في المستقبل يمكنني التسجيل؟",
      answer:
        "حتى 31 ديسمبر من العام المقبل. كل تاريخ من 1 يناير 1950 حتى ذلك اليوم مفتوح، وفي كل 1 يناير يُفتح عام آخر، فيبقى أمامك دائمًا ما بين اثني عشر وأربعة وعشرين شهرًا تختار منها. والتاريخ الذي فُتح للتو يبدأ من أدنى درجات جدول الأسعار، ولا يرخص أبدًا، كأي تاريخ آخر.",
    },
    {
      question: "بأي منطقة زمنية تُحسب الدقيقة؟",
      answer:
        "بلا منطقة. تُقيَّد الدقيقة كما كانت الساعة تشير في مكان حدوثها: إن كانت 09:41 في مونتريال، فالقيد 09:41. لا يحفظ السجل منطقة زمنية، فيعني القيد الدقيقة نفسها لكل من يقرؤه، أينما كان.",
    },
    {
      question: "لماذا يرتفع سعر التاريخ كلما اقترب؟",
      answer: "كل تاريخ يصعد الدرجات المعلنة نفسها كلما اقترب ثم مضى. وسعر الدقيقة لا ينخفض أبدًا، فالانتظار لا يجعلها أرخص.",
    },
    {
      question: "هل يمكنني تسجيل دقيقة لشخص آخر؟",
      answer: "نعم. ضع اسمه على القيد، وأضف سطر رسالة إن شئت، وأرسل إليه صفحته أو الشهادة. تُراجَع الأسماء والرسائل قبل أن تظهر.",
    },
    {
      question: "هل يمنح القيد أي حق في الوقت نفسه؟",
      answer: "لا. MinuteStamp سجل تذكاري. يوثّق القيد لحظة والاسم المرتبط بها، ولا يترتب عليه أي حق قانوني.",
    },
  ],
  fr: [
    {
      question: "Que vais-je recevoir ?",
      answer: `Une inscription au registre : la date, la minute et son numéro dans la journée, sur une page publique, avec le nom que vous avez choisi si vous choisissez de l'afficher. Elle s'accompagne d'un certificat en ${languagesInWords(undefined, "fr")}, à télécharger, imprimer ou partager.`,
    },
    {
      question: "La même minute peut-elle être enregistrée deux fois ?",
      answer:
        "Non. Chaque minute de chaque date n'est inscrite qu'une seule fois. Une fois enregistrée, la grille l'affiche allumée et personne d'autre ne peut l'enregistrer.",
    },
    {
      question: "Jusqu'à quand puis-je enregistrer à l'avance ?",
      answer:
        "Jusqu'au 31 décembre de l'année prochaine. Toutes les dates du 1er janvier 1950 jusque-là sont ouvertes, et chaque 1er janvier une nouvelle année s'ouvre : vous avez donc toujours entre douze et vingt-quatre mois devant vous. Une date qui vient d'ouvrir commence au palier le plus bas du barème, et comme toutes les dates, elle ne devient jamais moins chère.",
    },
    {
      question: "Dans quel fuseau horaire est une minute ?",
      answer:
        "Aucun. Une minute est inscrite telle que l'horloge l'indiquait là où elle a eu lieu : s'il était 09:41 à Montréal, l'inscription est 09:41. Le registre ne conserve aucun fuseau horaire, si bien qu'une inscription désigne la même minute pour quiconque la lit, où qu'il soit.",
    },
    {
      question: "Pourquoi une date coûte-t-elle plus cher à mesure qu'elle approche ?",
      answer:
        "Chaque date gravit les mêmes paliers publiés à mesure qu'elle approche puis passe. Le prix d'une minute ne baisse jamais : attendre ne la rend jamais moins chère.",
    },
    {
      question: "Puis-je enregistrer une minute pour quelqu'un d'autre ?",
      answer:
        "Oui. Mettez son nom sur l'inscription, ajoutez une ligne de message si vous le souhaitez, et envoyez-lui sa page ou le certificat. Les noms et les messages sont relus avant d'apparaître.",
    },
    {
      question: "Une inscription donne-t-elle un droit sur le temps lui-même ?",
      answer:
        "Non. MinuteStamp est un registre symbolique. Une inscription consigne un instant et le nom qui y est associé, et ne confère aucun droit légal.",
    },
  ],
  es: [
    {
      question: "¿Qué recibo?",
      answer: `Una inscripción en el registro: la fecha, el minuto y su número dentro del día, en una página pública, con el nombre que elegiste si eliges mostrarlo. La acompaña un certificado en ${languagesInWords(undefined, "es")}, para descargar, imprimir o compartir.`,
    },
    {
      question: "¿Se puede registrar dos veces el mismo minuto?",
      answer:
        "No. Cada minuto de cada fecha se inscribe una sola vez. Una vez registrado, la cuadrícula lo muestra iluminado y nadie más puede registrarlo.",
    },
    {
      question: "¿Con cuánta antelación puedo registrar?",
      answer:
        "Hasta el 31 de diciembre del año que viene. Todas las fechas desde el 1 de enero de 1950 hasta entonces están abiertas, y cada 1 de enero se abre un año más, así que siempre tienes entre doce y veinticuatro meses por delante para elegir. Una fecha recién abierta empieza en el escalón más bajo de la tabla de precios y, como todas las fechas, nunca se abarata.",
    },
    {
      question: "¿En qué zona horaria está un minuto?",
      answer:
        "En ninguna. Un minuto se inscribe tal como marcaba el reloj donde ocurrió: si eran las 09:41 en Montreal, la inscripción es 09:41. El registro no guarda zona horaria, así que una inscripción significa el mismo minuto para todo el que la lea, esté donde esté.",
    },
    {
      question: "¿Por qué una fecha cuesta más a medida que se acerca?",
      answer:
        "Cada fecha sube los mismos escalones publicados a medida que se acerca y pasa. El precio de un minuto nunca baja, así que esperar nunca lo abarata.",
    },
    {
      question: "¿Puedo registrar un minuto para otra persona?",
      answer:
        "Sí. Pon su nombre en la inscripción, añade una línea de mensaje si quieres y envíale su página o el certificado. Los nombres y los mensajes se revisan antes de aparecer.",
    },
    {
      question: "¿Una inscripción da algún derecho sobre el tiempo en sí?",
      answer:
        "No. MinuteStamp es un registro simbólico. Una inscripción deja constancia de un momento y del nombre asociado a él, y no confiere ningún derecho legal.",
    },
  ],
  zh: [
    {
      question: "我会得到什么？",
      answer: `登记册中的一条记录：日期、分钟及其在当天的序号，显示在一个公开页面上；如果您选择公开，还会附上您选定的名字。随附一份证书，语言可选${languagesInWords(undefined, "zh")}，可下载、打印或分享。`,
    },
    {
      question: "同一分钟可以登记两次吗？",
      answer: "不可以。每个日期的每一分钟只登记一次。一旦登记，网格上就会将它点亮，其他人再也无法登记。",
    },
    {
      question: "最远可以提前登记到哪一天？",
      answer:
        "最远到明年12月31日。从1950年1月1日到那一天的每个日期都已开放，每年1月1日再开放一年，所以前方始终有十二到二十四个月可供选择。刚开放的日期从价格表的最低一档起步，而且和所有日期一样，永远不会降价。",
    },
    {
      question: "一分钟按哪个时区计算？",
      answer:
        "不按任何时区。一分钟按事发当地时钟显示的时间登记：如果当时蒙特利尔是 09:41，这条记录就是 09:41。登记册不保存时区，所以无论身在何处，读到这条记录的人看到的都是同一分钟。",
    },
    {
      question: "为什么日期越临近，价格越高？",
      answer: "每个日期在临近和过去时，都会沿着同样公开的阶梯逐级上升。一分钟的价格永远不会下降，所以等待永远不会让它更便宜。",
    },
    {
      question: "我可以为别人登记一分钟吗？",
      answer: "可以。把对方的名字写在记录上，愿意的话再加一句留言，然后把它的页面或证书发给对方。名字和留言在显示之前都会由人工审阅。",
    },
    {
      question: "一条记录是否赋予对时间本身的任何权利？",
      answer: "不。MinuteStamp 是一个纪念性的登记册。一条记录只记下一个时刻以及与之相关的名字，不赋予任何法律权利。",
    },
  ],
  ja: [
    {
      question: "何を受け取れますか？",
      answer: `登録簿への記録です。日付と分、その日の中での番号が公開ページに載り、表示を選んだ場合は選んだ名前も添えられます。あわせて、${languagesInWords(undefined, "ja")}から選べる登録証が付き、ダウンロード、印刷、共有ができます。`,
    },
    {
      question: "同じ1分を2回登録できますか？",
      answer: "できません。各日付の各1分は一度だけ記録されます。登録されるとグリッド上で点灯し、ほかの誰も登録できなくなります。",
    },
    {
      question: "どれくらい先まで登録できますか？",
      answer:
        "来年の12月31日までです。1950年1月1日からその日までのすべての日付が開いており、毎年1月1日にさらに1年分が開くため、いつでも12〜24か月先まで選べます。開いたばかりの日付は料金表のいちばん低い段階から始まり、ほかのすべての日付と同じく、安くなることはありません。",
    },
    {
      question: "1分はどのタイムゾーンで数えますか？",
      answer:
        "どのタイムゾーンでもありません。1分は、それが起きた場所で時計が示していた時刻で記録されます。モントリオールで09:41だったなら、記録も09:41です。登録簿はタイムゾーンを持たないため、ひとつの記録は、どこで読む人にとっても同じ1分を指します。",
    },
    {
      question: "日付が近づくほど高くなるのはなぜですか？",
      answer: "どの日付も、近づき、そして過ぎていくにつれて、公開されている同じ段階を上っていきます。1分の料金が下がることはないので、待っても安くはなりません。",
    },
    {
      question: "ほかの人のために1分を登録できますか？",
      answer: "できます。記録にその人の名前を入れ、よければひと言メッセージを添えて、そのページか登録証を送ってください。名前とメッセージは、表示される前に人が目を通します。",
    },
    {
      question: "記録は、その時間そのものについて何らかの権利を与えますか？",
      answer: "いいえ。MinuteStampは記念の登録簿です。記録はひとつの瞬間とそれに添えられた名前を記すもので、法的な権利は一切生じません。",
    },
  ],
};
