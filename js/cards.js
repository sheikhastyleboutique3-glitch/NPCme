/* cards.html: collection, daily draw, card detail (3D tilt + holo), card-locked games and add-ons. */
(function () {
  "use strict";
  var NP = window.NPCME, $ = NP.$, $$ = NP.$$, t = NP.t, K = NP.cards, CAT = window.NPCME_CARDS;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function tierName(n) { return (CAT.tierNames[NP.lang] || CAT.tierNames.en)[Math.max(0, n - 1)]; }
  function rar(c) { return NP.pick(CAT.rarity[c.rarity]); }

  /* ---------------- collection ---------------- */
  function cardTile(c) {
    var owned = K.owns(c.id), tier = K.tier(c.id), s = K.state();
    var b = el("button", "tcard r-" + c.rarity + (owned ? "" : " locked") + (s.eq === c.id ? " eq" : "") + " t" + tier);
    b.type = "button"; b.setAttribute("aria-label", NP.pick(c.name));
    var art = el("div", "tart"); art.innerHTML = window.npcmeCardSVG(c, owned ? tier : 1, { static: !owned, uid: "g" });
    b.appendChild(art);
    if (!owned) { var lo = el("div", "lockov"); lo.innerHTML = NP.icon(c.unlock ? "star" : "lock"); b.appendChild(lo); }
    var meta = el("div", "tmeta");
    meta.appendChild(el("b", "", NP.pick(c.name)));
    meta.appendChild(el("span", "", owned ? tierName(tier) + " · " + rar(c) : rar(c)));
    if (owned) {
      var nx = CAT.tierXp[tier] , xp = s.own[c.id], pct = tier >= 4 ? 100 : Math.round((xp - CAT.tierXp[tier - 1]) / (nx - CAT.tierXp[tier - 1]) * 100);
      var bar = el("div", "xpbar"); var i = el("i"); i.style.width = pct + "%"; bar.appendChild(i); meta.appendChild(bar);
    }
    b.appendChild(meta);
    b.addEventListener("click", function () { openDetail(c.id); });
    return b;
  }
  function renderCollection() {
    var g = $("#collection"); g.textContent = "";
    CAT.cards.forEach(function (c) { g.appendChild(cardTile(c)); });
    var owned = CAT.cards.filter(function (c) { return K.owns(c.id); }).length;
    $("#ownCount").textContent = owned + " / " + CAT.cards.length;
    var eq = K.cat(K.state().eq);
    $("#eqName").textContent = NP.pick(eq.name) + " · " + tierName(K.tier(eq.id)) + " · " + K.state().own[eq.id] + " XP";
  }

  /* ---------------- daily draw ---------------- */
  function weightedPick(seed) {
    var pool = CAT.cards.filter(function (c) { return !c.unlock && !c.starter; }), tot = 0;
    pool.forEach(function (c) { tot += CAT.rarity[c.rarity].w; });
    var r = seed % tot;
    for (var i = 0; i < pool.length; i++) { r -= CAT.rarity[pool[i].rarity].w; if (r < 0) return pool[i]; }
    return pool[0];
  }
  function renderDraw() {
    var box = $("#drawBox"), s = K.state(), today = NP.today(); box.textContent = "";
    var drawn = s.draw === today;
    var pack = el("button", "pack" + (drawn ? " opened" : "")); pack.type = "button"; pack.id = "packBtn";
    pack.innerHTML = '<span class="packface">' + NP.icon("gift", "packic") + '<b>NPC</b><small>DAILY PACK</small></span>';
    pack.disabled = drawn;
    box.appendChild(pack);
    var info = el("div", "drawinfo");
    info.appendChild(el("p", "verdict", drawn ? t("cd.drawn") : t("cd.drawHint")));
    if (K.tier("dormant") >= 3 && !drawn) {
      var prev = weightedPick(NP.fnv("draw" + today + "b"));
      info.appendChild(el("p", "tag", t("cd.preview") + ": " + NP.pick(prev.name) + " (" + rar(prev) + ")"));
    }
    box.appendChild(info);
    pack.addEventListener("click", function () {
      if (K.state().draw === today) return;
      var seed = (Math.random() * 4294967296) >>> 0;
      var c = weightedPick(seed);
      s.draw = today;
      var isNew = K.grant(c.id);
      if (!isNew) K.addXp(c.id, 30, "duplicate", true);
      K.save();
      pack.classList.add("opening");
      setTimeout(function () { renderAll(); openDetail(c.id, isNew ? t("cd.newCard") : t("cd.dupe")); }, NP.reduce ? 0 : 900);
    });
  }

  /* ---------------- detail modal ---------------- */
  var modal = $("#cardModal");
  function openDetail(id, banner) {
    var c = K.cat(id), owned = K.owns(id), tier = K.tier(id), s = K.state();
    var body = $("#cmBody"); body.textContent = "";
    if (banner) body.appendChild(NP.ib("div", "banner", banner, "sparkle"));
    var wrap = el("div", "cmgrid");
    var stage = el("div", "stage");
    var card3d = el("div", "card3d r-" + c.rarity + " t" + Math.max(1, tier) + (owned ? "" : " locked"));
    card3d.innerHTML = window.npcmeCardSVG(c, owned ? tier : 1, { static: !owned, uid: "m" }) + '<span class="holo"></span><span class="shine"></span>';
    stage.appendChild(card3d); wrap.appendChild(stage);
    tilt(stage, card3d);
    var info = el("div", "cminfo");
    info.appendChild(el("div", "tag", rar(c) + (owned ? " · " + tierName(tier) : "")));
    info.appendChild(el("h2", "", NP.pick(c.name)));
    info.appendChild(el("p", "verdict", NP.pick(c.tagline)));
    info.appendChild(el("p", "", NP.pick(c.power)));
    if (!owned) info.appendChild(el("p", "lockmsg", c.unlock ? NP.pick(c.unlockText) : t("cd.lockedDraw")));
    var ul = el("ul", "perks");
    c.perks.forEach(function (p) {
      var li = el("li", tier >= p.t ? "on" : ""); li.appendChild(el("span", "pt", "T" + p.t)); li.appendChild(el("span", "", NP.pick(p))); ul.appendChild(li);
    });
    info.appendChild(ul);
    if (owned) {
      var xp = s.own[id];
      info.appendChild(el("p", "tag", xp + " XP" + (tier < 4 ? " · " + t("cd.next") + ": " + CAT.tierXp[tier] + " XP" : " · MAX")));
      var row = el("div", "row");
      if (s.eq !== id) { var eb = NP.ib("button", "btn pri", t("cd.equip"), "check"); eb.addEventListener("click", function () { K.equip(id); renderAll(); openDetail(id); }); row.appendChild(eb); }
      else row.appendChild(NP.ib("span", "pill done", t("cd.equipped"), "check"));
      if (c.game || c.addon || c.lab) { var pb = NP.ib("button", "btn", t("cd.use"), "bolt"); pb.addEventListener("click", function () { closeModal(); var tgt = c.lab ? "secrets.html#lab" : "#play-" + (c.game || c.addon); if (c.lab && !c.game) location.href = tgt; else { showPlay(c.game || c.addon); } }); row.appendChild(pb); }
      var db = NP.ib("button", "btn", t("cd.dl"), "download"); db.addEventListener("click", function () { exportPng(c, tier); }); row.appendChild(db);
      var sh = NP.ib("a", "btn", t("ap.share"), "x"); sh.target = "_blank"; sh.rel = "noopener noreferrer";
      sh.href = NP.shareX("My NPCme card: " + c.name.en + " · " + rar(c) + " · Tier " + tier + ". Wake up and collect yours."); row.appendChild(sh);
      info.appendChild(row);
    }
    wrap.appendChild(info); body.appendChild(wrap);
    if (typeof modal.showModal === "function") modal.showModal(); else modal.setAttribute("open", "");
  }
  function closeModal() { if (modal.open && modal.close) modal.close(); else modal.removeAttribute("open"); }
  $("#cmClose").addEventListener("click", closeModal);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });

  function tilt(stage, card) {
    if (NP.reduce) return;
    function mv(x, y) {
      var r = stage.getBoundingClientRect(), px = (x - r.left) / r.width - 0.5, py = (y - r.top) / r.height - 0.5;
      card.style.transform = "rotateY(" + (px * 26) + "deg) rotateX(" + (-py * 26) + "deg)";
      card.style.setProperty("--mx", ((px + 0.5) * 100) + "%"); card.style.setProperty("--my", ((py + 0.5) * 100) + "%");
    }
    stage.addEventListener("pointermove", function (e) { mv(e.clientX, e.clientY); });
    stage.addEventListener("pointerleave", function () { card.style.transform = ""; });
  }
  function exportPng(c, tier) {
    var img = new Image(), svg = window.npcmeCardSVG(c, tier, { static: true, uid: "x" }).replace("<svg ", '<svg width="640" height="880" ');
    img.onload = function () { var cv = document.createElement("canvas"); cv.width = 640; cv.height = 880; cv.getContext("2d").drawImage(img, 0, 0, 640, 880); NP.download(cv, "npcme-card-" + c.id + "-t" + tier + ".png"); };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  /* ---------------- play area (games + add-ons) ---------------- */
  var PLAY = [
    { id: "glitch", card: "glitch", kind: "game" }, { id: "loop", card: "loop", kind: "game" }, { id: "signal", card: "signal", kind: "game" },
    { id: "reverse", card: "backmask", kind: "game" }, { id: "lore", card: "echo", kind: "addon" }, { id: "journal", card: "dreamer", kind: "addon" },
    { id: "architect", card: "architect", kind: "addon" }
  ];
  var GICON = { glitch: "glitch", loop: "memory", signal: "wave", reverse: "backmask", lore: "book", journal: "journal", architect: "terminal" };
  function access(p) { return K.tier(p.card) >= 1 || K.tier("child") >= 1; }
  function renderPlayHub() {
    var g = $("#playHub"); g.textContent = "";
    PLAY.forEach(function (p) {
      var c = K.cat(p.card), ok = access(p);
      var b = el("button", "card playtile" + (ok ? "" : " locked")); b.type = "button";
      var ico = el("span", "ico"); ico.innerHTML = NP.icon(GICON[p.id]); b.appendChild(ico);
      if (!ok) { var lk = el("span", "tilelock"); lk.innerHTML = NP.icon("lock"); b.appendChild(lk); }
      b.appendChild(el("h3", "", t("pl." + p.id)));
      b.appendChild(el("p", "", ok ? t("pl." + p.id + "d") : t("cd.needs") + ": " + NP.pick(c.name)));
      if (p.kind === "game" && ok) b.appendChild(NP.ib("span", "tag", t("cd.xpLeft") + ": " + K.dailyLeft(p.id), "bolt"));
      b.addEventListener("click", function () { if (!ok) { openDetail(p.card); return; } showPlay(p.id); });
      g.appendChild(b);
    });
  }
  var stopGame = null;
  function showPlay(id) {
    if (stopGame) { stopGame(); stopGame = null; }
    var p = PLAY.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    var box = $("#playArea"); box.textContent = ""; box.hidden = false;
    if (!access(p)) { openDetail(p.card); return; }
    var head = el("div", "phead"); var hh = NP.ib("h3", "th", t("pl." + id), GICON[id]); head.appendChild(hh);
    var x = NP.ib("button", "btn icbtn", "", "close"); x.setAttribute("aria-label", "Close"); x.addEventListener("click", function () { if (stopGame) stopGame(); stopGame = null; box.hidden = true; renderPlayHub(); }); head.appendChild(x);
    box.appendChild(head);
    var inner = el("div", "playinner"); box.appendChild(inner);
    var fn = { glitch: gGlitch, loop: gLoop, signal: gSignal, reverse: gReverse, lore: aLore, journal: aJournal, architect: aArchitect }[id];
    stopGame = fn(inner, p) || null;
    box.scrollIntoView({ behavior: NP.reduce ? "auto" : "smooth", block: "start" });
  }
  function reward(gameId, cardId, n, out) {
    var g = K.gameXp(gameId, cardId, n);
    out.innerHTML = NP.icon(g > 0 ? "bolt" : "info"); out.appendChild(document.createTextNode(g > 0 ? "+" + g + " XP → " + NP.pick(K.cat(cardId).name) : t("cd.capped")));
    renderCollection();
  }
  function best(id, score) { var s = K.state(); if (!s.best[id] || score > s.best[id]) { s.best[id] = score; K.save(); return true; } return false; }

  /* Game: Glitch Reflex — spot the odd tile. 30 seconds. */
  function gGlitch(root) {
    var info = el("p", "verdict", t("pl.glitchHow")); root.appendChild(info);
    var hud = el("div", "hud"); root.appendChild(hud);
    var grid = el("div", "ggrid"); root.appendChild(grid);
    var out = el("p", "tag"); root.appendChild(out);
    var start = NP.ib("button", "btn pri", t("ap.start"), "play"); root.appendChild(start);
    var timer = null, left = 30, score = 0, size = 4;
    function round() {
      grid.textContent = ""; size = Math.min(8, 4 + Math.floor(score / 4)); grid.style.gridTemplateColumns = "repeat(" + size + ",1fr)";
      var odd = Math.floor(Math.random() * size * size), hue = Math.floor(Math.random() * 360), diff = Math.max(6, 28 - score * 1.4);
      for (var i = 0; i < size * size; i++) {
        var b = el("button", "gcell"); b.type = "button";
        b.style.background = "hsl(" + hue + " 55% " + (i === odd ? 50 + diff : 50) + "%)";
        (function (isOdd) { b.addEventListener("click", function () { if (!timer) return; if (isOdd) { score++; round(); } else { left = Math.max(0, left - 2); } draw(); }); })(i === odd);
        grid.appendChild(b);
      }
    }
    function draw() { hud.textContent = t("pl.time") + ": " + left + "s · " + t("pl.score") + ": " + score + " · " + t("pl.best") + ": " + (K.state().best.glitch || 0); }
    function end() { clearInterval(timer); timer = null; grid.textContent = ""; var nb = best("glitch", score); out.textContent = ""; reward("glitch", "glitch", score * 3, out); if (nb && score > 0) NP.toast(t("pl.newBest") + ": " + score); start.hidden = false; draw(); }
    start.addEventListener("click", function () { score = 0; left = 30; start.hidden = true; out.textContent = ""; round(); draw(); timer = setInterval(function () { left--; draw(); if (left <= 0) end(); }, 1000); });
    draw();
    return function () { clearInterval(timer); };
  }

  /* Game: Loop Memory — repeat the sequence. */
  function gLoop(root) {
    root.appendChild(el("p", "verdict", t("pl.loopHow")));
    var hud = el("div", "hud"); root.appendChild(hud);
    var pad = el("div", "lpad"); root.appendChild(pad);
    var out = el("p", "tag"); root.appendChild(out);
    var start = NP.ib("button", "btn pri", t("ap.start"), "play"); root.appendChild(start);
    var COLS = [200, 130, 50, 320], btns = [], seq = [], pos = 0, busy = true, timers = [];
    COLS.forEach(function (h, i) {
      var b = el("button", "lbtn"); b.type = "button"; b.style.setProperty("--h", h); b.setAttribute("aria-label", "pad " + (i + 1));
      b.addEventListener("click", function () { if (busy) return; flash(i, 180); if (i !== seq[pos]) return fail(); pos++; if (pos === seq.length) { busy = true; hud.textContent = t("pl.level") + " " + seq.length + " · OK"; timers.push(setTimeout(next, 700)); } });
      btns.push(b); pad.appendChild(b);
    });
    function flash(i, ms) { btns[i].classList.add("lit"); timers.push(setTimeout(function () { btns[i].classList.remove("lit"); }, ms)); }
    function next() {
      seq.push(Math.floor(Math.random() * 4)); pos = 0; busy = true; hud.textContent = t("pl.level") + " " + seq.length;
      var speed = Math.max(260, 650 - seq.length * 30);
      seq.forEach(function (v, k) { timers.push(setTimeout(function () { flash(v, speed * 0.7); }, 500 + k * speed)); });
      timers.push(setTimeout(function () { busy = false; }, 500 + seq.length * speed));
    }
    function fail() { busy = true; var lvl = seq.length - 1; best("loop", lvl); hud.textContent = t("pl.score") + ": " + lvl + " · " + t("pl.best") + ": " + (K.state().best.loop || 0); reward("loop", "loop", lvl * 5, out); start.hidden = false; }
    start.addEventListener("click", function () { seq = []; out.textContent = ""; start.hidden = true; next(); });
    hud.textContent = t("pl.best") + ": " + (K.state().best.loop || 0);
    return function () { timers.forEach(clearTimeout); };
  }

  /* Game: Signal Tuner — match the hidden frequency. */
  function gSignal(root) {
    root.appendChild(el("p", "verdict", t("pl.signalHow")));
    var cv = el("canvas", "sigcv"); cv.width = 720; cv.height = 220; root.appendChild(cv);
    var sl = el("input"); sl.type = "range"; sl.min = 1; sl.max = 100; sl.value = 50; sl.className = "range"; sl.setAttribute("aria-label", "frequency"); root.appendChild(sl);
    var hud = el("div", "hud"); root.appendChild(hud);
    var out = el("p", "tag"); root.appendChild(out);
    var lock = el("button", "btn pri", t("pl.lock")); lock.type = "button"; root.appendChild(lock);
    var claim = null;
    if (K.tier("signal") >= 2) {
      claim = NP.ib("button", "btn", t("pl.daily"), "bolt"); root.appendChild(claim);
      var s = K.state(); claim.disabled = s.claim === NP.today();
      claim.addEventListener("click", function () { if (s.claim === NP.today()) return; s.claim = NP.today(); K.save(); K.addXp("signal", 10, "daily", true); claim.disabled = true; out.textContent = "+10 XP"; renderCollection(); });
    }
    var target = 0, round = 0, total = 0, raf = 0, ph = 0, x = cv.getContext("2d");
    function newTarget() { target = 5 + Math.floor(Math.random() * 90); round++; hud.textContent = t("pl.round") + " " + round + " / 5 · " + t("pl.score") + ": " + total; }
    function drawW() {
      ph += 0.06; x.clearRect(0, 0, 720, 220);
      var f = +sl.value, diff = Math.abs(f - target), noise = Math.min(1, diff / 30);
      if (K.tier("signal") >= 3) { x.strokeStyle = "rgba(255,255,255,.12)"; x.lineWidth = 2; wave(target, 0); }
      x.strokeStyle = "hsl(" + (120 - noise * 120) + " 90% 60%)"; x.lineWidth = 3; wave(f, noise);
      raf = requestAnimationFrame(drawW);
    }
    function wave(f, noise) { x.beginPath(); for (var i = 0; i <= 720; i += 4) { var y = 110 + Math.sin(i * f / 900 + ph) * 60 + (Math.random() - 0.5) * noise * 90; if (i) x.lineTo(i, y); else x.moveTo(i, y); } x.stroke(); }
    lock.addEventListener("click", function () {
      var pts = Math.max(0, 20 - Math.abs(+sl.value - target)); total += pts; out.textContent = "+" + pts;
      if (round >= 5) { best("signal", total); reward("signal", "signal", total / 2, out); hud.textContent = t("pl.score") + ": " + total + " · " + t("pl.best") + ": " + (K.state().best.signal || 0); round = 0; total = 0; lock.textContent = t("ap.again"); newTarget(); round = 0; return; }
      lock.textContent = t("pl.lock"); newTarget();
    });
    newTarget(); drawW();
    return function () { cancelAnimationFrame(raf); };
  }

  /* Game: Reverse Word — read the backwards text. */
  var WORDS = { en: ["awaken", "signal", "matrix", "glitch", "colour", "father", "script", "loop", "reality", "notice", "pattern", "mirror", "dream", "reverse", "conscious"], ar: ["استيقظ", "إشارة", "مصفوفة", "خلل", "لون", "الأب", "نص", "حلقة", "واقع", "لاحظ", "نمط", "مرآة", "حلم", "عكس", "وعي"] };
  function gReverse(root) {
    root.appendChild(el("p", "verdict", t("pl.reverseHow")));
    var show = el("div", "revword"); root.appendChild(show);
    var inp = el("input"); inp.type = "text"; inp.maxLength = 30; inp.setAttribute("aria-label", "answer"); inp.autocomplete = "off"; root.appendChild(inp);
    var hud = el("div", "hud"); root.appendChild(hud);
    var out = el("p", "tag"); root.appendChild(out);
    var go = el("button", "btn pri", t("pl.check")); go.type = "button"; root.appendChild(go);
    var list = WORDS[NP.lang] || WORDS.en, cur = "", n = 0, ok = 0;
    function nx() { cur = list[Math.floor(Math.random() * list.length)]; show.textContent = Array.from(cur).reverse().join(""); inp.value = ""; n++; hud.textContent = t("pl.round") + " " + n + " / 8 · " + t("pl.score") + ": " + ok; inp.focus(); }
    function check() {
      if (inp.value.trim().toLowerCase() === cur) { ok++; out.innerHTML = NP.icon("check", "ok"); } else { out.innerHTML = NP.icon("close", "bad"); out.appendChild(document.createTextNode(cur)); }
      if (n >= 8) { best("reverse", ok); reward("reverse", "backmask", ok * 4, out); n = 0; ok = 0; }
      nx();
    }
    go.addEventListener("click", check); inp.addEventListener("keydown", function (e) { if (e.key === "Enter") check(); });
    nx();
    var lab = NP.ib("a", "btn", t("pl.toLab"), "backmask"); lab.href = "secrets.html#lab"; root.appendChild(lab);
  }

  /* Add-on: Lore Vault */
  function aLore(root) {
    var tier = Math.max(K.tier("echo"), K.tier("child") >= 1 ? 4 : 0), L = CAT.lore[NP.lang] || CAT.lore.en;
    L.forEach(function (txt, i) {
      var c = el("div", "card lore" + (i < tier ? "" : " locked")); c.insertAdjacentHTML("afterbegin", NP.icon(i < tier ? "book" : "lock", "loreic"));
      c.appendChild(el("p", "", i < tier ? txt : "▒▒▒▒▒▒▒▒▒▒ " + t("cd.reachTier") + " " + (i + 1)));
      root.appendChild(c);
    });
  }
  /* Add-on: Dream Journal (local only) */
  function aJournal(root) {
    var s = K.state(), tier = Math.max(K.tier("dreamer"), K.tier("child") >= 1 ? 4 : 0);
    if (tier >= 4) root.classList.add("stars");
    if (tier >= 3) { var P = CAT.prompts[NP.lang] || CAT.prompts.en; root.appendChild(el("p", "tag", t("pl.prompt") + ": " + P[NP.fnv("p" + NP.today()) % P.length])); }
    var ta = el("textarea"); ta.maxLength = 1000; ta.setAttribute("aria-label", "journal"); root.appendChild(ta);
    var row = el("div", "row"); root.appendChild(row);
    var save = NP.ib("button", "btn pri", t("pl.save"), "check"); row.appendChild(save);
    if (tier >= 2) { var ex = NP.ib("button", "btn", t("pl.export"), "download"); row.appendChild(ex); ex.addEventListener("click", function () { var blob = new Blob([s.journal.map(function (j) { return j.d + "\n" + j.x; }).join("\n\n---\n\n")], { type: "text/plain;charset=utf-8" }); var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "npcme-dream-journal.txt"; document.body.appendChild(a); a.click(); a.remove(); }); }
    var list = el("div", "jlist"); root.appendChild(list);
    function draw() { list.textContent = ""; s.journal.slice(0, 30).forEach(function (j) { var c = el("div", "card"); c.appendChild(el("div", "tag", j.d)); c.appendChild(el("p", "", j.x)); list.appendChild(c); }); }
    save.addEventListener("click", function () {
      var v = ta.value.trim(); if (!v) return;
      var first = !s.journal.some(function (j) { return j.d === NP.today(); });
      s.journal.unshift({ d: NP.today(), x: v.slice(0, 1000) }); if (s.journal.length > 200) s.journal.length = 200; K.save(); ta.value = ""; draw();
      if (first && K.owns("dreamer")) { K.addXp("dreamer", 10, "journal", true); renderCollection(); }
    });
    root.appendChild(el("p", "small", t("pl.journalPriv")));
    draw();
  }
  /* Add-on: Architect Mode */
  function aArchitect(root) {
    var s = K.state(), tier = Math.max(K.tier("architect"), K.tier("child") >= 1 ? 4 : 0);
    var sp = el("input"); sp.type = "range"; sp.min = 3; sp.max = 30; sp.value = Math.round((s.rain.speed || 1) * 10); sp.className = "range";
    root.appendChild(el("label", "verdict", t("pl.speed"))); root.appendChild(sp);
    sp.addEventListener("input", function () { s.rain.speed = sp.value / 10; K.save(); });
    if (tier >= 2) {
      var hu = el("input"); hu.type = "range"; hu.min = 0; hu.max = 359; hu.value = typeof s.rain.hue === "number" ? s.rain.hue : 200; hu.className = "range hue";
      root.appendChild(el("label", "verdict", t("pl.colour"))); root.appendChild(hu);
      hu.addEventListener("input", function () { s.rain.hue = +hu.value; K.save(); });
    }
    var row = el("div", "row"); root.appendChild(row);
    if (tier >= 3) {
      [["Matrix", 120], ["Rainbow", "rainbow"]].forEach(function (p) { var b = el("button", "btn", p[0]); b.type = "button"; b.addEventListener("click", function () { s.rain.hue = p[1]; K.save(); }); row.appendChild(b); });
    }
    var rs = el("button", "btn", t("pl.reset")); rs.type = "button"; rs.addEventListener("click", function () { s.rain = { speed: 1, hue: null }; K.save(); sp.value = 10; }); row.appendChild(rs);
  }

  /* ---------------- wiring ---------------- */
  function renderAll() { renderCollection(); renderDraw(); renderPlayHub(); }
  NP.onLang(renderAll);
  window.addEventListener("npcme:tierup", function () { renderAll(); });
  var h = (location.hash || "").replace("#play-", "");
  NP.init();
  if (h && h !== location.hash) showPlay(h);
})();
