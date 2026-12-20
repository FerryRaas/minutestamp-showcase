import { defineCopy, ltr, type PluralForms } from "@/lib/i18n/copy";

// The legal pages' words: the terms,
// the refund rule, what the registry keeps and who handles it, and the privacy page's
// request form. The periods and counts are the configuration's, filled in by lib/legal, so a
// page cannot promise a period the sweep does not keep.
//
// The English text is the one that governs, and the one the lawyer's review reads (open
// question 7); every other language says so at the top of each page (the owner's decision in
// M7.22). The translations change no meaning. Each is the owner's to review: the Arabic,
// the French and Spanish, and the Chinese and Japanese.

const forms = (words: PluralForms): PluralForms => words;

export const LEGAL = defineCopy({
  en: {
    /** Shown on every language's legal pages but English's. */
    translated: "This page is a translation. Where it differs from the <english>English text</english>, the English text prevails.",
    units: {
      hours: forms({ one: "{count} hour", other: "{count} hours" }),
      days: forms({ one: "{count} day", other: "{count} days" }),
      months: forms({ one: "{count} month", other: "{count} months" }),
      minutes: forms({ one: "{count} minute", other: "{count} minutes" }),
    },
    terms: {
      meta: {
        title: "Terms",
        description: "What a MinuteStamp entry is, what it costs, what may be removed, and under whose law the registry is run.",
      },
      eyebrow: "Terms",
      title: "The terms, in plain words",
      lede: "What the registry does and does not do. Prices are on the <about>About</about> page, refunds on the <refunds>Refunds</refunds> page, and names on the <privacy>Privacy</privacy> page.",
      rules: {
        entry: {
          title: "What an entry is",
          text: "MinuteStamp is a novelty registry. An entry records one minute of one date, its number within that day, and the name chosen for it. It gives no legal right of any kind: not to the minute, not to the time it names, and not to anything that happened then. It is a record kept by this site, and it has no standing anywhere else.",
        },
        once: {
          title: "One minute, once",
          text: "Each of a day's 1440 minutes can be claimed once, on any date from 1 January {firstYear} to 31 December of next year; another year opens each 1 January. The registry refuses a second claim on a minute that is taken or being claimed. A minute held for a checkout that is never completed goes free again after the hold runs out.",
        },
        cost: {
          title: "What a claim costs",
          text: "Prices are published in full on the About page, with the rule that sets them. The price of a minute never falls. What a claim costs is fixed the moment the claim is taken, held while checkout runs, and never recalculated afterwards: a later step changes what the date's other minutes cost, never what was paid.",
        },
        names: {
          title: "Names and messages",
          text: "A name and a line of message are shown on an entry only if the registrant chose to show them and a person has read them. Whoever claimed a minute can hide the name again, or show it, at any time from the private link in their receipt. What a name may be: Latin or Arabic letters, Chinese characters or Japanese kana, since those are what the certificate is drawn in.",
        },
        removal: {
          title: "What we may remove",
          text: "We refuse or remove a name or message that is unlawful, that impersonates someone, or that is aimed at a person. Refusing one refunds the entry in full. When something is removed it goes from the entry page and the certificate at once, but copies that messaging apps and social networks already made of a shared link are theirs, and we cannot reach those.",
        },
        closing: {
          title: "If the registry ever closes",
          text: "We intend to keep the registry running. If it ever has to close, we will say so on the site first and leave the certificates downloadable for as long as we can. An entry is a record here, not a promise that outlives the site.",
        },
        law: {
          title: "Where this is run from",
          text: "MinuteStamp is run from Quebec, Canada, and the laws of Quebec apply to it. Payments are taken by Paddle, which is the seller of record for the charge on your statement.",
        },
      },
    },
    refunds: {
      meta: {
        title: "Refunds",
        description: "A refused name is refunded in full. Otherwise, ask within {hours} of paying and the charge is returned.",
      },
      eyebrow: "Refunds",
      title: "When money comes back",
      lede: "A minute is a small thing to buy, and a charge nobody recognises is worse for both of us than a refund. So the rule is short.",
      rules: {
        refused: {
          title: "A name we refuse is refunded in full",
          text: "Every name and message is read by a person before it appears. If yours is not approved, the entry comes back out of the registry, its minute is free again, and the whole charge is returned. You do not have to ask.",
        },
        window: {
          title: "Changed your mind within {hours}",
          text: "Ask within {hours} of paying, for any reason at all, and the charge is returned. The entry comes out of the registry and its minute goes back to whoever wants it next.",
        },
        after: {
          title: "After that, the entry stands",
          text: "Past {hours} there is no refund. The minute was taken out of the registry for good the moment it was paid for, and the certificate was made and delivered.",
        },
      },
      asking: {
        title: "How to ask",
        reply:
          "Reply to the receipt that came with your entry: it reaches us, and it carries the entry's number, which is all we need. If the receipt is gone, write from the <privacy>Privacy</privacy> page and say which minute it was. A person answers.",
        bank: "Please ask us before asking your bank. A dispute takes weeks and costs more than the minute did; a refund takes a day.",
      },
    },
    privacy: {
      meta: {
        title: "Privacy",
        description: "Whether a name shows on an entry is its registrant's choice. How to hide one, and how to ask for one to be removed.",
      },
      eyebrow: "Privacy",
      title: "Names and privacy",
      lede: "An entry records a date, a minute and its number. Whether a name goes with it in public is its registrant's choice, and theirs to change.",
      rules: {
        shows: {
          title: "What the registry shows",
          text: "Every entry shows its date, its minute and its number within the day. A name and a line of message are shown only if the registrant chose to show them when claiming, and only once a person has reviewed them. Unless that choice is made, the entry says Name withheld.",
        },
        certificate: {
          title: "The certificate",
          text: "The certificate that carries a withheld name goes to its registrant alone. The public certificate, the one a shared link previews, carries no name.",
        },
        mind: {
          title: "Changing your mind",
          text: "The receipt for every entry carries a private link. From it, a registrant can hide their name and message at any time, and they leave the site at once.",
        },
        recall: {
          title: "What cannot be recalled",
          text: "When a name is removed, the entry page and its certificate change at once. Copies of a link preview that messaging apps and social networks made before then are held by them; we cannot reach those.",
        },
      },
      ask: {
        title: "Ask us",
        text: "If your name appears on an entry you did not agree to, or you claimed an entry and no longer have its private link, or you have a question about your data, write here. A person reviews every request and acts on it within {days}.",
      },
      kept: {
        title: "What is kept, and for how long",
        rules: {
          entry: {
            title: "An entry",
            text: "Its date, its minute and its number within the day, the name and message given for it, the choices made for its certificate, and for a gift who it is from, for as long as the entry is in the registry. Who a gift is from is printed on its card alone, which only the buyer's private pages show, and never on the entry. The home page's strip of recent entries shows the minute of every entry, and the name only of one whose registrant chose to show it and a person approved.",
          },
          payment: {
            title: "Your email address and the payment",
            text: "The address Paddle passes on when you pay, and the payment's reference, kept with the entry for as long as it exists: to send the receipt, to make a refund, and to answer a dispute.",
          },
          anniversary: {
            title: "A yearly note, if you ask for one",
            text: "If you tick the box on the review step, one short email each year on the date of your minute, to the address Paddle passed on. It carries a link to the entry and to your private page, where you turn it off. It is sent to the buyer alone, never to the person a gift is for, and it stops the moment you turn it off.",
          },
          checkout: {
            title: "A checkout never finished",
            text: "A minute is held for {hold} while you pay. If the payment never comes, what was typed for it is erased {unpaid} after the hold ends.",
          },
          request: {
            title: "A privacy request",
            text: "What you write through this page, and the address to answer you at, deleted {months} after it arrives, once it has been answered.",
          },
          attempts: {
            title: "Repeated attempts",
            text: "So that a script cannot hold every minute of a day, claims and requests are counted per visitor for an hour. What is kept is a keyed fingerprint of the visitor's address, never the address, and it is deleted within {window}.",
          },
          visits: {
            title: "Visits",
            text: "Pages viewed are counted by Vercel Web Analytics, which sets no cookie and keeps no address. For each view it records the page, the country, the kind of device and browser, and the site that sent you, never who you are. A private link, like the one in a receipt, is counted without its key.",
          },
          browser: {
            title: "Your browser",
            text: "The site sets no cookie. It keeps two things in your browser: whether you chose the light or the dark look, and whether you closed its suggestion to read a page in another language, or chose a language yourself, so that it does not suggest one again. Paddle's checkout, which opens only when you pay, is run by Paddle, under Paddle's privacy policy.",
          },
        },
      },
      handled: {
        title: "Who handles it for us",
        rules: {
          paddle: {
            title: "Paddle",
            text: "Takes the payment, as the seller of record for the charge on your statement, under Paddle's privacy policy. It passes on your email address and the payment's reference, never your card.",
          },
          vercel: { title: "Vercel", text: "Hosts the site, and counts its visits." },
          neon: { title: "Neon", text: "Holds the registry's database." },
          resend: { title: "Resend", text: "Sends the receipt, and the notices the registry sends to us." },
          cloudflare: { title: "Cloudflare", text: "Receives the email sent to minutestamp.com addresses, and passes it on to us." },
        },
        /** Law 25 asks that a transfer outside Quebec be said; each of these may hold data abroad. */
        held: "Each of these services may keep what it handles outside Canada, in the United States in particular.",
      },
    },
  },
  ar: {
    translated: "هذه الصفحة ترجمة. وإن اختلفت عن <english>النص الإنجليزي</english>، فالنص الإنجليزي هو المعتمد.",
    units: {
      hours: forms({ one: "ساعة واحدة", two: "ساعتين", few: "{count} ساعات", many: "{count} ساعة", other: "{count} ساعة" }),
      days: forms({ one: "يوم واحد", two: "يومين", few: "{count} أيام", many: "{count} يومًا", other: "{count} يوم" }),
      months: forms({ one: "شهر واحد", two: "شهرين", few: "{count} أشهر", many: "{count} شهرًا", other: "{count} شهر" }),
      minutes: forms({ one: "دقيقة واحدة", two: "دقيقتين", few: "{count} دقائق", many: "{count} دقيقة", other: "{count} دقيقة" }),
    },
    terms: {
      meta: {
        title: "الشروط",
        description: "ما قيد MinuteStamp، وكم يكلّف، وما الذي قد يُزال، وأيّ قانون يسري على السجل.",
      },
      eyebrow: "الشروط",
      title: "الشروط، بكلمات واضحة",
      lede: "ما يفعله السجل وما لا يفعله. الأسعار في صفحة <about>عن السجل</about>، والاسترداد في صفحة <refunds>الاسترداد</refunds>، والأسماء في صفحة <privacy>الخصوصية</privacy>.",
      rules: {
        entry: {
          title: "ما القيد",
          text: "MinuteStamp سجل تذكاري. يدوّن القيد دقيقة واحدة من تاريخ واحد، ورقمها في ذلك اليوم، والاسم الذي اختير لها. ولا يترتب عليه أي حق قانوني من أي نوع: لا في الدقيقة، ولا في الوقت الذي تسمّيه، ولا في أي شيء حدث فيه. هو تدوين يحفظه هذا الموقع، ولا اعتبار له في أي مكان آخر.",
        },
        once: {
          title: "دقيقة واحدة، مرة واحدة",
          text: "تُسجَّل كل دقيقة من دقائق اليوم الـ1440 مرة واحدة، في أي تاريخ من 1 يناير {firstYear} حتى 31 ديسمبر من العام المقبل، ويُفتح عام آخر في 1 يناير من كل عام. ويرفض السجل تسجيلًا ثانيًا لدقيقة مسجّلة أو يجري تسجيلها. والدقيقة المحجوزة لدفع لم يكتمل تعود متاحة بعد انتهاء مدة حجزها.",
        },
        cost: {
          title: "كم يكلّف التسجيل",
          text: "الأسعار منشورة كاملة في صفحة «عن السجل»، مع القاعدة التي تحددها. سعر الدقيقة لا ينخفض أبدًا. ويُثبَّت ما يكلّفه التسجيل لحظة أخذه، ويبقى ثابتًا أثناء الدفع، ولا يُعاد حسابه بعد ذلك: الدرجة اللاحقة تغيّر ما تكلّفه دقائق التاريخ الأخرى، ولا تغيّر ما دُفع أبدًا.",
        },
        names: {
          title: "الأسماء والرسائل",
          text: "لا يظهر على القيد اسم ولا سطر رسالة إلا إذا اختار من سجّل الدقيقة إظهارهما وقرأهما شخص. ومن سجّل دقيقة يستطيع أن يخفي الاسم من جديد، أو يظهره، في أي وقت، من الرابط الخاص في إيصاله. وما يجوز أن يُكتب به الاسم: الحروف اللاتينية أو العربية، أو الحروف الصينية، أو حروف الكانا اليابانية، لأنها الخطوط التي تُرسم بها الشهادة.",
        },
        removal: {
          title: "ما قد نزيله",
          text: "نرفض أو نزيل الاسم أو الرسالة إن كان مخالفًا للقانون، أو ينتحل شخصية أحد، أو يستهدف شخصًا. ورفضُ أيٍّ منهما يردّ مبلغ القيد كاملًا. وما يُزال يختفي من صفحة القيد ومن الشهادة فورًا، أما النسخ التي صنعتها تطبيقات المراسلة والشبكات الاجتماعية من رابط مُشارك فهي عندها، ولا نستطيع الوصول إليها.",
        },
        closing: {
          title: "إن أُغلق السجل يومًا",
          text: "نعتزم أن يبقى السجل قائمًا. وإن اضطر يومًا إلى الإغلاق، فسنعلن ذلك على الموقع أولًا، ونُبقي الشهادات متاحة للتنزيل أطول مدة نستطيعها. القيد تدوين هنا، لا وعد يبقى بعد الموقع.",
        },
        law: {
          title: "من أين يُدار",
          text: "يُدار MinuteStamp من كيبك في كندا، وتسري عليه قوانين كيبك. وتتولى Paddle استلام المدفوعات، وهي البائع الرسمي للمبلغ الظاهر في كشف حسابك.",
        },
      },
    },
    refunds: {
      meta: {
        title: "الاسترداد",
        description: "الاسم المرفوض يُردّ مبلغه كاملًا. وفي غير ذلك، اطلب خلال {hours} من الدفع ويُردّ المبلغ.",
      },
      eyebrow: "الاسترداد",
      title: "متى يُردّ المال",
      lede: "ثمن الدقيقة قليل، وخصمٌ لا يتعرّف عليه أحد أسوأ علينا وعليك من ردّ المبلغ. لذلك القاعدة قصيرة.",
      rules: {
        refused: {
          title: "الاسم الذي نرفضه يُردّ مبلغه كاملًا",
          text: "يقرأ شخصٌ كل اسم وكل رسالة قبل أن يظهر. فإن لم يُقبل اسمك، خرج القيد من السجل، وعادت دقيقته متاحة، ورُدّ المبلغ كله. ولا حاجة إلى أن تطلب.",
        },
        window: {
          title: "غيّرت رأيك خلال {hours}",
          text: "اطلب خلال {hours} من الدفع، لأي سبب كان، ويُردّ المبلغ. ويخرج القيد من السجل، وتعود دقيقته لمن يريدها بعدك.",
        },
        after: {
          title: "بعد ذلك، يبقى القيد",
          text: "بعد {hours} لا يُردّ المبلغ. فقد أُغلقت الدقيقة في السجل أمام غيرك نهائيًا لحظة دفع ثمنها، وصُنعت الشهادة وسُلّمت.",
        },
      },
      asking: {
        title: "كيف تطلب",
        reply:
          "ردّ على الإيصال الذي وصلك مع قيدك: يصل ردّك إلينا، ويحمل رقم القيد، وهذا كل ما نحتاجه. وإن ضاع الإيصال، فاكتب من صفحة <privacy>الخصوصية</privacy> واذكر أي دقيقة كانت. ويجيبك شخص.",
        bank: "من فضلك اطلب منا قبل أن تطلب من مصرفك. الاعتراض على المبلغ يستغرق أسابيع ويكلّف أكثر مما كلّفته الدقيقة؛ أما الاسترداد فيستغرق يومًا.",
      },
    },
    privacy: {
      meta: {
        title: "الخصوصية",
        description: "ظهور الاسم على القيد اختيار من سجّله. كيف يُخفى، وكيف يُطلب حذفه.",
      },
      eyebrow: "الخصوصية",
      title: "الأسماء والخصوصية",
      lede: "يدوّن القيد تاريخًا ودقيقة ورقمها. أما ظهور اسم معه أمام الناس فاختيار من سجّله، وله أن يغيّره.",
      rules: {
        shows: {
          title: "ما يعرضه السجل",
          text: "يعرض كل قيد تاريخه ودقيقته ورقمه في اليوم. ولا يظهر اسم ولا سطر رسالة إلا إذا اختار من سجّل الدقيقة إظهارهما عند التسجيل، وبعد أن يراجعهما شخص. وما لم يُتخذ هذا الاختيار، يظهر القيد بعبارة «الاسم محجوب».",
        },
        certificate: {
          title: "الشهادة",
          text: "الشهادة التي تحمل اسمًا محجوبًا تذهب إلى من سجّل الدقيقة وحده. أما الشهادة العامة، التي تظهر في معاينة الرابط المُشارك، فلا تحمل اسمًا.",
        },
        mind: {
          title: "إن غيّرت رأيك",
          text: "يحمل إيصال كل قيد رابطًا خاصًا. ومنه يستطيع من سجّل الدقيقة أن يخفي اسمه ورسالته في أي وقت، فيختفيان من الموقع فورًا.",
        },
        recall: {
          title: "ما لا يمكن استرجاعه",
          text: "حين يُحذف اسم، تتغير صفحة القيد وشهادته فورًا. أما نسخ معاينة الرابط التي صنعتها تطبيقات المراسلة والشبكات الاجتماعية قبل ذلك فهي عندها، ولا نستطيع الوصول إليها.",
        },
      },
      ask: {
        title: "اكتب إلينا",
        text: "إن ظهر اسمك على قيد لم توافق عليه، أو سجّلت قيدًا ولم يعد معك رابطه الخاص، أو لديك سؤال عن بياناتك، فاكتب هنا. يراجع شخصٌ كل طلب ويتصرف فيه خلال {days}.",
      },
      kept: {
        title: "ما يُحفظ، وإلى متى",
        rules: {
          entry: {
            title: "القيد",
            text: "تاريخه ودقيقته ورقمه في اليوم، والاسم والرسالة اللذان أُعطيا له، وما اختير لشهادته، وممن هو إن كان هدية، ما دام القيد في السجل. واسم المُهدي يُطبع على بطاقة الهدية وحدها، التي لا تعرضها إلا الصفحات الخاصة بمن دفع، ولا يظهر على القيد أبدًا. ويعرض شريط القيود الحديثة في الصفحة الرئيسية دقيقة كل قيد، ولا يعرض الاسم إلا لمن اختار صاحبه إظهاره ووافق عليه شخص.",
          },
          payment: {
            title: "بريدك الإلكتروني والدفع",
            text: "العنوان الذي تمرّره إلينا Paddle حين تدفع، ومرجع الدفع، ويُحفظان مع القيد ما دام موجودًا: لإرسال الإيصال، ولردّ المبلغ، وللرد على أي اعتراض على المبلغ.",
          },
          anniversary: {
            title: "ملاحظة سنوية، إن طلبتها",
            text: "إن علّمتَ المربع في خطوة المراجعة، تصلك رسالة قصيرة واحدة كل سنة في تاريخ دقيقتك، إلى البريد الذي مرّره Paddle. فيها رابط القيد ورابط صفحتك الخاصة التي توقفها منها. تُرسَل إلى المشتري وحده، ولا تُرسَل أبدًا إلى من أُهديت إليه الدقيقة، وتتوقف في اللحظة التي توقفها فيها.",
          },
          checkout: {
            title: "دفع لم يكتمل",
            text: "تُحجز الدقيقة {hold} أثناء الدفع. فإن لم يصل الدفع، يُمحى ما كُتب لها بعد {unpaid} من انتهاء الحجز.",
          },
          request: {
            title: "طلب الخصوصية",
            text: "ما تكتبه عبر هذه الصفحة، والعنوان الذي نجيبك عليه، ويُحذفان بعد {months} من وصول الطلب، متى أُجيب عنه.",
          },
          attempts: {
            title: "المحاولات المتكررة",
            text: "كي لا يحجز برنامج آلي كل دقائق يوم، تُعدّ التسجيلات والطلبات لكل زائر مدة ساعة. وما يُحفظ بصمة مُعمّاة بمفتاح لعنوان الزائر على الشبكة، لا العنوان نفسه أبدًا، وتُحذف خلال {window}.",
          },
          visits: {
            title: "الزيارات",
            text: "تُحصى الصفحات المعروضة بواسطة Vercel Web Analytics، التي لا تضع أي ملف تعريف ارتباط ولا تحفظ أي عنوان. وتسجّل لكل عرض الصفحةَ، والبلد، ونوع الجهاز والمتصفح، والموقع الذي أحالك، ولا تسجّل من أنت أبدًا. والرابط الخاص، مثل الذي في الإيصال، يُحصى دون مفتاحه.",
          },
          browser: {
            title: "متصفحك",
            text: "لا يضع الموقع أي ملف تعريف ارتباط. ويحفظ في متصفحك أمرين: هل اخترت المظهر الفاتح أو الداكن، وهل أغلقت اقتراحه قراءة الصفحة بلغة أخرى أو اخترت لغة بنفسك، كي لا يقترح عليك لغة مرة أخرى. أما نافذة الدفع من Paddle، التي لا تُفتح إلا حين تدفع، فتديرها Paddle، وفق سياسة الخصوصية الخاصة بها.",
          },
        },
      },
      handled: {
        title: "من يتولّاها عنا",
        rules: {
          paddle: {
            title: "Paddle",
            text: "تستلم الدفع، بصفتها البائع الرسمي للمبلغ الظاهر في كشف حسابك، وفق سياسة الخصوصية الخاصة بها. وتمرّر إلينا بريدك الإلكتروني ومرجع الدفع، ولا تمرّر بطاقتك أبدًا.",
          },
          vercel: { title: "Vercel", text: "تستضيف الموقع، وتُحصي زياراته." },
          neon: { title: "Neon", text: "تحفظ قاعدة بيانات السجل." },
          resend: { title: "Resend", text: "ترسل الإيصال، والإشعارات التي يرسلها السجل إلينا." },
          cloudflare: { title: "Cloudflare", text: "تستقبل الرسائل المرسلة إلى عناوين minutestamp.com، وتمرّرها إلينا." },
        },
        held: "قد تحفظ كل خدمة من هذه الخدمات ما تتولاه خارج كندا، وفي الولايات المتحدة خصوصًا.",
      },
    },
  },
  fr: {
    translated: "Cette page est une traduction. Là où elle diffère du <english>texte anglais</english>, le texte anglais prévaut.",
    units: {
      hours: forms({ one: "{count} heure", other: "{count} heures" }),
      days: forms({ one: "{count} jour", other: "{count} jours" }),
      months: forms({ one: "{count} mois", other: "{count} mois" }),
      minutes: forms({ one: "{count} minute", other: "{count} minutes" }),
    },
    terms: {
      meta: {
        title: "Conditions",
        description: "Ce qu'est une inscription MinuteStamp, ce qu'elle coûte, ce qui peut être retiré, et sous quelle loi le registre est tenu.",
      },
      eyebrow: "Conditions",
      title: "Les conditions, en termes simples",
      lede: "Ce que fait le registre et ce qu'il ne fait pas. Les prix sont sur la page <about>À propos</about>, les remboursements sur la page <refunds>Remboursements</refunds>, et les noms sur la page <privacy>Confidentialité</privacy>.",
      rules: {
        entry: {
          title: "Ce qu'est une inscription",
          text: "MinuteStamp est un registre symbolique. Une inscription consigne une minute d'une date, son numéro dans cette journée et le nom choisi pour elle. Elle ne donne aucun droit légal d'aucune sorte : ni sur la minute, ni sur l'heure qu'elle désigne, ni sur ce qui s'est passé alors. C'est une trace tenue par ce site, et elle n'a de valeur nulle part ailleurs.",
        },
        once: {
          title: "Une minute, une seule fois",
          text: "Chacune des 1440 minutes d'une journée ne peut être enregistrée qu'une fois, à n'importe quelle date du 1er janvier {firstYear} au 31 décembre de l'année prochaine ; une nouvelle année s'ouvre chaque 1er janvier. Le registre refuse un second enregistrement d'une minute déjà enregistrée ou en cours d'enregistrement. Une minute réservée pour un paiement qui n'aboutit jamais redevient libre une fois la réservation expirée.",
        },
        cost: {
          title: "Ce que coûte un enregistrement",
          text: "Les prix sont publiés en entier sur la page À propos, avec la règle qui les fixe. Le prix d'une minute ne baisse jamais. Ce que coûte un enregistrement est fixé au moment où il est pris, bloqué pendant le paiement, et jamais recalculé ensuite : un palier ultérieur change ce que coûtent les autres minutes de la date, jamais ce qui a été payé.",
        },
        names: {
          title: "Noms et messages",
          text: "Un nom et une ligne de message n'apparaissent sur une inscription que si la personne qui l'a enregistrée a choisi de les afficher et qu'une personne les a lus. Quiconque a enregistré une minute peut masquer à nouveau le nom, ou l'afficher, à tout moment, depuis le lien privé de son reçu. Ce qu'un nom peut être : des lettres latines ou arabes, des caractères chinois ou des kanas japonais, puisque ce sont ceux dans lesquels le certificat est dessiné.",
        },
        removal: {
          title: "Ce que nous pouvons retirer",
          text: "Nous refusons ou retirons un nom ou un message illégal, qui usurpe l'identité de quelqu'un, ou qui vise une personne. En refuser un rembourse l'inscription en entier. Quand quelque chose est retiré, cela disparaît aussitôt de la page de l'inscription et du certificat, mais les copies qu'ont déjà faites d'un lien partagé les messageries et les réseaux sociaux sont chez eux, et nous ne pouvons pas les atteindre.",
        },
        closing: {
          title: "Si le registre ferme un jour",
          text: "Nous comptons faire vivre le registre. S'il devait fermer un jour, nous le dirions d'abord sur le site et laisserions les certificats téléchargeables aussi longtemps que possible. Une inscription est une trace ici, pas une promesse qui survit au site.",
        },
        law: {
          title: "D'où il est tenu",
          text: "MinuteStamp est tenu depuis le Québec, au Canada, et les lois du Québec s'y appliquent. Les paiements sont encaissés par Paddle, qui est le vendeur officiel pour le montant figurant sur votre relevé.",
        },
      },
    },
    refunds: {
      meta: {
        title: "Remboursements",
        description: "Un nom refusé est remboursé en entier. Sinon, demandez dans les {hours} suivant le paiement et le montant vous est rendu.",
      },
      eyebrow: "Remboursements",
      title: "Quand l'argent revient",
      lede: "Une minute est un petit achat, et un débit que personne ne reconnaît est pire pour vous comme pour nous qu'un remboursement. La règle est donc courte.",
      rules: {
        refused: {
          title: "Un nom que nous refusons est remboursé en entier",
          text: "Chaque nom et chaque message sont lus par une personne avant d'apparaître. Si le vôtre n'est pas approuvé, l'inscription sort du registre, sa minute redevient libre, et le montant entier vous est rendu. Vous n'avez rien à demander.",
        },
        window: {
          title: "Changé d'avis dans les {hours}",
          text: "Demandez dans les {hours} suivant le paiement, pour quelque raison que ce soit, et le montant vous est rendu. L'inscription sort du registre et sa minute revient à qui la voudra ensuite.",
        },
        after: {
          title: "Passé ce délai, l'inscription demeure",
          text: "Au-delà de {hours}, il n'y a pas de remboursement. La minute a été retirée du registre pour de bon au moment où elle a été payée, et le certificat a été fait et remis.",
        },
      },
      asking: {
        title: "Comment demander",
        reply:
          "Répondez au reçu qui accompagnait votre inscription : il nous parvient, et il porte le numéro de l'inscription, qui est tout ce qu'il nous faut. Si le reçu est perdu, écrivez depuis la page <privacy>Confidentialité</privacy> et dites de quelle minute il s'agit. Une personne vous répond.",
        bank: "Demandez-nous, s'il vous plaît, avant de demander à votre banque. Une contestation prend des semaines et coûte plus que la minute ; un remboursement prend une journée.",
      },
    },
    privacy: {
      meta: {
        title: "Confidentialité",
        description: "Qu'un nom apparaisse sur une inscription est le choix de la personne qui l'a enregistrée. Comment en masquer un, et comment en demander le retrait.",
      },
      eyebrow: "Confidentialité",
      title: "Noms et confidentialité",
      lede: "Une inscription consigne une date, une minute et son numéro. Qu'un nom l'accompagne en public est le choix de la personne qui l'a enregistrée, et c'est à elle d'en changer.",
      rules: {
        shows: {
          title: "Ce que le registre affiche",
          text: "Chaque inscription affiche sa date, sa minute et son numéro dans la journée. Un nom et une ligne de message n'apparaissent que si la personne qui l'a enregistrée a choisi de les afficher lors de l'enregistrement, et seulement une fois qu'une personne les a relus. Sans ce choix, l'inscription indique « Nom masqué ».",
        },
        certificate: {
          title: "Le certificat",
          text: "Le certificat qui porte un nom masqué va à la seule personne qui l'a enregistré. Le certificat public, celui qu'affiche l'aperçu d'un lien partagé, ne porte aucun nom.",
        },
        mind: {
          title: "Changer d'avis",
          text: "Le reçu de chaque inscription porte un lien privé. Depuis celui-ci, la personne qui l'a enregistrée peut masquer son nom et son message à tout moment, et ils quittent aussitôt le site.",
        },
        recall: {
          title: "Ce qui ne peut être rappelé",
          text: "Quand un nom est retiré, la page de l'inscription et son certificat changent aussitôt. Les copies de l'aperçu d'un lien que les messageries et les réseaux sociaux ont faites avant cela sont chez eux ; nous ne pouvons pas les atteindre.",
        },
      },
      ask: {
        title: "Écrivez-nous",
        text: "Si votre nom apparaît sur une inscription sans votre accord, ou si vous avez enregistré une inscription et n'avez plus son lien privé, ou si vous avez une question sur vos données, écrivez ici. Une personne examine chaque demande et y donne suite dans un délai de {days}.",
      },
      kept: {
        title: "Ce qui est conservé, et combien de temps",
        rules: {
          entry: {
            title: "Une inscription",
            text: "Sa date, sa minute et son numéro dans la journée, le nom et le message donnés pour elle, les choix faits pour son certificat, et pour un cadeau, de qui il vient, aussi longtemps que l'inscription est au registre. De qui vient un cadeau n'est imprimé que sur sa carte, que seules les pages privées de l'acheteur affichent, et jamais sur l'inscription. Le bandeau des inscriptions récentes de la page d'accueil affiche la minute de chaque inscription, et le nom seulement de celles dont la personne a choisi de le montrer et qu'une personne a approuvées.",
          },
          payment: {
            title: "Votre adresse e-mail et le paiement",
            text: "L'adresse que Paddle transmet lors du paiement, et la référence du paiement, conservées avec l'inscription aussi longtemps qu'elle existe : pour envoyer le reçu, effectuer un remboursement et répondre à une contestation.",
          },
          anniversary: {
            title: "Un message annuel, si vous le demandez",
            text: "Si vous cochez la case de l'étape de vérification, un court e-mail par an, à la date de votre minute, à l'adresse transmise par Paddle. Il contient un lien vers l'entrée et vers votre page privée, où vous l'arrêtez. Il est envoyé à l'acheteur seul, jamais à la personne à qui un cadeau est destiné, et s'arrête dès que vous le désactivez.",
          },
          checkout: {
            title: "Un paiement jamais terminé",
            text: "Une minute est réservée {hold} pendant que vous payez. Si le paiement n'arrive jamais, ce qui a été saisi pour elle est effacé {unpaid} après la fin de la réservation.",
          },
          request: {
            title: "Une demande de confidentialité",
            text: "Ce que vous écrivez via cette page, et l'adresse où vous répondre, supprimés {months} après leur arrivée, une fois la demande traitée.",
          },
          attempts: {
            title: "Tentatives répétées",
            text: "Pour qu'un script ne puisse pas réserver toutes les minutes d'une journée, les enregistrements et les demandes sont comptés par visiteur pendant une heure. Ce qui est conservé est une empreinte chiffrée par clé de l'adresse réseau du visiteur, jamais l'adresse elle-même, et elle est supprimée dans un délai de {window}.",
          },
          visits: {
            title: "Visites",
            text: "Les pages vues sont comptées par Vercel Web Analytics, qui ne dépose aucun cookie et ne conserve aucune adresse. Pour chaque vue, il enregistre la page, le pays, le type d'appareil et de navigateur, et le site qui vous a envoyé, jamais qui vous êtes. Un lien privé, comme celui d'un reçu, est compté sans sa clé.",
          },
          browser: {
            title: "Votre navigateur",
            text: "Le site ne dépose aucun cookie. Il conserve deux choses dans votre navigateur : si vous avez choisi l'apparence claire ou sombre, et si vous avez fermé sa suggestion de lire une page dans une autre langue, ou choisi vous-même une langue, pour ne plus en suggérer. La fenêtre de paiement de Paddle, qui ne s'ouvre que lorsque vous payez, est gérée par Paddle, selon la politique de confidentialité de Paddle.",
          },
        },
      },
      handled: {
        title: "Qui s'en occupe pour nous",
        rules: {
          paddle: {
            title: "Paddle",
            text: "Encaisse le paiement, en tant que vendeur officiel pour le montant figurant sur votre relevé, selon la politique de confidentialité de Paddle. Il transmet votre adresse e-mail et la référence du paiement, jamais votre carte.",
          },
          vercel: { title: "Vercel", text: "Héberge le site et compte ses visites." },
          neon: { title: "Neon", text: "Conserve la base de données du registre." },
          resend: { title: "Resend", text: "Envoie le reçu, et les avis que le registre nous adresse." },
          cloudflare: { title: "Cloudflare", text: "Reçoit les e-mails envoyés aux adresses minutestamp.com, et nous les transmet." },
        },
        held: "Chacun de ces services peut conserver ce qu'il traite hors du Canada, aux États-Unis en particulier.",
      },
    },
  },
  es: {
    translated: "Esta página es una traducción. Donde difiera del <english>texto en inglés</english>, prevalece el texto en inglés.",
    units: {
      hours: forms({ one: "{count} hora", other: "{count} horas" }),
      days: forms({ one: "{count} día", other: "{count} días" }),
      months: forms({ one: "{count} mes", other: "{count} meses" }),
      minutes: forms({ one: "{count} minuto", other: "{count} minutos" }),
    },
    terms: {
      meta: {
        title: "Condiciones",
        description: "Qué es una inscripción de MinuteStamp, qué cuesta, qué puede retirarse y bajo qué ley se lleva el registro.",
      },
      eyebrow: "Condiciones",
      title: "Las condiciones, en palabras sencillas",
      lede: "Lo que hace el registro y lo que no. Los precios están en la página <about>Acerca de</about>, los reembolsos en la página <refunds>Reembolsos</refunds> y los nombres en la página <privacy>Privacidad</privacy>.",
      rules: {
        entry: {
          title: "Qué es una inscripción",
          text: "MinuteStamp es un registro simbólico. Una inscripción deja constancia de un minuto de una fecha, de su número dentro de ese día y del nombre elegido para él. No da ningún derecho legal de ningún tipo: ni sobre el minuto, ni sobre la hora que nombra, ni sobre nada de lo que ocurrió entonces. Es una constancia que lleva este sitio, y no tiene valor en ningún otro lugar.",
        },
        once: {
          title: "Un minuto, una sola vez",
          text: "Cada uno de los 1440 minutos de un día puede registrarse una sola vez, en cualquier fecha desde el 1 de enero de {firstYear} hasta el 31 de diciembre del año que viene; cada 1 de enero se abre un año más. El registro rechaza un segundo registro de un minuto ya registrado o en proceso de registro. Un minuto reservado para un pago que nunca se completa vuelve a quedar libre cuando vence la reserva.",
        },
        cost: {
          title: "Qué cuesta un registro",
          text: "Los precios se publican completos en la página Acerca de, con la regla que los fija. El precio de un minuto nunca baja. Lo que cuesta un registro se fija en el momento en que se hace, se mantiene durante el pago y nunca se recalcula después: un escalón posterior cambia lo que cuestan los demás minutos de la fecha, nunca lo que se pagó.",
        },
        names: {
          title: "Nombres y mensajes",
          text: "Un nombre y una línea de mensaje solo aparecen en una inscripción si quien la registró eligió mostrarlos y una persona los ha leído. Quien registró un minuto puede volver a ocultar el nombre, o mostrarlo, en cualquier momento desde el enlace privado de su recibo. Lo que puede ser un nombre: letras latinas o árabes, caracteres chinos o kana japoneses, que son con los que se dibuja el certificado.",
        },
        removal: {
          title: "Lo que podemos retirar",
          text: "Rechazamos o retiramos un nombre o un mensaje ilegal, que suplante a alguien o que vaya dirigido contra una persona. Rechazar uno reembolsa la inscripción íntegramente. Cuando se retira algo, desaparece al instante de la página de la inscripción y del certificado, pero las copias que las aplicaciones de mensajería y las redes sociales ya hicieron de un enlace compartido están en sus manos, y no podemos alcanzarlas.",
        },
        closing: {
          title: "Si el registro cerrara algún día",
          text: "Tenemos intención de mantener el registro en marcha. Si algún día tuviera que cerrar, lo diríamos primero en el sitio y dejaríamos los certificados disponibles para descargar tanto tiempo como pudiéramos. Una inscripción es una constancia aquí, no una promesa que sobreviva al sitio.",
        },
        law: {
          title: "Desde dónde se lleva",
          text: "MinuteStamp se lleva desde Quebec, Canadá, y se le aplican las leyes de Quebec. Los pagos los cobra Paddle, que es el vendedor oficial del cargo que aparece en tu extracto.",
        },
      },
    },
    refunds: {
      meta: {
        title: "Reembolsos",
        description: "Un nombre rechazado se reembolsa íntegramente. Si no, pídelo dentro de las {hours} siguientes al pago y se te devuelve el importe.",
      },
      eyebrow: "Reembolsos",
      title: "Cuándo vuelve el dinero",
      lede: "Un minuto es una compra pequeña, y un cargo que nadie reconoce es peor para los dos que un reembolso. Así que la regla es corta.",
      rules: {
        refused: {
          title: "Un nombre que rechazamos se reembolsa íntegramente",
          text: "Una persona lee cada nombre y cada mensaje antes de que aparezcan. Si el tuyo no se aprueba, la inscripción sale del registro, su minuto vuelve a quedar libre y se te devuelve todo el importe. No tienes que pedirlo.",
        },
        window: {
          title: "Cambio de opinión en {hours}",
          text: "Pídelo dentro de las {hours} siguientes al pago, por el motivo que sea, y se te devuelve el importe. La inscripción sale del registro y su minuto vuelve a quien lo quiera después.",
        },
        after: {
          title: "Después, la inscripción se mantiene",
          text: "Pasadas {hours}, no hay reembolso. El minuto salió del registro para siempre en el momento en que se pagó, y el certificado se hizo y se entregó.",
        },
      },
      asking: {
        title: "Cómo pedirlo",
        reply:
          "Responde al recibo que llegó con tu inscripción: nos llega a nosotros y lleva el número de la inscripción, que es todo lo que necesitamos. Si ya no tienes el recibo, escribe desde la página de <privacy>Privacidad</privacy> e indica de qué minuto se trata. Te responde una persona.",
        bank: "Por favor, pídenoslo antes de pedírselo a tu banco. Una reclamación tarda semanas y cuesta más que el minuto; un reembolso tarda un día.",
      },
    },
    privacy: {
      meta: {
        title: "Privacidad",
        description: "Que un nombre aparezca en una inscripción lo decide quien la registró. Cómo ocultarlo y cómo pedir que se retire.",
      },
      eyebrow: "Privacidad",
      title: "Nombres y privacidad",
      lede: "Una inscripción deja constancia de una fecha, un minuto y su número. Que un nombre la acompañe en público lo decide quien la registró, y puede cambiarlo.",
      rules: {
        shows: {
          title: "Lo que muestra el registro",
          text: "Cada inscripción muestra su fecha, su minuto y su número dentro del día. Un nombre y una línea de mensaje solo se muestran si quien la registró eligió mostrarlos al registrar, y solo una vez que una persona los ha revisado. Si no se elige, la inscripción muestra «Nombre oculto».",
        },
        certificate: {
          title: "El certificado",
          text: "El certificado que lleva un nombre oculto va solo a quien lo registró. El certificado público, el que muestra la vista previa de un enlace compartido, no lleva ningún nombre.",
        },
        mind: {
          title: "Si cambias de opinión",
          text: "El recibo de cada inscripción lleva un enlace privado. Desde él, quien la registró puede ocultar su nombre y su mensaje en cualquier momento, y desaparecen del sitio al instante.",
        },
        recall: {
          title: "Lo que no se puede recuperar",
          text: "Cuando se retira un nombre, la página de la inscripción y su certificado cambian al instante. Las copias de la vista previa de un enlace que las aplicaciones de mensajería y las redes sociales hicieron antes están en sus manos; no podemos alcanzarlas.",
        },
      },
      ask: {
        title: "Escríbenos",
        text: "Si tu nombre aparece en una inscripción sin tu consentimiento, o registraste una inscripción y ya no tienes su enlace privado, o tienes una pregunta sobre tus datos, escribe aquí. Una persona revisa cada solicitud y actúa en un plazo de {days}.",
      },
      kept: {
        title: "Qué se conserva y durante cuánto tiempo",
        rules: {
          entry: {
            title: "Una inscripción",
            text: "Su fecha, su minuto y su número dentro del día, el nombre y el mensaje que se le dieron, lo elegido para su certificado y, en un regalo, de quién es, mientras la inscripción esté en el registro. De quién es un regalo solo se imprime en su tarjeta, que solo muestran las páginas privadas del comprador, y nunca en la inscripción. La cinta de inscripciones recientes de la página de inicio muestra el minuto de cada inscripción, y el nombre solo de aquellas cuya persona registrante eligió mostrarlo y que una persona aprobó.",
          },
          payment: {
            title: "Tu correo electrónico y el pago",
            text: "La dirección que Paddle nos pasa cuando pagas y la referencia del pago, guardadas con la inscripción mientras exista: para enviar el recibo, hacer un reembolso y responder a una reclamación.",
          },
          anniversary: {
            title: "Un mensaje anual, si lo pides",
            text: "Si marcas la casilla del paso de revisión, un correo breve al año, en la fecha de tu minuto, a la dirección que Paddle nos pasa. Lleva un enlace a la entrada y a tu página privada, donde lo desactivas. Se envía solo a quien compra, nunca a la persona a quien va dirigido un regalo, y se detiene en cuanto lo desactivas.",
          },
          checkout: {
            title: "Un pago que nunca se completó",
            text: "Un minuto se reserva {hold} mientras pagas. Si el pago nunca llega, lo que se escribió para él se borra {unpaid} después de que termine la reserva.",
          },
          request: {
            title: "Una solicitud de privacidad",
            text: "Lo que escribes a través de esta página, y la dirección donde responderte, se eliminan {months} después de su llegada, una vez respondida.",
          },
          attempts: {
            title: "Intentos repetidos",
            text: "Para que un script no pueda reservar todos los minutos de un día, los registros y las solicitudes se cuentan por visitante durante una hora. Lo que se guarda es una huella cifrada con clave de la dirección de red del visitante, nunca la dirección, y se borra en un plazo de {window}.",
          },
          visits: {
            title: "Visitas",
            text: "Las páginas vistas las cuenta Vercel Web Analytics, que no instala ninguna cookie ni guarda ninguna dirección. Por cada vista registra la página, el país, el tipo de dispositivo y de navegador, y el sitio que te envió, nunca quién eres. Un enlace privado, como el de un recibo, se cuenta sin su clave.",
          },
          browser: {
            title: "Tu navegador",
            text: "El sitio no instala ninguna cookie. Guarda dos cosas en tu navegador: si elegiste el aspecto claro u oscuro, y si cerraste su sugerencia de leer una página en otro idioma, o elegiste tú un idioma, para no volver a sugerirlo. La ventana de pago de Paddle, que solo se abre cuando pagas, la gestiona Paddle, según la política de privacidad de Paddle.",
          },
        },
      },
      handled: {
        title: "Quién se encarga por nosotros",
        rules: {
          paddle: {
            title: "Paddle",
            text: "Cobra el pago, como vendedor oficial del cargo que aparece en tu extracto, según la política de privacidad de Paddle. Nos pasa tu correo electrónico y la referencia del pago, nunca tu tarjeta.",
          },
          vercel: { title: "Vercel", text: "Aloja el sitio y cuenta sus visitas." },
          neon: { title: "Neon", text: "Guarda la base de datos del registro." },
          resend: { title: "Resend", text: "Envía el recibo, y los avisos que el registro nos envía." },
          cloudflare: { title: "Cloudflare", text: "Recibe los correos enviados a las direcciones de minutestamp.com y nos los pasa." },
        },
        held: "Cada uno de estos servicios puede guardar lo que gestiona fuera de Canadá, en particular en Estados Unidos.",
      },
    },
  },
  zh: {
    translated: "本页面为译文。如与<english>英文原文</english>有出入，以英文原文为准。",
    units: {
      hours: forms({ other: "{count} 小时" }),
      days: forms({ other: "{count} 天" }),
      months: forms({ other: "{count} 个月" }),
      minutes: forms({ other: "{count} 分钟" }),
    },
    terms: {
      meta: {
        title: "条款",
        description: "MinuteStamp 的记录是什么、价格如何、哪些内容可能被删除，以及登记册依据哪里的法律运营。",
      },
      eyebrow: "条款",
      title: "用平实的话说明条款",
      lede: "登记册做什么、不做什么。价格见<about>关于</about>页面，退款见<refunds>退款</refunds>页面，名字见<privacy>隐私</privacy>页面。",
      rules: {
        entry: {
          title: "记录是什么",
          text: "MinuteStamp 是一本纪念性的登记册。一条记录登记一个日期中的一分钟、它在当天的序号，以及为它选定的名字。它不赋予任何形式的法律权利：不涉及这一分钟本身，不涉及它所指的时间，也不涉及当时发生的任何事。它是本网站保管的一条记录，在其他任何地方都没有效力。",
        },
        once: {
          title: "一分钟，只此一次",
          text: "一天 1440 分钟中的每一分钟都只能登记一次，日期可以是{firstYear}年1月1日至明年12月31日之间的任何一天；每年1月1日再开放一年。对于已被登记或正在登记中的分钟，登记册会拒绝第二次登记。为结账而保留、但最终没有完成付款的分钟，在保留时间结束后会重新开放。",
        },
        cost: {
          title: "登记的价格",
          text: "价格及其计算规则完整公布在“关于”页面上。一分钟的价格永不下降。登记的价格在登记开始的那一刻确定，在结账期间保持不变，之后也永不重新计算：之后的阶梯只改变该日期其他分钟的价格，从不改变已付的金额。",
        },
        names: {
          title: "名字与留言",
          text: "只有在登记人选择公开、并且经过人工审阅之后，名字和一行留言才会显示在记录上。登记了一分钟的人可以随时通过收据中的私人链接，重新隐藏名字或将其公开。名字可以使用的文字：拉丁字母、阿拉伯字母、汉字或日文假名，因为证书是用这些文字绘制的。",
        },
        removal: {
          title: "我们可能删除的内容",
          text: "违法、冒充他人或针对某个人的名字或留言，我们会拒绝或删除。被拒绝的记录将全额退款。内容一经删除，就会立即从记录页面和证书上消失；但即时通讯应用和社交网络已经为分享链接生成的副本归它们所有，我们无法触及。",
        },
        closing: {
          title: "如果登记册关闭",
          text: "我们打算让登记册一直运行下去。如果有一天不得不关闭，我们会先在网站上告知，并尽可能长久地保留证书的下载。记录是这里的一条登记，而不是一个比网站更长久的承诺。",
        },
        law: {
          title: "运营所在地",
          text: "MinuteStamp 在加拿大魁北克运营，适用魁北克的法律。付款由 Paddle 收取，Paddle 是您账单上这笔费用的登记卖方。",
        },
      },
    },
    refunds: {
      meta: {
        title: "退款",
        description: "被拒绝的名字将全额退款。除此之外，在付款后 {hours}内提出申请，即可退还费用。",
      },
      eyebrow: "退款",
      title: "什么时候退款",
      lede: "一分钟是很小的一笔购买，而一笔无人认得的扣款，对您和我们来说都比退款更糟。所以规则很简短。",
      rules: {
        refused: {
          title: "被我们拒绝的名字将全额退款",
          text: "每个名字和每条留言在显示之前都会经过人工审阅。如果您的名字未获批准，这条记录会从登记册中撤回，这一分钟重新开放，全部费用退还给您。您无需申请。",
        },
        window: {
          title: "{hours}内改变主意",
          text: "在付款后 {hours}内提出申请，无论出于什么原因，费用都会退还。记录将从登记册中撤回，这一分钟会留给下一位想要它的人。",
        },
        after: {
          title: "此后，记录维持不变",
          text: "超过 {hours}后不予退款。这一分钟在付款的那一刻就已永久登记，不再开放，证书也已制作并交付。",
        },
      },
      asking: {
        title: "如何申请",
        reply:
          "请直接回复随记录发出的收据：它会送达我们，并带有记录的编号，这就是我们所需的全部信息。如果收据已经不在，请通过<privacy>隐私</privacy>页面来信，并说明是哪一分钟。会有专人答复。",
        bank: "请先联系我们，再联系您的银行。争议处理需要数周，花费也比这一分钟更高；退款只需一天。",
      },
    },
    privacy: {
      meta: {
        title: "隐私",
        description: "名字是否显示在记录上，由登记人决定。如何隐藏名字，以及如何申请删除名字。",
      },
      eyebrow: "隐私",
      title: "名字与隐私",
      lede: "一条记录登记一个日期、一分钟及其序号。是否公开附上名字，由登记人决定，也可以由登记人更改。",
      rules: {
        shows: {
          title: "登记册显示什么",
          text: "每条记录都显示它的日期、分钟及其在当天的序号。只有当登记人在登记时选择公开、并且经过人工审阅之后，名字和一行留言才会显示。如果没有作出这一选择，记录上会显示“名字不公开”。",
        },
        certificate: {
          title: "证书",
          text: "带有不公开名字的证书只交给登记人本人。公开的证书，也就是分享链接预览的那一份，不带任何名字。",
        },
        mind: {
          title: "改变主意",
          text: "每条记录的收据中都有一个私人链接。登记人可以通过它随时隐藏其名字和留言，它们会立即从网站上消失。",
        },
        recall: {
          title: "无法撤回的内容",
          text: "名字被删除后，记录页面及其证书会立即更改。在此之前，即时通讯应用和社交网络生成的链接预览副本由它们保存；我们无法触及。",
        },
      },
      ask: {
        title: "联系我们",
        text: "如果您的名字出现在一条您未同意的记录上，或者您登记过一条记录却已没有它的私人链接，或者您对您的数据有疑问，请在这里来信。每一项申请都会由专人审阅，并在 {days}内处理。",
      },
      kept: {
        title: "保存什么，保存多久",
        rules: {
          entry: {
            title: "一条记录",
            text: "它的日期、分钟及其在当天的序号，为它填写的名字和留言，为它的证书所作的选择，以及礼物的赠送人。这些在记录留在登记册中期间一直保存。礼物的赠送人只印在礼物卡片上，而这张卡片只在购买者的私人页面上显示，从不出现在记录上。首页的最近记录滚动条会显示每条记录的那一分钟，只有登记人选择公开并经人工审核通过的名字才会显示。",
          },
          payment: {
            title: "您的电子邮件地址与付款信息",
            text: "您付款时 Paddle 传给我们的地址，以及付款的参考编号，与记录一同保存，直到记录不复存在：用于发送收据、办理退款和回应争议。",
          },
          anniversary: {
            title: "年度邮件（仅在你要求时）",
            text: "如果你在确认步骤勾选了该选项，我们会每年在你这一分钟所在的日期，向 Paddle 提供的邮箱发送一封简短邮件。邮件附有条目页面和你的私人页面的链接，你可以在私人页面停止它。它只发给购买者，绝不发给礼物的收件人，你停止后即刻不再发送。",
          },
          checkout: {
            title: "未完成的结账",
            text: "您付款期间，这一分钟会为您保留 {hold}。如果最终没有付款，为它填写的内容会在保留结束 {unpaid}后删除。",
          },
          request: {
            title: "隐私申请",
            text: "您通过本页面写给我们的内容，以及用于答复您的地址，会在收到 {months}后、并已答复的前提下删除。",
          },
          attempts: {
            title: "重复尝试",
            text: "为了防止脚本占住某一天的所有分钟，登记和申请会按访客计数一小时。保存的是访客地址的带密钥指纹，从不保存地址本身，并在 {window}内删除。",
          },
          visits: {
            title: "访问",
            text: "页面浏览由 Vercel Web Analytics 统计，它不设置 Cookie，也不保存地址。每次浏览，它记录页面、国家、设备和浏览器类型，以及引荐您来的网站，从不记录您是谁。私人链接（例如收据中的链接）在统计时不含其密钥。",
          },
          browser: {
            title: "您的浏览器",
            text: "本网站不设置 Cookie。它在您的浏览器中保存两项信息：您选择的是浅色还是深色外观，以及您是否关闭了以另一种语言阅读页面的建议、或自行选择了语言，以免再次提示。Paddle 的结账页面只在您付款时打开，由 Paddle 运营，适用 Paddle 的隐私政策。",
          },
        },
      },
      handled: {
        title: "谁为我们处理这些数据",
        rules: {
          paddle: {
            title: "Paddle",
            text: "收取付款，作为您账单上这笔费用的登记卖方，适用 Paddle 的隐私政策。它把您的电子邮件地址和付款参考编号传给我们，从不传您的银行卡信息。",
          },
          vercel: { title: "Vercel", text: "托管网站，并统计访问。" },
          neon: { title: "Neon", text: "存放登记册的数据库。" },
          resend: { title: "Resend", text: "发送收据，以及登记册发给我们的通知。" },
          cloudflare: { title: "Cloudflare", text: "接收发往 minutestamp.com 地址的电子邮件，并转交给我们。" },
        },
        held: "上述每项服务都可能把它处理的数据保存在加拿大境外，尤其是美国。",
      },
    },
  },
  ja: {
    translated: "このページは翻訳です。<english>英語の原文</english>と異なる場合は、英語の原文が優先されます。",
    units: {
      hours: forms({ other: "{count}時間" }),
      days: forms({ other: "{count}日" }),
      months: forms({ other: "{count}か月" }),
      minutes: forms({ other: "{count}分" }),
    },
    terms: {
      meta: {
        title: "利用規約",
        description: "MinuteStampの記録とは何か、その料金、削除されうるもの、そして登録簿がどの法律のもとで運営されているか。",
      },
      eyebrow: "利用規約",
      title: "わかりやすい言葉で書いた規約",
      lede: "登録簿がすること、しないこと。料金は<about>概要</about>、返金は<refunds>返金</refunds>、名前については<privacy>プライバシー</privacy>のページにあります。",
      rules: {
        entry: {
          title: "記録とは",
          text: "MinuteStampは記念のための登録簿です。ひとつの記録は、ある日付の1分と、その日の中での番号、そしてそのために選ばれた名前を記録します。いかなる法的な権利も生じません。その1分にも、それが示す時刻にも、そのとき起きたことにも、権利は及びません。このサイトが管理する記録であり、ほかのどこでも効力を持ちません。",
        },
        once: {
          title: "1分を、一度だけ",
          text: "1日1440分のそれぞれは、{firstYear}年1月1日から来年12月31日までのどの日付でも、一度だけ登録できます。毎年1月1日には、さらに1年分が開きます。すでに登録された分や登録手続き中の分への二度目の登録は、登録簿がお断りします。決済のために確保されたまま支払いが完了しなかった分は、確保の時間が過ぎると再び開きます。",
        },
        cost: {
          title: "登録の料金",
          text: "料金は、それを決める規則とともに、概要のページにすべて公開しています。1分の料金が下がることはありません。登録の料金は登録を始めた時点で確定し、決済のあいだ確保され、その後に再計算されることはありません。あとの段階が変えるのは、その日付のほかの分の料金であり、支払い済みの金額ではありません。",
        },
        names: {
          title: "名前とメッセージ",
          text: "名前とひと言のメッセージが記録に表示されるのは、登録した人が表示を選び、かつ人が目を通したあとだけです。1分を登録した人は、領収書にある専用リンクから、いつでも名前を再び非表示にしたり、表示したりできます。名前に使える文字は、ラテン文字、アラビア文字、漢字、そして日本語のかなです。登録証はこれらの文字で描かれるためです。",
        },
        removal: {
          title: "削除することがあるもの",
          text: "違法なもの、他人になりすますもの、特定の人に向けられたものは、名前でもメッセージでもお断りするか削除します。お断りした場合、その記録は全額返金されます。削除したものは記録のページと登録証からすぐに消えますが、共有されたリンクについてメッセージアプリやSNSがすでに作成したコピーはそれらのサービスのものであり、こちらからは手が届きません。",
        },
        closing: {
          title: "登録簿が閉じることになったら",
          text: "登録簿は続けていくつもりです。もし閉じなければならなくなった場合は、まずサイト上でお知らせし、できるかぎり長く登録証をダウンロードできるようにします。記録はここでの記録であり、サイトより長く続くという約束ではありません。",
        },
        law: {
          title: "運営の拠点",
          text: "MinuteStampはカナダのケベック州から運営されており、ケベック州の法律が適用されます。お支払いはPaddleが受け付けており、Paddleが明細に記載される請求の販売者（セラー・オブ・レコード）です。",
        },
      },
    },
    refunds: {
      meta: {
        title: "返金",
        description: "お断りした名前は全額返金します。それ以外の場合も、お支払いから{hours}以内にお申し出いただければ返金します。",
      },
      eyebrow: "返金",
      title: "返金されるとき",
      lede: "1分は小さな買い物です。身に覚えのない請求は、返金よりもお互いにとってずっと困ります。ですから、規則は短くしています。",
      rules: {
        refused: {
          title: "お断りした名前は全額返金します",
          text: "名前とメッセージはすべて、表示される前に人が目を通します。承認されなかった場合、その記録は登録簿から取り消され、その1分は再び開き、お支払いの全額が返金されます。お申し出は不要です。",
        },
        window: {
          title: "{hours}以内なら、気が変わっても",
          text: "お支払いから{hours}以内にお申し出いただければ、理由を問わず返金します。記録は登録簿から取り消され、その1分は次に望む人のために再び開きます。",
        },
        after: {
          title: "それ以降、記録はそのまま残ります",
          text: "{hours}を過ぎると返金はできません。その1分はお支払いの時点で登録簿に確定し、登録証も作成してお届け済みだからです。",
        },
      },
      asking: {
        title: "申し出の方法",
        reply:
          "記録とともに届いた領収書に返信してください。こちらに届き、必要な情報である記録の番号も含まれています。領収書がない場合は、<privacy>プライバシー</privacy>のページから、どの1分かを書いてご連絡ください。人がお返事します。",
        bank: "銀行に申し立てる前に、まずこちらにご相談ください。チャージバックには数週間かかり、その1分より高くつきます。返金なら1日で済みます。",
      },
    },
    privacy: {
      meta: {
        title: "プライバシー",
        description: "記録に名前を表示するかどうかは、登録した人が選びます。名前を非表示にする方法と、削除を依頼する方法。",
      },
      eyebrow: "プライバシー",
      title: "名前とプライバシー",
      lede: "記録には、日付と1分、その番号が記されます。名前を公開して添えるかどうかは登録した人が選び、あとから変えることもできます。",
      rules: {
        shows: {
          title: "登録簿が表示するもの",
          text: "どの記録にも、日付と1分、その日の中での番号が表示されます。名前とひと言のメッセージが表示されるのは、登録した人が登録時に表示を選び、かつ人が確認したあとだけです。そう選ばない限り、記録には「名前は非公開です」と表示されます。",
        },
        certificate: {
          title: "登録証",
          text: "非公開の名前が載った登録証は、登録した本人だけに届きます。公開の登録証、つまり共有されたリンクのプレビューに表示されるものには、名前は載りません。",
        },
        mind: {
          title: "気が変わったら",
          text: "どの記録の領収書にも専用リンクがあります。登録した人はそこから、いつでも名前とメッセージを非表示にでき、それらはすぐにサイトから消えます。",
        },
        recall: {
          title: "取り消せないもの",
          text: "名前を削除すると、記録のページと登録証はすぐに変わります。それ以前にメッセージアプリやSNSが作成したリンクプレビューのコピーはそれらが保持しており、こちらからは手が届きません。",
        },
      },
      ask: {
        title: "お問い合わせ",
        text: "同意していない記録にあなたの名前が載っている場合、記録を登録したのに専用リンクがもうない場合、またはご自身のデータについて質問がある場合は、ここからご連絡ください。すべての依頼に人が目を通し、{days}以内に対応します。",
      },
      kept: {
        title: "保存するものと期間",
        rules: {
          entry: {
            title: "記録",
            text: "日付と1分、その日の中での番号、そのために入力された名前とメッセージ、登録証のために選ばれた内容、そして贈り物の場合は贈り主。記録が登録簿にある限り保存します。贈り主は贈り物のカードにだけ印刷され、そのカードは購入者の専用ページにしか表示されず、記録に載ることはありません。トップページの最近の記録の流れには、すべての記録のその1分が表示され、名前は、登録した方が表示を選び、人が承認したものだけが表示されます。",
          },
          payment: {
            title: "メールアドレスとお支払い",
            text: "お支払いの際にPaddleから渡されるアドレスと、支払いの参照番号。記録がある限り、記録とともに保存します。領収書の送付、返金、そして異議への対応のためです。",
          },
          anniversary: {
            title: "毎年のお知らせ（ご希望の場合のみ）",
            text: "確認の手順でチェックを入れた場合に、その1分の日付に、Paddleから受け取ったメールアドレスへ、毎年短いメールを1通お送りします。記録のページと、ご自身のページへのリンクが入っており、お知らせはご自身のページで止められます。送るのは購入された方だけで、贈り物の受け取り手には送りません。止めた時点で送信はなくなります。",
          },
          checkout: {
            title: "完了しなかった決済",
            text: "お支払いのあいだ、1分は{hold}確保されます。支払いが行われなかった場合、そのために入力された内容は、確保の終了から{unpaid}後に消去されます。",
          },
          request: {
            title: "プライバシーに関する依頼",
            text: "このページから書かれた内容と、返信先のアドレスは、届いてから{months}後、回答を終えたうえで削除します。",
          },
          attempts: {
            title: "繰り返しの試行",
            text: "スクリプトが1日のすべての分を押さえてしまわないよう、登録と依頼は訪問者ごとに1時間単位で数えます。保存するのは訪問者のアドレスの鍵付きフィンガープリントであり、アドレスそのものは保存せず、{window}以内に削除します。",
          },
          visits: {
            title: "アクセス",
            text: "ページの閲覧はVercel Web Analyticsで数えています。Cookieを使わず、アドレスも保存しません。閲覧ごとに、ページ、国、端末とブラウザの種類、そして参照元のサイトを記録し、あなたが誰かは記録しません。領収書のリンクのような専用リンクは、その鍵を除いて数えます。",
          },
          browser: {
            title: "お使いのブラウザ",
            text: "このサイトはCookieを使いません。ブラウザに保存するのは2つだけです。明るい表示と暗い表示のどちらを選んだか、そして別の言語でページを読むという提案を閉じたか、ご自身で言語を選んだかで、再び提案しないようにするためです。お支払いのときだけ開くPaddleの決済画面はPaddleが運営しており、Paddleのプライバシーポリシーが適用されます。",
          },
        },
      },
      handled: {
        title: "取り扱いを委託している事業者",
        rules: {
          paddle: {
            title: "Paddle",
            text: "お支払いを受け付けます。明細に記載される請求の販売者として、Paddleのプライバシーポリシーのもとで処理します。メールアドレスと支払いの参照番号をこちらに渡しますが、カード情報は渡しません。",
          },
          vercel: { title: "Vercel", text: "サイトをホストし、アクセスを数えます。" },
          neon: { title: "Neon", text: "登録簿のデータベースを保管します。" },
          resend: { title: "Resend", text: "領収書と、登録簿からこちらへの通知を送信します。" },
          cloudflare: { title: "Cloudflare", text: "minutestamp.comのアドレス宛てのメールを受け取り、こちらへ転送します。" },
        },
        held: "これらの各サービスは、取り扱うデータをカナダ国外、特に米国で保管することがあります。",
      },
    },
  },
});

