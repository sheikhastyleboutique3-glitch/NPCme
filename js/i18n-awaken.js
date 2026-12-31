/* Strings for navigation groups, search, the home path and the Awaken hub. */
(function () {
  var add = {
    en: {
      "nav.awaken": "Awaken", "nav.play": "Play", "nav.community": "Community", "nav.project": "Project", "nav.hub": "Awakening Hub", "nav.tools": "NPC Tools", "nav.wall": "Support Wall", "nav.more": "Menu", "cl.full": "Fullscreen", "cl.guardbreak": "GUARD BREAK",
      "sr.open": "Search", "sr.ph": "Search pages, games and tools…", "sr.none": "Nothing found.", "sr.hint": "Enter to open · Esc to close",
      "home.path": "Choose your path", "home.path1": "Wake up", "home.path1d": "Today's glitch, the story and your NPC Passport.", "home.path2": "Play", "home.path2d": "Collect holo cards and fight in Power Clash.", "home.path3": "Join", "home.path3d": "Share ideas, build, and support the community.",
      "aw.eyebrow": "New every day", "aw.title": "Wake Up", "aw.sub": "A daily ritual for people who suspect the script. Break today's glitch, walk the story, learn the tricks that move crowds, and carry your NPC Passport.",
      "aw.t.daily": "Daily Glitch", "aw.t.story": "The Journey", "aw.t.script": "Spot the Script", "aw.t.pass": "NPC Passport",
      "aw.quests": "Today's quests", "aw.q.daily": "Break the Daily Glitch", "aw.q.story": "Finish the Journey", "aw.q.script": "Play Spot the Script", "aw.q.loop": "Complete the Loop Breaker", "aw.q.pack": "Open your card pack", "aw.q.clash": "Win a Power Clash", "aw.q.all": "All quests done. The script lost today.",
      "dg.title": "Daily Glitch", "dg.how": "Everyone gets the same hidden code today. Pick 4 signals (repeats allowed). Green: right signal, right place. Yellow: right signal, wrong place. Dark: not there. You have 6 tries.", "dg.submit": "Transmit", "dg.clear": "Delete", "dg.win": "Glitch broken. You saw through it.", "dg.lose": "The script held today. Come back tomorrow.", "dg.share": "Copy result", "dg.shareX": "Post on X", "dg.copied": "Result copied. Paste it anywhere.", "dg.streak": "Streak", "dg.solved": "Solved", "dg.next": "Next glitch in", "dg.no": "Glitch",
      "st.title": "The Journey", "st.how": "Six moments. No wrong answers. Your choices reveal what kind of awake you are.", "st.start": "Begin", "st.again": "Walk it again", "st.step": "Moment", "st.you": "You are", "st.share": "Share my type",
      "ss.title": "Spot the Script", "ss.how": "Waking up means noticing how you are being moved. Read each message and name the trick. It protects your mind and your wallet.", "ss.start": "Start 6 rounds", "ss.next": "Next", "ss.right": "You caught it.", "ss.wrong": "It got past you.", "ss.score": "Score", "ss.best": "Best", "ss.done": "Training complete",
      "ss.fomo": "Urgency / FOMO", "ss.promise": "Impossible promise", "ss.authority": "Fake authority", "ss.herd": "Herd pressure", "ss.enemy": "Us vs. them", "ss.honest": "No trick",
      "pp.title": "NPC Passport", "pp.how": "Your progress across the whole site, on one card. It stays on this device until you share it.", "pp.name": "Your name or handle", "pp.dl": "Download passport", "pp.share": "Share on X", "pp.rank0": "Sleeper", "pp.rank1": "Noticer", "pp.rank2": "Glitcher", "pp.rank3": "Lucid", "pp.rank4": "Awakened"
    },
    ar: {
      "nav.awaken": "الصحوة", "nav.play": "العب", "nav.community": "المجتمع", "nav.project": "المشروع", "nav.hub": "مركز الصحوة", "nav.tools": "أدوات NPC", "nav.wall": "جدار الدعم", "nav.more": "القائمة", "cl.full": "ملء الشاشة", "cl.guardbreak": "انكسر الدفاع",
      "sr.open": "بحث", "sr.ph": "ابحث في الصفحات والألعاب والأدوات…", "sr.none": "لا توجد نتائج.", "sr.hint": "Enter للفتح · Esc للإغلاق",
      "home.path": "اختر طريقك", "home.path1": "استيقظ", "home.path1d": "خلل اليوم والحكاية وجواز NPC الخاص بك.", "home.path2": "العب", "home.path2d": "اجمع البطاقات الهولوغرافية وقاتل في صراع القوة.", "home.path3": "انضم", "home.path3d": "شارك الأفكار وابنِ وادعم المجتمع.",
      "aw.eyebrow": "جديد كل يوم", "aw.title": "استيقظ", "aw.sub": "طقس يومي لمن يشكّون في النص المكتوب. اكسر خلل اليوم، امشِ في الحكاية، تعلّم الحيل التي تحرّك الحشود، واحمل جواز NPC الخاص بك.",
      "aw.t.daily": "خلل اليوم", "aw.t.story": "الرحلة", "aw.t.script": "اكشف النص", "aw.t.pass": "جواز NPC",
      "aw.quests": "مهام اليوم", "aw.q.daily": "اكسر خلل اليوم", "aw.q.story": "أكمل الرحلة", "aw.q.script": "العب اكشف النص", "aw.q.loop": "أنجز كاسر الحلقة", "aw.q.pack": "افتح حزمة البطاقات", "aw.q.clash": "افز في صراع القوة", "aw.q.all": "أنجزت كل المهام. خسر النص اليوم.",
      "dg.title": "خلل اليوم", "dg.how": "الجميع يحصل على الرمز المخفي نفسه اليوم. اختر ٤ إشارات (التكرار مسموح). الأخضر: إشارة صحيحة في مكانها. الأصفر: صحيحة في مكان آخر. الداكن: غير موجودة. لديك ٦ محاولات.", "dg.submit": "أرسل", "dg.clear": "امسح", "dg.win": "انكسر الخلل. لقد رأيت ما وراءه.", "dg.lose": "صمد النص اليوم. عد غدًا.", "dg.share": "انسخ النتيجة", "dg.shareX": "انشر على إكس", "dg.copied": "نُسخت النتيجة. الصقها حيث تشاء.", "dg.streak": "السلسلة", "dg.solved": "المحلولة", "dg.next": "الخلل التالي بعد", "dg.no": "الخلل",
      "st.title": "الرحلة", "st.how": "ست لحظات. لا إجابات خاطئة. اختياراتك تكشف نوع صحوتك.", "st.start": "ابدأ", "st.again": "امشِها مرة أخرى", "st.step": "اللحظة", "st.you": "أنت", "st.share": "شارك نوعي",
      "ss.title": "اكشف النص", "ss.how": "الصحوة هي أن تلاحظ كيف يجري تحريكك. اقرأ كل رسالة وسمِّ الحيلة. هذا يحمي عقلك ومحفظتك.", "ss.start": "ابدأ ٦ جولات", "ss.next": "التالي", "ss.right": "كشفتها.", "ss.wrong": "مرّت عليك.", "ss.score": "النتيجة", "ss.best": "الأفضل", "ss.done": "اكتمل التدريب",
      "ss.fomo": "استعجال / خوف الفوات", "ss.promise": "وعد مستحيل", "ss.authority": "سلطة مزيفة", "ss.herd": "ضغط القطيع", "ss.enemy": "نحن ضدهم", "ss.honest": "لا توجد حيلة",
      "pp.title": "جواز NPC", "pp.how": "تقدمك في الموقع كله على بطاقة واحدة. يبقى على هذا الجهاز حتى تشاركه.", "pp.name": "اسمك أو معرّفك", "pp.dl": "نزّل الجواز", "pp.share": "مشاركة على إكس", "pp.rank0": "نائم", "pp.rank1": "ملاحِظ", "pp.rank2": "كاسر الخلل", "pp.rank3": "واعٍ", "pp.rank4": "مستيقظ"
    }
  };
  Object.keys(add).forEach(function (l) { Object.keys(add[l]).forEach(function (k) { window.NPCME_I18N[l][k] = add[l][k]; }); });
})();
