/* Roadmap data. offset = [startDay, endDay] counted from launch day (Day 0). status: done | active | planned.
   Only mark "done" what really exists. Edit freely; the page recalculates dates from LAUNCH_DATE in config.js. */
window.NPCME_ROADMAP = [
  { id: "p0", offset: [-21, 0], title: { en: "Phase 0 · Awakening Prep", ar: "المرحلة ٠ · تحضير الصحوة" },
    goal: { en: "Everything ready before the coin goes live.", ar: "كل شيء جاهز قبل إطلاق العملة." },
    items: [
      { s: "done", en: "Website v1: 3D crowd, Awakening game, EN/AR", ar: "الموقع v1: حشد ثلاثي الأبعاد ولعبة الصحوة بالإنجليزية والعربية" },
      { s: "done", en: "Tools: Script Detector, PFP Maker, Meme Maker", ar: "الأدوات: كاشف النص وصانع الصورة الشخصية وصانع الميمز" },
      { s: "done", en: "Apps: Awakening Quiz and daily Loop Breaker", ar: "التطبيقات: اختبار الصحوة وكاسر الحلقة اليومي" },
      { s: "done", en: "Whitepaper draft v0.1, roadmap page, Join & Build hub", ar: "مسودة الورقة البيضاء ٠٫١ وصفحة خارطة الطريق ومركز الانضمام" },
      { s: "done", en: "NPC Cards v1: 9 cards, 4 tiers with transformations, daily pack, 4 card games, 3 add-ons", ar: "بطاقات NPC الإصدار ١: ٩ بطاقات و٤ مستويات بتحولات وحزمة يومية و٤ ألعاب و٣ إضافات" },
      { s: "done", en: "Cards v2: holo trading-card design, 3-card daily pack, Card Duel battle game vs a 5-agent ladder, sound effects", ar: "البطاقات الإصدار ٢: تصميم بطاقات هولوغرافية وحزمة يومية من ٣ بطاقات ولعبة مبارزة البطاقات ضد ٥ عملاء ومؤثرات صوتية" },
      { s: "done", en: "NPC Power Clash v2: 10 fighters (world-leader parodies + rival meme-coin animals), skeletal animation, 14 actions, signature specials, ultimates, dynamic camera and impact effects", ar: "صراع القوة الإصدار ٢: ١٠ مقاتلين (محاكاة لقادة عالم وحيوانات عملات ميم منافسة) وحركة هيكلية و١٤ حركة وحركات خاصة وضربات قصوى وكاميرا ديناميكية ومؤثرات اصطدام" },
      { s: "done", en: "Awakening Hub: Daily Glitch, The Journey, Spot the Script, NPC Passport and daily quests; grouped menu, search and phone tab bar", ar: "مركز الصحوة: خلل اليوم والرحلة واكشف النص وجواز NPC والمهام اليومية؛ قائمة منظمة وبحث وشريط سفلي للهاتف" },
      { s: "done", en: "Hidden Messages page with sourced cases and the audio Reverse Lab", ar: "صفحة الرسائل الخفية مع حالات موثقة المصادر ومختبر الصوت المعكوس" },
      { s: "done", en: "Community Projects board: post projects and ideas, maintainer approval", ar: "لوحة مشاريع المجتمع: نشر المشاريع والأفكار بموافقة المشرف" },
      { s: "done", en: "Public GitHub repository and public hosting", ar: "مستودع علني على GitHub واستضافة عامة" },
      { s: "active", en: "Accounts, My Panel, Project Board and admin panel: switched on, now in testing", ar: "الحسابات ولوحتي ولوحة المشاريع والإدارة: مفعّلة وقيد الاختبار" },
      { s: "active", en: "Living Crowd, Together Canvas, Weekly Challenge, Endless Story, profiles and crews", ar: "الحشد الحي واللوحة المشتركة وتحدي الأسبوع والحكاية المستمرة والملفات والفِرق" },
      { s: "active", en: "Members Chat: lobby, groups, project rooms, voice notes and calls", ar: "دردشة الأعضاء: ردهة ومجموعات وغرف مشاريع ورسائل صوتية ومكالمات" },
      { s: "active", en: "Fill official links, contract and tokenomics in the config file", ar: "تعبئة الروابط الرسمية والعقد والتوكنوميكس في ملف الإعداد" },
      { s: "planned", en: "Custom domain", ar: "نطاق خاص" },
      { s: "planned", en: "Announce the relationship with NPC (only after their agreement; date set then)", ar: "إعلان العلاقة مع NPC (بعد موافقتهم فقط؛ يُحدد الموعد حينها)" }
    ] },
  { id: "p1", offset: [0, 7], title: { en: "Phase 1 · Launch", ar: "المرحلة ١ · الإطلاق" },
    goal: { en: "Coin live, channels open, everyone knows where to verify.", ar: "العملة تعمل والقنوات مفتوحة والجميع يعرف أين يتحقق." },
    items: [
      { s: "planned", en: "Token live; contract verified on the explorer and pinned everywhere", ar: "العملة تعمل؛ العقد موثق على المستكشف ومثبت في كل مكان" },
      { s: "planned", en: "Buy hub activated with chart and explorer links", ar: "تفعيل مركز الشراء مع روابط الرسم البياني والمستكشف" },
      { s: "planned", en: "X and Telegram opened with moderators and rules", ar: "فتح إكس وتيليجرام مع مشرفين وقواعد" },
      { s: "planned", en: "First weekly Awakening post and meme call", ar: "أول منشور أسبوعي للصحوة ودعوة لصناعة الميمز" }
    ] },
  { id: "p2", offset: [7, 30], title: { en: "Phase 2 · Wake the Crowd", ar: "المرحلة ٢ · إيقاظ الحشد" },
    goal: { en: "Turn visitors into participants.", ar: "تحويل الزوار إلى مشاركين." },
    items: [
      { s: "done", en: "Shared, moderated Support Wall (backend) so all visitors see the same posts", ar: "جدار دعم مشترك ومُراجَع (خلفية) ليرى كل الزوار المنشورات نفسها" },
      { s: "planned", en: "Weekly Random Support featured on X", ar: "إبراز دعم الأسبوع العشوائي على إكس" },
      { s: "planned", en: "First community poll: what to build next", ar: "أول استطلاع مجتمعي: ماذا نبني تاليًا" },
      { s: "planned", en: "Meme and art contest #1", ar: "مسابقة ميمز وفن رقم ١" }
    ] },
  { id: "p3", offset: [30, 60], title: { en: "Phase 3 · Build Together", ar: "المرحلة ٣ · نبني معًا" },
    goal: { en: "Open the workshop.", ar: "فتح الورشة للجميع." },
    items: [
      { s: "planned", en: "Choose a licence and list beginner-friendly tasks", ar: "اختيار ترخيص وإدراج مهام مناسبة للمبتدئين" },
      { s: "planned", en: "Task board with sizes and statuses", ar: "لوحة مهام بأحجام وحالات" },
      { s: "done", en: "Contributor recognition (non-transferable badges, public profiles)", ar: "تقدير المساهمين (شارات غير قابلة للنقل وقاعة مشاهير)" },
      { s: "planned", en: "More glitches and levels for the Awakening game", ar: "المزيد من الأخطاء والمستويات للعبة الصحوة" },
      { s: "planned", en: "Card Season 2: new cards and games designed and voted by the community", ar: "الموسم ٢ للبطاقات: بطاقات وألعاب جديدة يصممها المجتمع ويصوّت عليها" },
      { s: "planned", en: "Hidden Messages: community-researched cases (each one needs a source)", ar: "الرسائل الخفية: حالات يبحثها المجتمع (كل حالة تحتاج مصدرًا)" }
    ] },
  { id: "p4", offset: [60, 120], title: { en: "Phase 4 · Lucid", ar: "المرحلة ٤ · الوعي" },
    goal: { en: "Take the experience everywhere.", ar: "نقل التجربة إلى كل مكان." },
    items: [
      { s: "done", en: "Installable mobile app (PWA) with offline mode, the daily Loop Breaker and your NPC cards", ar: "تطبيق جوال قابل للتثبيت (PWA) مع كاسر الحلقة اليومي وبطاقات NPC" },
      { s: "done", en: "Card backup code: move your collection to another device", ar: "رمز نسخ احتياطي للبطاقات: انقل مجموعتك إلى جهاز آخر" },
      { s: "active", en: "Telegram daily post: built, waiting for the bot to be created", ar: "منشور تيليجرام اليومي: جاهز بانتظار إنشاء البوت" },
      { s: "planned", en: "More languages (community translators)", ar: "لغات أكثر (مترجمو المجتمع)" },
      { s: "planned", en: "Joint events with the NPC community, if agreed", ar: "فعاليات مشتركة مع مجتمع NPC إن تم الاتفاق" }
    ] },
  { id: "p5", offset: [120, 365], title: { en: "Phase 5 · Beyond the Matrix", ar: "المرحلة ٥ · ما وراء الماتريكس" },
    goal: { en: "Let the community decide.", ar: "ليقرر المجتمع." },
    items: [
      { s: "planned", en: "Features chosen by community vote (each reviewed for legal and security risk first)", ar: "ميزات يختارها المجتمع بالتصويت (تُراجع كلٌّ منها قانونيًا وأمنيًا أولًا)" },
      { s: "planned", en: "Optional on-chain version of cards, only if the community votes yes AND after legal and security review", ar: "نسخة اختيارية للبطاقات على السلسلة، فقط إن صوّت المجتمع بنعم وبعد مراجعة قانونية وأمنية" },
      { s: "planned", en: "Cross-community games and collaborations", ar: "ألعاب وتعاونات بين المجتمعات" }
    ] }
];
