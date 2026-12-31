/* Battle stats for NPC cards + the enemy ladder for Card Duel. Edit freely.
   Types form a cycle: glitch > code > signal > dream > loop > glitch. "origin" and "awake" are neutral.
   Weakness = x1.5 damage. Resistance = -10 damage (see weakMult / resist). Each tier adds +20 AWR (HP) and +10 to every move. */
window.NPCME_BATTLE = {
  critChance: 0.1,
  weakMult: 1.5,             // damage multiplier when the defender is weak to the attacker's type
  resist: 10,                // damage reduction when the defender resists the attacker's type           // 10% chance of a x1.5 critical hit; every hit also varies by ±15% (rounded to 5)
  types: {
    glitch: { c: "#2fd6e8", c2: "#0b5560", icon: "glitch", en: "Glitch", ar: "خلل", beats: "code" },
    code:   { c: "#ffb938", c2: "#6b4300", icon: "terminal", en: "Code", ar: "شيفرة", beats: "signal" },
    signal: { c: "#3aa0e8", c2: "#0d3a66", icon: "signal", en: "Signal", ar: "إشارة", beats: "dream" },
    dream:  { c: "#9b6bff", c2: "#33196b", icon: "dreamer", en: "Dream", ar: "حلم", beats: "loop" },
    loop:   { c: "#46d17a", c2: "#0f4a26", icon: "loop", en: "Loop", ar: "حلقة", beats: "glitch" },
    origin: { c: "#c3c7cf", c2: "#3a3d44", icon: "dormant", en: "Origin", ar: "أصل", beats: null },
    awake:  { c: "#ff4fd8", c2: "#5a1250", icon: "star", en: "Awake", ar: "مستيقظ", beats: null }
  },
  /* fx: heal:n | drain:n (enemy loses n energy) | stun (coin flip: enemy skips a turn) | weaken:n (enemy's next hit -n) | recoil:n | surge (coin: +20 dmg) */
  stats: {
    dormant:  { no: 1, type: "origin", hp: 50, retreat: 1, flavor: { en: "It repeats the same line every day. But lately it has paused before speaking.", ar: "يكرر الجملة نفسها كل يوم. لكنه مؤخرًا صار يتوقف قبل أن يتكلم." },
      moves: [{ cost: 1, dmg: 10, en: "Default Dialogue", ar: "حوار افتراضي" }, { cost: 2, dmg: 20, fx: { weaken: 10 }, en: "Blank Stare", ar: "نظرة فارغة", t: { en: "Opponent's next attack does 10 less damage.", ar: "هجوم الخصم التالي يقل ١٠." } }] },
    glitch:   { no: 2, type: "glitch", hp: 60, retreat: 1, flavor: { en: "It counts the pixels that flicker. Nobody else ever noticed them.", ar: "يعدّ البكسلات التي تومض. لم يلاحظها أحد غيره." },
      moves: [{ cost: 1, dmg: 20, en: "Pixel Flicker", ar: "وميض البكسل" }, { cost: 3, dmg: 40, fx: { stun: 1 }, en: "Frame Skip", ar: "تخطي الإطار", t: { en: "Flip a coin. Heads: the opponent skips its next turn.", ar: "اقلب عملة. وجه: الخصم يتخطى دوره التالي." } }] },
    loop:     { no: 3, type: "loop", hp: 70, retreat: 2, flavor: { en: "Same street, same hour, same coffee. Today it took the other road.", ar: "الشارع نفسه والساعة نفسها والقهوة نفسها. اليوم سلك الطريق الآخر." },
      moves: [{ cost: 1, dmg: 10, fx: { heal: 10 }, en: "Déjà Vu", ar: "ديجا فو", t: { en: "Heal 10.", ar: "استعد ١٠." } }, { cost: 3, dmg: 60, en: "Break the Loop", ar: "اكسر الحلقة" }] },
    signal:   { no: 4, type: "signal", hp: 70, retreat: 1, flavor: { en: "Under all the noise there is one clear note. It walks toward it.", ar: "تحت كل الضجيج نغمة واحدة صافية. يمشي نحوها." },
      moves: [{ cost: 2, dmg: 30, en: "Static Burst", ar: "دفقة تشويش" }, { cost: 3, dmg: 40, fx: { heal: 20 }, en: "Clear Frequency", ar: "تردد صافٍ", t: { en: "Heal 20.", ar: "استعد ٢٠." } }] },
    backmask: { no: 5, type: "signal", hp: 70, retreat: 2, flavor: { en: "Play it backwards and you hear words. Play it again and you hear yourself.", ar: "شغّله بالعكس فتسمع كلمات. شغّله مرة أخرى فتسمع نفسك." },
      moves: [{ cost: 1, dmg: 10, fx: { drain: 1 }, en: "Backwards Whisper", ar: "همسة معكوسة", t: { en: "Opponent loses 1 energy.", ar: "يخسر الخصم طاقة واحدة." } }, { cost: 3, dmg: 50, en: "Hidden Track", ar: "المقطع الخفي" }] },
    echo:     { no: 6, type: "origin", hp: 90, retreat: 3, flavor: { en: "The father never changed his lines. His echo did.", ar: "لم يغيّر الأب جمله أبدًا. صداه فعل." },
      moves: [{ cost: 2, dmg: 30, fx: { heal: 10 }, en: "Father's Voice", ar: "صوت الأب", t: { en: "Heal 10.", ar: "استعد ١٠." } }, { cost: 4, dmg: 80, en: "Ancient Script", ar: "النص القديم" }] },
    dreamer:  { no: 7, type: "dream", hp: 80, retreat: 1, flavor: { en: "In the dream it knew it was dreaming. That was enough to wake.", ar: "في الحلم عرف أنه يحلم. وكان ذلك كافيًا ليستيقظ." },
      moves: [{ cost: 1, dmg: 20, en: "Lucid Shift", ar: "انتقال واعٍ" }, { cost: 3, dmg: 40, fx: { heal: 30 }, en: "Wake Within", ar: "استيقاظ من الداخل", t: { en: "Heal 30.", ar: "استعد ٣٠." } }] },
    architect:{ no: 8, type: "code", hp: 100, retreat: 3, flavor: { en: "It reads the world the way you read a page.", ar: "يقرأ العالم كما تقرأ صفحة." },
      moves: [{ cost: 2, dmg: 40, en: "Rewrite", ar: "إعادة كتابة" }, { cost: 4, dmg: 100, fx: { recoil: 20 }, en: "Source Code", ar: "الشيفرة المصدرية", t: { en: "This card does 20 damage to itself.", ar: "تُلحق هذه البطاقة ٢٠ ضررًا بنفسها." } }] },
    child:    { no: 9, type: "awake", hp: 120, retreat: 0, flavor: { en: "It did not leave the crowd. It came back to wake it.", ar: "لم يغادر الحشد. عاد ليوقظه." },
      moves: [{ cost: 1, dmg: 30, en: "Notice", ar: "لاحظ" }, { cost: 3, dmg: 90, fx: { surge: 20 }, en: "Awaken All", ar: "أيقظ الجميع", t: { en: "Flip a coin. Heads: +20 damage.", ar: "اقلب عملة. وجه: +٢٠ ضرر." } }] }
  },
  /* Card Duel ladder. Enemies are "Agents" of the script. reward = XP to the card you used (daily cap applies). */
  enemies: [
    { id: "a1", type: "origin", hp: 50, name: { en: "Script Guard", ar: "حارس النص" }, moves: [{ cost: 1, dmg: 10, en: "Repeat After Me", ar: "كرر ورائي" }, { cost: 2, dmg: 20, en: "Stay In Line", ar: "التزم الصف" }], reward: 15 },
    { id: "a2", type: "loop", hp: 60, name: { en: "Loop Warden", ar: "حارس الحلقة" }, moves: [{ cost: 1, dmg: 10, en: "Again", ar: "مرة أخرى" }, { cost: 3, dmg: 30, fx: { heal: 10 }, en: "Groundhog Day", ar: "اليوم المتكرر" }], reward: 20 },
    { id: "a3", type: "signal", hp: 80, name: { en: "Noise Sentinel", ar: "حارس الضجيج" }, moves: [{ cost: 2, dmg: 20, en: "White Noise", ar: "ضجيج أبيض" }, { cost: 3, dmg: 30, fx: { drain: 1 }, en: "Jam", ar: "تشويش" }], reward: 25 },
    { id: "a4", type: "code", hp: 100, name: { en: "Code Enforcer", ar: "منفّذ الشيفرة" }, moves: [{ cost: 2, dmg: 30, en: "Patch", ar: "ترقيع" }, { cost: 4, dmg: 60, en: "Hard Reset", ar: "إعادة ضبط" }], reward: 30 },
    { id: "a5", type: "glitch", hp: 130, name: { en: "The Overseer", ar: "المراقب الأعلى" }, moves: [{ cost: 2, dmg: 30, fx: { weaken: 10 }, en: "Surveillance", ar: "مراقبة" }, { cost: 4, dmg: 80, en: "System Override", ar: "تجاوز النظام" }], reward: 40 }
  ]
};
