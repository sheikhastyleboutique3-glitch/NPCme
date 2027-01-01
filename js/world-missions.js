/* The 30-mission story of Wake City. Played strictly in order. Names and text are English and Arabic.
   type: what to do. need: how many. agents: how many hunt you. time: limit in seconds (0 = none). hour: time of day (0..1). */
const m = (type, need, agents, time, en, ar, extra) => Object.assign({ type, need, agents, time, name: { en, ar } }, extra || {});
export const CHAPTERS = [
  { name: { en: "1. The Blink", ar: "١. الرمشة" }, story: { en: "One morning the child noticed that everyone said the same words.", ar: "ذات صباح لاحظ الطفل أن الجميع يقول الكلمات نفسها." }, hour: .42 },
  { name: { en: "2. The City", ar: "٢. المدينة" }, story: { en: "The loop runs through every street. Somebody built it.", ar: "الحلقة تمر في كل شارع. هناك من بناها." }, hour: .6 },
  { name: { en: "3. The Road", ar: "٣. الطريق" }, story: { en: "To wake more people you have to move faster than the script.", ar: "لتوقظ المزيد عليك أن تتحرك أسرع من النص." }, hour: .72 },
  { name: { en: "4. The Resistance", ar: "٤. المقاومة" }, story: { en: "The Agents have learned your face. The crowd is learning it too.", ar: "عرف العملاء وجهك، والحشد يعرفه أيضًا." }, hour: .03 },
  { name: { en: "5. The Collapse", ar: "٥. الانهيار" }, story: { en: "The Matrix is cracking. What is underneath it?", ar: "الماتريكس يتصدع. ماذا يوجد تحته؟" }, hour: .77 }
];
export const MISSIONS = [
  m("wake", 5, 0, 0, "First Blink", "أول رمشة"), m("shards", 5, 0, 0, "Pieces of the Truth", "قطع من الحقيقة"), m("deliver", 3, 0, 90, "Pass It On", "انقلها لغيرك"), m("animals", 4, 0, 0, "They Never Had a Script", "لم يكن لها نص قط"), m("parade", 4, 0, 0, "Walk With Me", "امشِ معي"), m("survive", 30, 2, 0, "Noticed", "لقد لاحظوك"),
  m("shards", 8, 2, 0, "The Loop", "الحلقة"), m("wake", 10, 3, 0, "Agents", "العملاء"), m("hack", 3, 2, 0, "Break the Broadcast", "اقطع البث"), m("towers", 2, 3, 0, "Two Towers", "برجان"), m("deliver", 5, 3, 120, "Night Courier", "ساعي الليل"), m("boss", 1, 1, 0, "The Foreman of Lines", "رئيس الجمل المحفوظة", { hp: 30 }),
  m("race", 5, 0, 90, "First Drive", "أول قيادة"), m("animals", 7, 2, 0, "Rescue the Strays", "أنقذ الضالة"), m("race", 8, 0, 110, "Outrun the Script", "اسبق النص"), m("parade", 6, 3, 0, "The Long March", "المسيرة الطويلة"), m("shards", 10, 4, 180, "Against the Clock", "ضد الساعة"), m("boss", 1, 2, 0, "The Toll Keeper", "حارس العبور", { hp: 45 }),
  m("survive", 60, 5, 0, "Blackout Night", "ليلة انقطاع"), m("towers", 3, 4, 0, "Blackout", "إسكات الأبراج"), m("hack", 5, 5, 0, "Five Signals", "خمس إشارات"), m("wake", 15, 5, 0, "The Crowd Stirs", "الحشد يتحرك"), m("race", 10, 0, 120, "Midnight Run", "جولة منتصف الليل"), m("boss", 1, 3, 0, "The Agent Prime", "كبير العملاء", { hp: 60 }),
  m("towers", 4, 5, 0, "Cracks in the Sky", "شقوق في السماء"), m("shards", 12, 5, 0, "Memory Fragments", "شظايا الذاكرة"), m("parade", 8, 4, 0, "Everyone Awake", "الجميع مستيقظ"), m("survive", 75, 6, 0, "The Last Night", "الليلة الأخيرة"), m("hack", 6, 6, 0, "Open Every Door", "افتح كل الأبواب"), m("core", 1, 2, 0, "The Matrix Core", "قلب الماتريكس", { hp: 90 })
];
export const BRIEF = {
  wake: ["Wake {n} sleeping NPCs. Walk up to them and use Wake.", "أيقظ {n} من النائمين. اقترب منهم واضغط أيقظ."],
  shards: ["Collect {n} glitch shards. Follow the pink beams.", "اجمع {n} من شظايا الخلل. اتبع الأعمدة الوردية."],
  towers: ["Bring down {n} red Script towers with your pulse.", "أسقط {n} من أبراج النص الحمراء بنبضتك."],
  boss: ["Defeat the giant. Dodge its rings and keep pulsing.", "اهزم العملاق. تفادَ حلقاته وواصل إطلاق النبضات."],
  survive: ["Stay awake for {n} seconds while the Agents hunt you.", "ابقَ مستيقظًا {n} ثانية والعملاء يطاردونك."],
  race: ["Drive through {n} yellow checkpoints before time runs out. You start in a car.", "اعبر بالسيارة {n} نقاط صفراء قبل انتهاء الوقت. تبدأ داخل السيارة."],
  animals: ["Find {n} lost animals at the orange beams.", "اعثر على {n} حيوانات ضالة عند الأعمدة البرتقالية."],
  parade: ["Wake people and lead {n} of them to the green circle.", "أيقظ الناس وقُد {n} منهم إلى الدائرة الخضراء."],
  deliver: ["Carry the message to {n} places, one after another, before time runs out.", "احمل الرسالة إلى {n} أماكن بالتتابع قبل انتهاء الوقت."],
  hack: ["Stand inside {n} signal circles until each one turns.", "قف داخل {n} من دوائر الإشارة حتى تتحول كل منها."],
  core: ["Destroy the 4 core towers. Then the Matrix itself will stand up.", "دمّر أبراج القلب الأربعة، ثم سيقف الماتريكس نفسه."]
};
