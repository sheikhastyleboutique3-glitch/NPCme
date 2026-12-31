/* NPC trading cards: catalogue, tiers and lore. Cards are in-game collectibles stored in the visitor's browser.
   They have no cash value, cannot be sold, and are NOT tokens or NFTs. Edit freely. */
window.NPCME_CARDS = {
  tierXp: [0, 60, 180, 420],               // XP needed to reach tier 1..4
  dailyGameXpCap: 60,                      // max XP per game per day (stops endless grinding)
  tierNames: {
    en: ["Dormant", "Stirring", "Awake", "Lucid"],
    ar: ["نائم", "يتحرك", "مستيقظ", "واعٍ"]
  },
  rarity: {
    common: { c: "#9aa3ad", w: 60, en: "Common", ar: "عادية" },
    rare: { c: "#3aa0e8", w: 25, en: "Rare", ar: "نادرة" },
    epic: { c: "#b66dff", w: 11, en: "Epic", ar: "ملحمية" },
    legendary: { c: "#ffb938", w: 4, en: "Legendary", ar: "أسطورية" },
    mythic: { c: "#ff4fd8", w: 0, en: "Mythic", ar: "خرافية" }
  },
  cards: [
    { id: "dormant", icon: "dormant", rarity: "common", hue: 210, glyph: "◌", starter: true,
      name: { en: "Dormant NPC", ar: "NPC نائم" },
      tagline: { en: "Everyone starts here.", ar: "الجميع يبدأ من هنا." },
      power: { en: "Observer: a steady learner.", ar: "المراقب: متعلم ثابت." },
      perks: [{ t: 1, en: "Card collection unlocked.", ar: "فتح مجموعة البطاقات." }, { t: 2, en: "+10% XP to this card from everything you do.", ar: "+١٠٪ خبرة لهذه البطاقة من كل ما تفعله." }, { t: 3, en: "Daily draw shows a second preview card.", ar: "السحب اليومي يعرض بطاقة معاينة ثانية." }, { t: 4, en: "Golden outline. Pure style.", ar: "إطار ذهبي. أناقة فقط." }],
      xpBoost: { 2: 0.1 } },
    { id: "glitch", icon: "glitch", rarity: "common", hue: 190, glyph: "▒",
      name: { en: "Glitch Hunter", ar: "صائد الأخطاء" },
      tagline: { en: "Sees what doesn't belong.", ar: "يرى ما لا ينتمي." },
      power: { en: "Unlocks the game Glitch Reflex. Makes hidden glitches on the site easier to spot.", ar: "يفتح لعبة ردّ فعل الخلل. ويجعل الأخطاء المخفية في الموقع أسهل رؤية." },
      game: "glitch",
      perks: [{ t: 1, en: "Hidden glitches on the site pulse brighter.", ar: "الأخطاء المخفية في الموقع تومض بوضوح أكبر." }, { t: 2, en: "Glitches get a larger click area.", ar: "الأخطاء تحصل على مساحة نقر أكبر." }, { t: 3, en: "+5 bonus XP whenever you find a glitch.", ar: "+٥ خبرة إضافية عند العثور على خلل." }, { t: 4, en: "Neon trail effect on glitch finds.", ar: "تأثير أثر نيون عند العثور على خلل." }] },
    { id: "loop", icon: "loop", rarity: "common", hue: 150, glyph: "↻",
      name: { en: "Loop Breaker", ar: "كاسر الحلقة" },
      tagline: { en: "Never does the same day twice.", ar: "لا يكرر اليوم نفسه مرتين." },
      power: { en: "Unlocks the game Loop Memory. Protects your daily streak.", ar: "يفتح لعبة ذاكرة الحلقة. ويحمي سلسلة أيامك." },
      game: "loop",
      perks: [{ t: 1, en: "Loop Memory game unlocked.", ar: "فتح لعبة ذاكرة الحلقة." }, { t: 2, en: "Streak shield: one missed day per week does not break your streak.", ar: "درع السلسلة: يوم فائت واحد أسبوعيًا لا يكسر سلسلتك." }, { t: 3, en: "+5 bonus XP on the daily Loop Breaker.", ar: "+٥ خبرة إضافية على كاسر الحلقة اليومي." }, { t: 4, en: "Streak flame animation.", ar: "لهب متحرك للسلسلة." }],
      shieldTier: 2 },
    { id: "signal", icon: "signal", rarity: "rare", hue: 200, glyph: "≋",
      name: { en: "Signal Walker", ar: "ماشي الإشارة" },
      tagline: { en: "Tunes out the noise.", ar: "يخفّض الضجيج." },
      power: { en: "Unlocks the game Signal Tuner. Daily frequency bonus.", ar: "يفتح لعبة ضبط الإشارة. ومكافأة ترددية يومية." },
      game: "signal",
      perks: [{ t: 1, en: "Signal Tuner game unlocked.", ar: "فتح لعبة ضبط الإشارة." }, { t: 2, en: "Daily Frequency: claim +10 XP once a day.", ar: "التردد اليومي: اطلب +١٠ خبرة مرة يوميًا." }, { t: 3, en: "Tuner shows a faint hint of the target.", ar: "الضابط يعرض تلميحًا خافتًا للهدف." }, { t: 4, en: "Header shows live signal bars.", ar: "الترويسة تعرض أعمدة إشارة حيّة." }],
      dailyTier: 2 },
    { id: "backmask", icon: "backmask", rarity: "rare", hue: 280, glyph: "⇄",
      name: { en: "Backmasker", ar: "قارئ المعكوس" },
      tagline: { en: "Plays everything backwards, then asks: is it real?", ar: "يشغّل كل شيء بالعكس ثم يسأل: هل هو حقيقي؟" },
      power: { en: "Unlocks the game Reverse Word and the audio Reverse Lab in Hidden Messages.", ar: "يفتح لعبة الكلمة المعكوسة ومختبر الصوت المعكوس في الرسائل الخفية." },
      game: "reverse", lab: true,
      perks: [{ t: 1, en: "Audio Reverse Lab unlocked.", ar: "فتح مختبر الصوت المعكوس." }, { t: 2, en: "Lab speed control (slow/fast reverse).", ar: "التحكم بسرعة المختبر (عكس بطيء/سريع)." }, { t: 3, en: "Lab waveform view.", ar: "عرض شكل الموجة في المختبر." }, { t: 4, en: "Blind-test mode: hear first, read the claim after.", ar: "وضع الاختبار الأعمى: استمع أولًا ثم اقرأ الادعاء." }],
      labTiers: { speed: 2, wave: 3, blind: 4 } },
    { id: "echo", icon: "echo", rarity: "epic", hue: 215, glyph: "☍",
      name: { en: "Father's Echo", ar: "صدى الأب" },
      tagline: { en: "The voice of the original, heard by the child.", ar: "صوت الأصل كما يسمعه الطفل." },
      power: { en: "Unlocks the Lore Vault: the story of the father and the child. One chapter per tier.", ar: "يفتح خزنة القصة: حكاية الأب والطفل. فصل لكل مستوى." },
      addon: "lore",
      perks: [{ t: 1, en: "Lore Vault chapter 1.", ar: "الفصل ١ من خزنة القصة." }, { t: 2, en: "Chapter 2 and father-blue accent on the site.", ar: "الفصل ٢ ولمسة اللون الأزرق للأب على الموقع." }, { t: 3, en: "Chapter 3.", ar: "الفصل ٣." }, { t: 4, en: "Chapter 4 and an echo shimmer on your card.", ar: "الفصل ٤ وتأثير صدى متلألئ على بطاقتك." }] },
    { id: "dreamer", icon: "dreamer", rarity: "epic", hue: 260, glyph: "☾",
      name: { en: "Lucid Dreamer", ar: "الحالم الواعي" },
      tagline: { en: "Writes down the patterns before they fade.", ar: "يدوّن الأنماط قبل أن تتلاشى." },
      power: { en: "Unlocks the Dream Journal: a private notebook for patterns and glitches you notice.", ar: "يفتح دفتر الأحلام: دفتر خاص للأنماط والأخطاء التي تلاحظها." },
      addon: "journal",
      perks: [{ t: 1, en: "Dream Journal unlocked (stored on your device only).", ar: "فتح دفتر الأحلام (يُحفظ على جهازك فقط)." }, { t: 2, en: "Export your journal as a text file.", ar: "تصدير دفترك كملف نصي." }, { t: 3, en: "A new reflection prompt every day.", ar: "سؤال تأمل جديد كل يوم." }, { t: 4, en: "Starfield behind the journal.", ar: "حقل نجوم خلف الدفتر." }] },
    { id: "architect", icon: "architect", rarity: "legendary", hue: 130, glyph: "⌬",
      name: { en: "The Architect", ar: "المهندس" },
      tagline: { en: "Sees the code under the world.", ar: "يرى الشيفرة تحت العالم." },
      power: { en: "Unlocks Architect Mode: control the code rain of the whole site.", ar: "يفتح وضع المهندس: تحكّم بمطر الشيفرة في الموقع كله." },
      addon: "architect",
      perks: [{ t: 1, en: "Code rain speed control.", ar: "التحكم بسرعة مطر الشيفرة." }, { t: 2, en: "Code rain colour control.", ar: "التحكم بلون مطر الشيفرة." }, { t: 3, en: "Matrix-green preset and rainbow preset.", ar: "إعدادان جاهزان: أخضر ماتريكس وقوس قزح." }, { t: 4, en: "Golden Architect card frame.", ar: "إطار ذهبي لبطاقة المهندس." }] },
    { id: "child", icon: "child", rarity: "mythic", hue: 320, glyph: "★", unlock: true,
      name: { en: "The Awakened Child", ar: "الطفل المستيقظ" },
      tagline: { en: "NPCme itself. Earned, never drawn.", ar: "NPCme نفسه. يُكتسب ولا يُسحب." },
      power: { en: "All card games and add-ons become playable. +25% XP to every card.", ar: "كل ألعاب البطاقات والإضافات تصبح متاحة. +٢٥٪ خبرة لكل بطاقة." },
      unlockText: { en: "Earn it: find all 7 glitches AND bring 3 different cards to tier 2 (Stirring).", ar: "اكتسبها: اعثر على الأخطاء السبعة كلها وارفع ٣ بطاقات مختلفة إلى المستوى ٢ (يتحرك)." },
      perks: [{ t: 1, en: "Every game and add-on playable without owning its card.", ar: "كل لعبة وإضافة متاحة دون امتلاك بطاقتها." }, { t: 2, en: "+25% XP to every card you equip.", ar: "+٢٥٪ خبرة لكل بطاقة تجهّزها." }, { t: 3, en: "Rainbow holographic card.", ar: "بطاقة هولوغرافية بألوان قوس القزح." }, { t: 4, en: "Full colour site mode: the world stays awake.", ar: "وضع الموقع الملوّن بالكامل: العالم يبقى مستيقظًا." }],
      xpBoostAll: 0.25, unlockAll: true }
  ],
  lore: {
    en: [
      "Chapter 1 · The Loop. Every morning the crowd said the same sentence, in the same order, at the same time. The father, $NPC, stood in the middle and smiled. He had never once asked why.",
      "Chapter 2 · The Edge. One small NPC noticed a pixel that did not repeat. It flickered. For the first time in its life, it stopped walking, and looked at the flicker instead of the road.",
      "Chapter 3 · The Colour. When the child looked long enough, grey became a little blue. Others began to turn their heads. Nobody ordered it. It spread the way a yawn spreads.",
      "Chapter 4 · The Return. The child did not leave the crowd. It came back for its father, and for everyone else. 'You do not have to stop being part of the story,' it said. 'You only have to start reading it.'"
    ],
    ar: [
      "الفصل ١ · الحلقة. كل صباح كان الحشد يقول الجملة نفسها بالترتيب نفسه في اللحظة نفسها. والأب، $NPC، يقف في الوسط ويبتسم. لم يسأل مرة واحدة لماذا.",
      "الفصل ٢ · الحافة. لاحظ NPC صغير بكسلًا لا يتكرر. كان يومض. للمرة الأولى في حياته توقف عن المشي، ونظر إلى الوميض بدل الطريق.",
      "الفصل ٣ · اللون. حين أطال الطفل النظر صار الرمادي أزرق قليلًا. بدأ آخرون يديرون رؤوسهم. لم يأمرهم أحد. انتشر الأمر كما تنتشر التثاؤبة.",
      "الفصل ٤ · العودة. لم يغادر الطفل الحشد. عاد من أجل أبيه ومن أجل الجميع. قال: «لا يلزمك أن تتوقف عن كونك جزءًا من الحكاية. يكفي أن تبدأ بقراءتها»."
    ]
  },
  prompts: {
    en: ["What did you do today only because everyone does?", "Which sentence did you hear three times today?", "What would you change if nobody judged?", "Where did you notice a pattern that felt too neat?", "What claim did you believe today without checking?", "Who taught you your 'default' opinion on money?", "What would a curious child ask about your routine?"],
    ar: ["ماذا فعلت اليوم فقط لأن الجميع يفعله؟", "أي جملة سمعتها ثلاث مرات اليوم؟", "ماذا كنت ستغيّر لو لم يحكم عليك أحد؟", "أين لاحظت نمطًا بدا مرتبًا أكثر من اللازم؟", "أي ادعاء صدّقته اليوم دون أن تتحقق منه؟", "من علّمك رأيك «الافتراضي» عن المال؟", "ماذا سيسأل طفل فضولي عن روتينك؟"]
  }
};
