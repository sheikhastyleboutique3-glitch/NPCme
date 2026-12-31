/* Join & Build content. Edit freely. */
window.NPCME_JOIN = {
  roles: [
    { ico: "code", t: { en: "Developer", ar: "مبرمج" }, d: { en: "Add glitches, apps and tools. Plain HTML/CSS/JS, no build step.", ar: "أضف أخطاء وتطبيقات وأدوات. HTML/CSS/JS عادية بلا خطوة بناء." } },
    { ico: "pen", t: { en: "Designer / Artist", ar: "مصمم / فنان" }, d: { en: "Mascot poses, stickers, banners, animations, 3D ideas.", ar: "أوضاع للتميمة وملصقات ولافتات ورسوم متحركة وأفكار ثلاثية الأبعاد." } },
    { ico: "translate", t: { en: "Translator / Writer", ar: "مترجم / كاتب" }, d: { en: "Translate the site and whitepaper, write lore and posts.", ar: "ترجم الموقع والورقة البيضاء واكتب القصة والمنشورات." } },
    { ico: "smile", t: { en: "Meme Maker", ar: "صانع ميمز" }, d: { en: "Use the Meme Maker and post on X with the community tag.", ar: "استخدم صانع الميمز وانشر على إكس بوسم المجتمع." } },
    { ico: "shield", t: { en: "Moderator / Raider", ar: "مشرف / رائد حملات" }, d: { en: "Keep chats safe, welcome newcomers, organise friendly raids.", ar: "حافظ على أمان الدردشات ورحّب بالقادمين الجدد ونظّم حملات ودية." } },
    { ico: "heart", t: { en: "Supporter", ar: "داعم" }, d: { en: "Vote on the wall, share, bring one friend. That counts.", ar: "صوّت على الجدار وشارك وأحضر صديقًا واحدًا. هذا يُحسب." } }
  ],
  steps: {
    en: ["Pick a role above and say hi in the community chat.", "Choose a task from Open tasks (or propose your own).", "Build it. Small and finished beats big and unfinished.", "Post it on the Support Wall with a screenshot or link.", "The community votes, and good work gets featured."],
    ar: ["اختر دورًا من الأعلى وألقِ التحية في دردشة المجتمع.", "اختر مهمة من المهام المفتوحة (أو اقترح مهمتك).", "نفّذها. الصغير المكتمل أفضل من الكبير غير المكتمل.", "انشرها على جدار الدعم مع لقطة شاشة أو رابط.", "يصوّت المجتمع، والعمل الجيد يُبرَز."]
  },
  bounties: [
    { id: "b1", art: "t_translate", size: "M", t: { en: "Translate the whitepaper into French, Spanish or Turkish", ar: "ترجمة الورقة البيضاء إلى الفرنسية أو الإسبانية أو التركية" } },
    { id: "b2", art: "t_poses", size: "S", t: { en: "Design 5 new mascot poses for stickers", ar: "تصميم ٥ أوضاع جديدة للتميمة كملصقات" } },
    { id: "b3", art: "t_glitches", size: "M", t: { en: "Create 3 new hidden glitches for the Awakening game", ar: "إنشاء ٣ أخطاء مخفية جديدة للعبة الصحوة" } },
    { id: "b4", art: "t_bot", size: "L", t: { en: "Build the Telegram bot: daily glitch and streaks", ar: "بناء بوت تيليجرام: خلل يومي وسلاسل أيام" } },
    { id: "b5", art: "t_challenges", size: "S", t: { en: "Write 10 new Loop Breaker daily challenges (EN + AR)", ar: "كتابة ١٠ تحديات يومية جديدة لكاسر الحلقة (إنجليزي وعربي)" } },
    { id: "b7", art: "t_card", size: "M", t: { en: "Design a new NPC card (art for all 4 tiers + a power idea)", ar: "تصميم بطاقة NPC جديدة (رسوم للمستويات الأربعة + فكرة قوة)" } },
    { id: "b8", art: "t_research", size: "S", t: { en: "Research one hidden-message case with a reliable source", ar: "بحث حالة رسالة خفية واحدة مع مصدر موثوق" } },
    { id: "b9", art: "t_secrets", size: "M", t: { en: "Translate the Hidden Messages page into another language", ar: "ترجمة صفحة الرسائل الخفية إلى لغة أخرى" } },
    { id: "b6", art: "t_backend", size: "L", t: { en: "Backend for the shared Support Wall with moderation", ar: "خلفية لجدار الدعم المشترك مع المراجعة" } }
  ],
  rules: {
    en: ["Be kind. No harassment, hate or threats.", "No financial promises, no price predictions presented as facts.", "No scams. Never ask anyone for a seed phrase or private key.", "Credit other people's work. No stolen art.", "Keep it fun. We are NPCs who noticed, not a cult."],
    ar: ["كن لطيفًا. لا مضايقة ولا كراهية ولا تهديد.", "لا وعود مالية ولا توقعات أسعار تُعرض كحقائق.", "لا احتيال. لا تطلب من أحد عبارة استرداد أو مفتاحًا خاصًا أبدًا.", "انسب العمل لأصحابه. لا فن مسروق.", "حافظ على المرح. نحن NPCs لاحظنا، ولسنا طائفة."]
  },
  colors: [["#0a0a0b", "Void"], ["#f2f2f2", "Script"], ["#3aa0e8", "Blue"], ["#9b9b9b", "NPC Grey"], ["#ffd7ad", "Awake Skin"], ["#7df9ff", "Signal"]]
};
