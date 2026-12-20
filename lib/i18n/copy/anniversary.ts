import { defineCopy } from "@/lib/i18n/copy";

// The yearly note: a short email on the date of the
// minute, to the buyer alone and only if they ticked the box on the Review step. The
// Arabic is the owner's to review, and so are the French and Spanish and the
// Chinese and Japanese.

export const ANNIVERSARY = defineCopy({
  en: {
    ask: {
      label: "Remind me on its anniversary",
      note: "One short email a year, on the date, to the address you pay with. Stop it any time from your private page.",
    },
    manage: {
      on: "A short note is sent to you each year on this date.",
      off: "No yearly note is sent.",
      stop: "Stop the yearly note",
      start: "Send me a yearly note",
    },
    mail: {
      subject: "{notation}: the day comes round again",
      intro: "Today is the day of an entry in the registry: minute {time} of {date}, entered under {name}.",
      holds: "The registry still holds it, once, under that name.",
      page: "Its page: {url}",
      manage: "Your private page, where the certificate waits: {url}",
      stop: "You asked for this note each year. To stop it, open the private page above and choose Stop the yearly note.",
    },
  },
  ar: {
    ask: {
      label: "ذكّرني في ذكراها السنوية",
      note: "رسالة قصيرة واحدة كل سنة في هذا التاريخ، إلى البريد الذي تدفع به. أوقفها متى شئت من صفحتك الخاصة.",
    },
    manage: {
      on: "تصلك رسالة قصيرة كل سنة في هذا التاريخ.",
      off: "لا تُرسَل أي رسالة سنوية.",
      stop: "أوقف الرسالة السنوية",
      start: "أرسل لي رسالة سنوية",
    },
    mail: {
      subject: "{notation}: عاد اليوم",
      intro: "اليوم هو يوم قيد في السجل: الدقيقة {time} من يوم {date}، مقيّدة باسم {name}.",
      holds: "ما زال السجل يحفظها، مرة واحدة، بهذا الاسم.",
      page: "صفحتها: {url}",
      manage: "صفحتك الخاصة، حيث تنتظر الشهادة: {url}",
      stop: "طلبتَ هذه الرسالة كل سنة. لإيقافها افتح صفحتك الخاصة واختر «أوقف الرسالة السنوية».",
    },
  },
  fr: {
    ask: {
      label: "Me le rappeler à son anniversaire",
      note: "Un court e-mail par an, à cette date, à l'adresse avec laquelle vous payez. Vous pouvez l'arrêter à tout moment depuis votre page privée.",
    },
    manage: {
      on: "Un court message vous est envoyé chaque année à cette date.",
      off: "Aucun message annuel n'est envoyé.",
      stop: "Arrêter le message annuel",
      start: "M'envoyer un message annuel",
    },
    mail: {
      subject: "{notation} : le jour revient",
      intro: "Aujourd'hui, c'est le jour d'une entrée du registre : la minute {time} du {date}, enregistrée au nom de {name}.",
      holds: "Le registre la garde toujours, une seule fois, sous ce nom.",
      page: "Sa page : {url}",
      manage: "Votre page privée, où le certificat vous attend : {url}",
      stop: "Vous avez demandé ce message chaque année. Pour l'arrêter, ouvrez la page privée ci-dessus et choisissez « Arrêter le message annuel ».",
    },
  },
  es: {
    ask: {
      label: "Recuérdamelo en su aniversario",
      note: "Un correo breve al año, en esa fecha, a la dirección con la que pagas. Puedes pararlo cuando quieras desde tu página privada.",
    },
    manage: {
      on: "Cada año, en esta fecha, se te envía un mensaje breve.",
      off: "No se envía ningún mensaje anual.",
      stop: "Dejar de enviar el mensaje anual",
      start: "Enviarme un mensaje anual",
    },
    mail: {
      subject: "{notation}: vuelve el día",
      intro: "Hoy es el día de una entrada del registro: el minuto {time} del {date}, anotado a nombre de {name}.",
      holds: "El registro la sigue guardando, una sola vez, con ese nombre.",
      page: "Su página: {url}",
      manage: "Tu página privada, donde espera el certificado: {url}",
      stop: "Pediste este mensaje cada año. Para pararlo, abre la página privada de arriba y elige «Dejar de enviar el mensaje anual».",
    },
  },
  zh: {
    ask: {
      label: "在周年那天提醒我",
      note: "每年这一天发一封简短的邮件，发到你付款时用的邮箱。随时可以在你的私人页面停止。",
    },
    manage: {
      on: "每年这一天，你会收到一封简短的邮件。",
      off: "不会发送年度邮件。",
      stop: "停止年度邮件",
      start: "每年给我发邮件",
    },
    mail: {
      subject: "{notation}：这一天又到了",
      intro: "今天是登记簿中一个条目的日子：{date} {time} 这一分钟，登记在 {name} 名下。",
      holds: "登记簿仍然保存着它，只此一次，就在这个名字下。",
      page: "它的页面：{url}",
      manage: "你的私人页面，证书在那里等你：{url}",
      stop: "你要求每年收到这封邮件。想停止，请打开上面的私人页面，选择“停止年度邮件”。",
    },
  },
  ja: {
    ask: {
      label: "記念日にお知らせする",
      note: "毎年その日に、お支払いのメールアドレスへ短いメールを1通お送りします。いつでもご自身のページから止められます。",
    },
    manage: {
      on: "毎年この日に、短いお知らせが届きます。",
      off: "毎年のお知らせは送られません。",
      stop: "毎年のお知らせを止める",
      start: "毎年お知らせを受け取る",
    },
    mail: {
      subject: "{notation}：この日が巡ってきました",
      intro: "今日は登録簿に載っている記録の日です。{date}の{time}の1分が、{name}の名前で登録されています。",
      holds: "登録簿は今もそれを、ただ一度だけ、その名前で保管しています。",
      page: "そのページ：{url}",
      manage: "ご自身のページ（証明書はそこにあります）：{url}",
      stop: "毎年のお知らせをご希望でした。止めるには、上のページを開き「毎年のお知らせを止める」を選んでください。",
    },
  },
});
