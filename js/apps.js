/* Apps page: Awakening Quiz, Loop Breaker (daily), NPC Meme Maker. Everything runs locally in the browser. */
(function () {
  "use strict";
  var NP = window.NPCME, $ = NP.$, t = NP.t, LS = NP.LS;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  /* ================= QUIZ ================= */
  // Each option has a score 0..3 (3 = most awake). Order of options is varied so "the last one" is not always best.
  var Q = [
    { q: { en: "Everyone gives you the same advice. You…", ar: "الجميع يعطيك النصيحة نفسها. أنت…" }, o: [
      { s: 0, en: "Repeat it to the next person", ar: "تكررها لشخص آخر" }, { s: 3, en: "Find out where it started", ar: "تبحث من أين بدأت" }, { s: 1, en: "Nod and move on", ar: "تومئ وتمضي" }, { s: 2, en: "Test it before believing it", ar: "تجربها قبل أن تصدقها" }] },
    { q: { en: "Your routine is exactly the same for 30 days. You…", ar: "روتينك متطابق لمدة ٣٠ يومًا. أنت…" }, o: [
      { s: 2, en: "Change one small thing today", ar: "تغيّر شيئًا صغيرًا اليوم" }, { s: 0, en: "Feel safe. Why change?", ar: "تشعر بالأمان. لماذا التغيير؟" }, { s: 3, en: "Ask who designed it and why", ar: "تسأل من صمّمه ولماذا" }, { s: 1, en: "Feel bored but do nothing", ar: "تشعر بالملل ولا تفعل شيئًا" }] },
    { q: { en: "A trend says everyone should buy the same thing. You…", ar: "موجة تقول إن على الجميع شراء الشيء نفسه. أنت…" }, o: [
      { s: 3, en: "Check who profits from the trend", ar: "تتحقق من المستفيد من الموجة" }, { s: 0, en: "Buy it. Everyone has it", ar: "تشتريه. الجميع لديه" }, { s: 1, en: "Wait and see what others do", ar: "تنتظر ما يفعله الآخرون" }, { s: 2, en: "Decide only if you actually need it", ar: "تقرر فقط إن كنت تحتاجه فعلًا" }] },
    { q: { en: "When someone disagrees with you, you…", ar: "حين يخالفك أحد الرأي، أنت…" }, o: [
      { s: 1, en: "Avoid the topic", ar: "تتجنب الموضوع" }, { s: 0, en: "Repeat your point louder", ar: "تكرر رأيك بصوت أعلى" }, { s: 3, en: "Ask what they see that you don't", ar: "تسأل عمّا يرونه ولا تراه" }, { s: 2, en: "Listen, then explain calmly", ar: "تستمع ثم تشرح بهدوء" }] },
    { q: { en: "You notice something odd in a crowd. You…", ar: "تلاحظ شيئًا غريبًا في حشد. أنت…" }, o: [
      { s: 0, en: "Ignore it. Not your business", ar: "تتجاهله. ليس شأنك" }, { s: 2, en: "Look closer", ar: "تقترب لتنظر" }, { s: 1, en: "Mention it, then forget", ar: "تذكره ثم تنسى" }, { s: 3, en: "Write it down and look for a pattern", ar: "تدونه وتبحث عن نمط" }] },
    { q: { en: "Your phone shows what 'everyone' is watching. You…", ar: "هاتفك يعرض ما يشاهده «الجميع». أنت…" }, o: [
      { s: 3, en: "Deliberately watch something nobody mentions", ar: "تشاهد عمدًا شيئًا لا يذكره أحد" }, { s: 0, en: "Watch it too", ar: "تشاهده أيضًا" }, { s: 2, en: "Pick what interests you", ar: "تختار ما يهمك" }, { s: 1, en: "Scroll without choosing", ar: "تتصفح دون اختيار" }] },
    { q: { en: "What do you do with a good idea?", ar: "ماذا تفعل بفكرة جيدة؟" }, o: [
      { s: 1, en: "Keep it in your head", ar: "تبقيها في رأسك" }, { s: 3, en: "Build a small version this week", ar: "تبني نسخة صغيرة هذا الأسبوع" }, { s: 0, en: "Wait for permission", ar: "تنتظر الإذن" }, { s: 2, en: "Share it with friends", ar: "تشاركها مع الأصدقاء" }] },
    { q: { en: "If the script ended tomorrow, you would…", ar: "لو انتهى النص غدًا، فإنك…" }, o: [
      { s: 0, en: "Panic", ar: "تصاب بالذعر" }, { s: 2, en: "Write your own lines", ar: "تكتب جملك بنفسك" }, { s: 3, en: "Already be writing them", ar: "تكون تكتبها بالفعل" }, { s: 1, en: "Look for a new script", ar: "تبحث عن نص جديد" }] }
  ];
  var qi = 0, qScore = 0;
  function quizStart() { qi = 0; qScore = 0; quizShow(); }
  function quizShow() {
    var box = $("#quizBox"); box.textContent = "";
    if (qi >= Q.length) {
      var lvl = Math.round(qScore / (Q.length * 3) * 7);
      box.appendChild(el("div", "tag", t("ap.result")));
      box.appendChild(el("div", "score", t("lvl" + lvl)));
      box.appendChild(el("p", "verdict", qScore + " / " + (Q.length * 3)));
      var row = el("div", "row");
      var again = NP.ib("button", "btn", t("ap.again"), "loop"); again.addEventListener("click", quizStart); row.appendChild(again);
      var sh = NP.ib("a", "btn pri", t("ap.share"), "share"); sh.target = "_blank"; sh.rel = "noopener noreferrer";
      sh.href = NP.shareX("My $NPCme awareness: " + (NP.t("lvl" + lvl)) + " (" + qScore + "/" + (Q.length * 3) + "). Take the quiz."); row.appendChild(sh);
      box.appendChild(row);
      var gx = NP.cards.onEvent("quiz"); if (gx) box.appendChild(el("p", "tag", "+" + gx + " XP · " + NP.pick(NP.cards.cat(NP.cards.state().eq).name)));
      return;
    }
    var q = Q[qi];
    box.appendChild(el("div", "tag", t("ap.qOf") + " " + (qi + 1) + " / " + Q.length));
    box.appendChild(el("h3", "qtext", NP.pick(q.q)));
    var list = el("div", "opts");
    q.o.forEach(function (o) {
      var b = el("button", "opt", NP.pick(o)); b.type = "button";
      b.addEventListener("click", function () { qScore += o.s; qi++; quizShow(); });
      list.appendChild(b);
    });
    box.appendChild(list);
  }

  /* ================= LOOP BREAKER ================= */
  var TASKS = [
    { en: "Take a different route to wherever you go today.", ar: "اسلك طريقًا مختلفًا إلى وجهتك اليوم." },
    { en: "Eat something you have never tried.", ar: "تناول شيئًا لم تجربه من قبل." },
    { en: "Start a conversation with someone you usually ignore.", ar: "ابدأ حديثًا مع شخص تتجاهله عادة." },
    { en: "Spend 15 minutes without your phone.", ar: "اقضِ ١٥ دقيقة دون هاتفك." },
    { en: "Write down 3 things you did today only because 'everyone does'.", ar: "دوّن ٣ أشياء فعلتها اليوم فقط لأن «الجميع يفعلها»." },
    { en: "Learn one new word in another language.", ar: "تعلّم كلمة جديدة بلغة أخرى." },
    { en: "Sit somewhere new and watch people for 5 minutes.", ar: "اجلس في مكان جديد وراقب الناس ٥ دقائق." },
    { en: "Do the first task of your day in the opposite order.", ar: "نفّذ أول مهمة في يومك بترتيب معكوس." },
    { en: "Ask someone older what they would change about their life.", ar: "اسأل شخصًا أكبر منك: ماذا كان سيغيّر في حياته؟" },
    { en: "Make something small with your hands.", ar: "اصنع شيئًا صغيرًا بيديك." },
    { en: "Say no to one thing you would normally say yes to.", ar: "قل لا لشيء كنت ستقول له نعم عادةً." },
    { en: "Post one original idea instead of reposting.", ar: "انشر فكرة أصلية بدل إعادة النشر." },
    { en: "Listen to music from a genre you never play.", ar: "استمع إلى موسيقى من نوع لا تشغله أبدًا." },
    { en: "Tell one friend about NPCme and ask what they think.", ar: "أخبر صديقًا واحدًا عن NPCme واسأله عن رأيه." }
  ];
  function dayNum(iso) { var p = iso.split("-"); return Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000); }
  function streak(days) {
    var set = {}; days.forEach(function (d) { set[d] = 1; });
    var n = dayNum(NP.today()), c = 0, shield = NP.cards && NP.cards.shieldActive(), lastSkip = Infinity;
    if (!set[iso(n)]) n--;           // streak still alive if yesterday was done
    for (;;) {
      if (set[iso(n)]) { c++; n--; continue; }
      // Loop Breaker card tier 2: one missed day per 7 days is forgiven
      if (shield && set[iso(n - 1)] && lastSkip - n >= 7) { lastSkip = n; n--; continue; }
      break;
    }
    return c;
  }
  function iso(n) { return new Date(n * 86400000).toISOString().slice(0, 10); }
  function renderLoop() {
    var box = $("#loopBox"); box.textContent = "";
    var days = LS.get("npcme_loop", []); if (!Array.isArray(days)) days = [];
    var today = NP.today(), task = TASKS[NP.fnv("loop" + today) % TASKS.length], done = days.indexOf(today) !== -1;
    box.appendChild(el("div", "tag", t("ap.today")));
    box.appendChild(el("h3", "qtext", NP.pick(task)));
    var dots = el("div", "dots"), base = dayNum(today);
    for (var i = 6; i >= 0; i--) dots.appendChild(el("i", days.indexOf(iso(base - i)) !== -1 ? "on" : ""));
    box.appendChild(dots);
    var sp = el("p", "verdict", t("ap.streak") + ": " + streak(days)); if (NP.cards.tier("loop") >= 4) { var fl = el("span", "flame"); fl.innerHTML = NP.icon("flame"); sp.appendChild(fl); } box.appendChild(sp);
    var b = NP.ib("button", "btn pri", done ? t("ap.doneToday") : t("ap.done"), "check"); b.disabled = done;
    b.addEventListener("click", function () { days.push(today); LS.set("npcme_loop", days); renderLoop(); NP.toast(t("ap.streak") + ": " + streak(days), "check"); NP.cards.onEvent("loop"); });
    box.appendChild(b);
  }

  /* ================= MEME MAKER ================= */
  var mc = $("#memeCv"), mx = mc.getContext("2d"), tpl = 2, imgs = {};
  function load(awake, cb, father) {
    var k = father ? "f" : awake ? "a" : "s"; if (imgs[k]) return cb(imgs[k]);
    var im = new Image(); im.onload = function () { imgs[k] = im; cb(im); };
    im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(window.npcmeMascot(awake, "mm" + k, false, { father: !!father }).replace("<svg ", '<svg width="600" height="600" '));
  }
  function fitText(txt, y, size) {
    txt = txt.toUpperCase(); var f = size;
    do { mx.font = "bold " + f + "px Impact, Arial Narrow, sans-serif"; f -= 4; } while (mx.measureText(txt).width > 740 && f > 24);
    mx.lineWidth = Math.max(6, f / 6); mx.strokeStyle = "#000"; mx.fillStyle = "#fff"; mx.textAlign = "center"; mx.lineJoin = "round";
    mx.strokeText(txt, 400, y); mx.fillText(txt, 400, y);
  }
  function drawMeme() {
    mx.fillStyle = "#101214"; mx.fillRect(0, 0, 800, 800);
    var g = mx.createLinearGradient(0, 0, 800, 800); g.addColorStop(0, "#16202b"); g.addColorStop(1, "#0a0a0b"); mx.fillStyle = g; mx.fillRect(0, 0, 800, 800);
    var done = function () { mx.textBaseline = "alphabetic"; fitText($("#memeTop").value || "", 120, 100); fitText($("#memeBot").value || "", 760, 100); };
    if (tpl === 3) { load(false, function (a) { load(true, function (b) { mx.drawImage(a, 20, 230, 380, 380); mx.drawImage(b, 410, 270, 340, 340); done(); }); }, true); }
    else load(tpl === 2, function (im) { mx.drawImage(im, 120, 150, 560, 560); done(); });
  }
  function setTpl(n) { tpl = n; [1, 2, 3].forEach(function (i) { $("#tpl" + i).classList.toggle("on", i === n); }); drawMeme(); }
  [1, 2, 3].forEach(function (i) { $("#tpl" + i).addEventListener("click", function () { setTpl(i); }); });
  $("#memeTop").addEventListener("input", drawMeme); $("#memeBot").addEventListener("input", drawMeme);
  $("#memeDl").addEventListener("click", function () { NP.download(mc, "npcme-meme.png"); });
  $("#memeShare").addEventListener("click", function () { NP.share({ text: "NPC meme", url: NP.abs("apps.html"), canvas: mc, name: "npcme-meme.png" }); });
  $("#memeTop").value = "everyone: follows the script"; $("#memeBot").value = "me: notices the script";

  /* ================= hub + tabs ================= */
  var tabs = ["quiz", "loop", "meme"];
  function show(id) { tabs.forEach(function (x) { $("#app-" + x).hidden = x !== id; $("#tab-" + x).classList.toggle("on", x === id); }); if (id === "meme") drawMeme(); try { history.replaceState(null, "", "#" + id); } catch (e) {} }
  tabs.forEach(function (x) { $("#tab-" + x).addEventListener("click", function () { show(x); }); });

  NP.onLang(function () { quizShow(); renderLoop(); });
  quizStart();
  var h = (location.hash || "").slice(1); show(tabs.indexOf(h) !== -1 ? h : "quiz");
  NP.init();
})();