// The privacy page's request form, and what it and
// POST /api/privacy-requests say when a request is not complete.

export const PRIVACY_FORM = defineCopy({
  en: {
    about: "The request is about",
    kinds: { name: "A name on an entry", other: "Something else about my data" },
    entry: "The entry",
    entryOptional: "The entry, if there is one",
    entryPlaceholder: "Its link, 2027-03-14 · 09:41, or MS-000342",
    relation: "The name is",
    relations: { mine: "Mine", someoneElse: "Someone else's" },
    detailsName: "Anything we should know, if you like",
    detailsOther: "What should we do",
    reply: "An address to answer you, if you want an answer",
    replyHint: "Used only to answer this request.",
    trap: "Website",
    send: "Send the request",
    sending: "Sending…",
    sent: {
      title: "Received.",
      text: "A person reviews every request and acts on it within {days}. If you left an address, the answer goes there.",
    },
    failed: {
      incomplete: "The request was not complete. Please try again.",
      busy: "That is several requests in a short time. A person reads every one; try again shortly.",
      unsent: "The request could not be sent. Please try again.",
      offline: "The request could not be sent. Check the connection and try again.",
    },
    refused: {
      kind: "Choose what the request is about.",
      entry: "Give the entry's link, its date and minute, or its registry number.",
      relation: "Say whether the name is yours or someone else's.",
      details: "Say what you would like us to do.",
      tooLong: "Keep the details under {limit} characters.",
      reply: "Give an email address we can answer, or leave it empty.",
    },
  },
  ar: {
    about: "موضوع الطلب",
    kinds: { name: "اسم على قيد", other: "أمر آخر يتعلق ببياناتي" },
    entry: "القيد",
    entryOptional: "القيد، إن وُجد",
    entryPlaceholder: `رابطه، أو ${ltr("2027-03-14 · 09:41")}، أو ${ltr("MS-000342")}`,
    relation: "لمن هذا الاسم",
    relations: { mine: "اسمي", someoneElse: "اسم شخص آخر" },
    detailsName: "ما ينبغي أن نعرفه، إن شئت",
    detailsOther: "ما الذي تريدنا أن نفعله",
    reply: "عنوان بريد نجيبك عليه، إن أردت جوابًا",
    replyHint: "لا يُستعمل إلا للإجابة عن هذا الطلب.",
    trap: "الموقع الإلكتروني",
    send: "أرسل الطلب",
    sending: "جارٍ الإرسال…",
    sent: {
      title: "وصلنا طلبك.",
      text: "يراجع شخصٌ كل طلب ويتصرف فيه خلال {days}. وإن تركت عنوانًا، فالجواب يصلك عليه.",
    },
    failed: {
      incomplete: "لم يكتمل الطلب. حاول مرة أخرى من فضلك.",
      busy: "هذه طلبات عدة في وقت قصير. يقرأ شخصٌ كل طلب منها؛ حاول مرة أخرى بعد قليل.",
      unsent: "تعذّر إرسال الطلب. حاول مرة أخرى من فضلك.",
      offline: "تعذّر إرسال الطلب. تحقّق من الاتصال وحاول مرة أخرى.",
    },
    refused: {
      kind: "اختر موضوع الطلب.",
      entry: "اذكر رابط القيد، أو تاريخه ودقيقته، أو رقمه في السجل.",
      relation: "قل إن كان الاسم اسمك أو اسم شخص آخر.",
      details: "قل ما تريدنا أن نفعله.",
      tooLong: "اجعل التفاصيل أقل من {limit} حرف.",
      reply: "اكتب عنوان بريد نستطيع الإجابة عليه، أو اتركه فارغًا.",
    },
  },
  fr: {
    about: "La demande concerne",
    kinds: { name: "Un nom sur une inscription", other: "Autre chose concernant mes données" },
    entry: "L'inscription",
    entryOptional: "L'inscription, s'il y en a une",
    entryPlaceholder: "Son lien, 2027-03-14 · 09:41, ou MS-000342",
    relation: "Le nom est",
    relations: { mine: "Le mien", someoneElse: "Celui de quelqu'un d'autre" },
    detailsName: "Ce que nous devrions savoir, si vous le souhaitez",
    detailsOther: "Ce que nous devrions faire",
    reply: "Une adresse où vous répondre, si vous voulez une réponse",
    replyHint: "Utilisée uniquement pour répondre à cette demande.",
    trap: "Site web",
    send: "Envoyer la demande",
    sending: "Envoi…",
    sent: {
      title: "Reçue.",
      text: "Une personne examine chaque demande et y donne suite dans un délai de {days}. Si vous avez laissé une adresse, la réponse y sera envoyée.",
    },
    failed: {
      incomplete: "La demande n'était pas complète. Veuillez réessayer.",
      busy: "Cela fait plusieurs demandes en peu de temps. Une personne lit chacune d'elles ; réessayez bientôt.",
      unsent: "La demande n'a pas pu être envoyée. Veuillez réessayer.",
      offline: "La demande n'a pas pu être envoyée. Vérifiez la connexion et réessayez.",
    },
    refused: {
      kind: "Choisissez l'objet de la demande.",
      entry: "Indiquez le lien de l'inscription, sa date et sa minute, ou son numéro de registre.",
      relation: "Dites si le nom est le vôtre ou celui de quelqu'un d'autre.",
      details: "Dites ce que vous aimeriez que nous fassions.",
      tooLong: "Limitez les détails à moins de {limit} caractères.",
      reply: "Indiquez une adresse e-mail à laquelle répondre, ou laissez le champ vide.",
    },
  },
  es: {
    about: "La solicitud trata sobre",
    kinds: { name: "Un nombre en una inscripción", other: "Otra cosa sobre mis datos" },
    entry: "La inscripción",
    entryOptional: "La inscripción, si la hay",
    entryPlaceholder: "Su enlace, 2027-03-14 · 09:41 o MS-000342",
    relation: "El nombre es",
    relations: { mine: "El mío", someoneElse: "El de otra persona" },
    detailsName: "Lo que debamos saber, si quieres",
    detailsOther: "Qué debemos hacer",
    reply: "Una dirección para responderte, si quieres respuesta",
    replyHint: "Solo se usa para responder a esta solicitud.",
    trap: "Sitio web",
    send: "Enviar la solicitud",
    sending: "Enviando…",
    sent: {
      title: "Recibida.",
      text: "Una persona revisa cada solicitud y actúa en un plazo de {days}. Si dejaste una dirección, la respuesta llegará allí.",
    },
    failed: {
      incomplete: "La solicitud no estaba completa. Vuelve a intentarlo.",
      busy: "Son varias solicitudes en poco tiempo. Una persona lee cada una; vuelve a intentarlo dentro de poco.",
      unsent: "No se ha podido enviar la solicitud. Vuelve a intentarlo.",
      offline: "No se ha podido enviar la solicitud. Comprueba la conexión y vuelve a intentarlo.",
    },
    refused: {
      kind: "Elige de qué trata la solicitud.",
      entry: "Indica el enlace de la inscripción, su fecha y su minuto, o su número de registro.",
      relation: "Indica si el nombre es el tuyo o el de otra persona.",
      details: "Indica qué quieres que hagamos.",
      tooLong: "Los detalles deben tener menos de {limit} caracteres.",
      reply: "Indica una dirección de correo a la que podamos responder, o déjala vacía.",
    },
  },
  zh: {
    about: "申请内容涉及",
    kinds: { name: "记录上的名字", other: "关于我的数据的其他事项" },
    entry: "记录",
    entryOptional: "记录（如有）",
    entryPlaceholder: "它的链接、2027-03-14 · 09:41 或 MS-000342",
    relation: "这个名字是",
    relations: { mine: "我的", someoneElse: "别人的" },
    detailsName: "如有需要我们了解的情况，请填写",
    detailsOther: "需要我们做什么",
    reply: "如果希望得到答复，请留下地址",
    replyHint: "仅用于答复本申请。",
    trap: "网站",
    send: "发送申请",
    sending: "正在发送…",
    sent: {
      title: "已收到。",
      text: "每一项申请都会由专人审阅，并在 {days}内处理。如果您留下了地址，答复会发到那里。",
    },
    failed: {
      incomplete: "申请不完整，请重试。",
      busy: "短时间内提交了多项申请。每一项都会由专人阅读，请稍后再试。",
      unsent: "申请未能发送，请重试。",
      offline: "申请未能发送。请检查网络连接后重试。",
    },
    refused: {
      kind: "请选择申请涉及的内容。",
      entry: "请提供记录的链接、日期和分钟，或登记编号。",
      relation: "请说明这个名字是您的还是别人的。",
      details: "请说明您希望我们做什么。",
      tooLong: "详情请控制在 {limit} 个字符以内。",
      reply: "请提供一个我们可以答复的电子邮件地址，或留空。",
    },
  },
  ja: {
    about: "依頼の内容",
    kinds: { name: "記録上の名前", other: "わたしのデータに関するその他のこと" },
    entry: "記録",
    entryOptional: "記録（ある場合）",
    entryPlaceholder: "リンク、2027-03-14 · 09:41、またはMS-000342",
    relation: "その名前は",
    relations: { mine: "わたしのもの", someoneElse: "ほかの人のもの" },
    detailsName: "お伝えいただきたいことがあれば",
    detailsOther: "こちらで何をすればよいか",
    reply: "返信をご希望の場合は、連絡先のアドレス",
    replyHint: "この依頼への返信にのみ使います。",
    trap: "ウェブサイト",
    send: "依頼を送信する",
    sending: "送信しています…",
    sent: {
      title: "受け付けました。",
      text: "すべての依頼に人が目を通し、{days}以内に対応します。アドレスを残された場合は、そちらに返信します。",
    },
    failed: {
      incomplete: "依頼の内容が不完全です。もう一度お試しください。",
      busy: "短時間に複数の依頼が届いています。すべてに人が目を通しますので、少し時間をおいてお試しください。",
      unsent: "依頼を送信できませんでした。もう一度お試しください。",
      offline: "依頼を送信できませんでした。接続を確認して、もう一度お試しください。",
    },
    refused: {
      kind: "依頼の内容を選んでください。",
      entry: "記録のリンク、日付と分、または登録番号を入力してください。",
      relation: "その名前があなたのものか、ほかの人のものかを選んでください。",
      details: "こちらで何をすればよいかを書いてください。",
      tooLong: "詳細は{limit}文字以内でお書きください。",
      reply: "返信できるメールアドレスを入力するか、空欄のままにしてください。",
    },
  },
});
