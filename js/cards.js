/* cards.html — holo trading cards, 3-card daily pack opening, binder collection, Card Duel battle game,
   card-locked mini-games and add-ons. Everything local; no money, no tokens. */
(function () {
  "use strict";
  var NP = window.NPCME, $ = NP.$, $$ = NP.$$, t = NP.t, K = NP.cards, CAT = window.NPCME_CARDS, B = window.NPCME_BATTLE;
  var SFX = window.NPCME_SFX || { play: function () {}, hum: function () { return { set: function () {}, stop: function () {} }; } };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function tierName(n) { return (CAT.tierNames[NP.lang] || CAT.tierNames.en)[Math.max(0, n - 1)]; }
  function rar(c) { return NP.pick(CAT.rarity[c.rarity]); }
  function cardOf(id) { return K.cat(id); }
  function boom(x, y, colors, n) {
    if (NP.reduce) return;
    if (window.confetti) { window.confetti({ particleCount: n || 90, spread: 75, startVelocity: 38, origin: { x: x / innerWidth, y: y / innerHeight }, colors: colors, disableForReducedMotion: true, zIndex: 300 }); return; }
    for (var i = 0; i < (n || 40) / 2; i++) { var p = el("i", "burst"); p.style.left = x + "px"; p.style.top = y + "px"; p.style.background = colors[i % colors.length]; document.body.appendChild(p); var a = Math.random() * 6.28, d = 60 + Math.random() * 120; var an = p.animate([{ transform: "translate(0,0)", opacity: 1 }, { transform: "translate(" + Math.cos(a) * d + "px," + Math.sin(a) * d + "px) scale(0)", opacity: 0 }], { duration: 900, easing: "cubic-bezier(.2,.8,.2,1)" }); an.onfinish = (function (q) { return function () { q.remove(); }; })(p); }
  }
  var RCOL = { common: ["#e6e9ee", "#9aa3ad"], rare: ["#7fd0ff", "#3aa0e8", "#ffffff"], epic: ["#d9b3ff", "#9256e0", "#7df9ff"], legendary: ["#fff1a8", "#ffb938", "#ffffff"], mythic: ["#ff7ae0", "#ffe37a", "#7affd9", "#7aa8ff"] };

  /* ---------------- holo card component ---------------- */
  function holo(c, tier, opts) {
    opts = opts || {};
    var w = el("div", "hcard f-" + (opts.agent ? "agent" : c.rarity) + " t" + tier + (opts.cls ? " " + opts.cls : ""));
    var flipper = el("div", "hc-flip"), inner = el("div", "hc-in");
    var front = el("div", "hc-face hc-front"); front.innerHTML = opts.back ? window.npcmeCardBack(opts.uid) : window.npcmeCardSVG(c, tier, { static: !!opts.static, uid: opts.uid || "", stats: opts.stats, agent: opts.agent });
    front.insertAdjacentHTML("beforeend", '<span class="hc-foil"></span><span class="hc-glare"></span>');
    inner.appendChild(front);
    if (opts.flip) { var back = el("div", "hc-face hc-back"); back.innerHTML = window.npcmeCardBack((opts.uid || "") + "b"); back.insertAdjacentHTML("beforeend", '<span class="hc-glare"></span>'); inner.appendChild(back); }
    flipper.appendChild(inner); w.appendChild(flipper);
    if (!opts.still) tiltable(w);
    return w;
  }
  /* Phone tilt: cards follow the gyroscope (deviceorientation). iOS needs a permission tap (see #tiltBtn). */
  var tilters = [], gyroOn = false;
  function onGyro(e) {
    if (e.gamma === null || e.beta === null) return;
    var gx = 50 + Math.max(-1, Math.min(1, e.gamma / 28)) * 50, gy = 50 + Math.max(-1, Math.min(1, (e.beta - 40) / 28)) * 50;
    tilters = tilters.filter(function (f) { return f.alive(); });
    tilters.forEach(function (f) { f.gyro(gx, gy); });
  }
  function startGyro() { if (gyroOn) return; gyroOn = true; window.addEventListener("deviceorientation", onGyro, { passive: true }); }
  var coarse = matchMedia("(pointer: coarse)").matches;
  if (coarse && !NP.reduce && window.DeviceOrientationEvent) {
    if (typeof DeviceOrientationEvent.requestPermission === "function") {
      var tb = $("#tiltBtn"); if (tb) { tb.hidden = false; tb.addEventListener("click", function () { DeviceOrientationEvent.requestPermission().then(function (r) { if (r === "granted") { startGyro(); tb.hidden = true; NP.toast(t("cd.tiltOn"), "sparkle"); } }).catch(function () {}); }); }
    } else startGyro();
  }
  function tiltable(w) {
    if (NP.reduce) return;
    var tx = 50, ty = 50, cx = 50, cy = 50, raf = 0, active = false;
    tilters.push({ alive: function () { return w.isConnected; }, gyro: function (x, y) { if (active) return; var r = w.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; tx = x; ty = y; w.classList.add("live"); kick(); } });
    function loop() {
      cx += (tx - cx) * 0.14; cy += (ty - cy) * 0.14;
      var rx = (cy - 50) / 50 * -14, ry = (cx - 50) / 50 * 18;
      w.style.setProperty("--rx", rx.toFixed(2) + "deg"); w.style.setProperty("--ry", ry.toFixed(2) + "deg");
      w.style.setProperty("--px", cx.toFixed(1) + "%"); w.style.setProperty("--py", cy.toFixed(1) + "%");
      w.style.setProperty("--hyp", Math.min(1, Math.hypot(cx - 50, cy - 50) / 50).toFixed(3));
      if (active || Math.abs(tx - cx) > 0.2 || Math.abs(ty - cy) > 0.2) raf = requestAnimationFrame(loop); else raf = 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(loop); }
    w.addEventListener("pointermove", function (e) { var r = w.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 100; ty = (e.clientY - r.top) / r.height * 100; active = true; w.classList.add("live"); kick(); });
    w.addEventListener("pointerleave", function () { tx = 50; ty = 50; active = false; w.classList.remove("live"); kick(); });
  }

  /* ---------------- hero showcase ---------------- */
  function renderShowcase() {
    var box = $("#showcase"); if (!box) return; box.textContent = "";
    var ids = CAT.cards.filter(function (c) { return K.owns(c.id); }).map(function (c) { return c.id; });
    var best = ids.slice().sort(function (a, b) { return order(b) - order(a); });
    var picks = [best[1] || "glitch", best[0] || "dormant", "child"];
    picks.forEach(function (id, i) {
      var c = cardOf(id), owned = K.owns(id);
      var h = owned ? holo(c, Math.max(1, K.tier(id)), { uid: "sh" + i, cls: "sc" + i }) : holo(c, 1, { uid: "sh" + i, back: true, cls: "sc" + i });
      box.appendChild(h);
    });
  }
  function order(id) { var r = { common: 1, rare: 2, epic: 3, legendary: 4, mythic: 5 }; var c = cardOf(id); return (r[c.rarity] || 0) * 10 + K.tier(id); }

  /* ---------------- collection binder ---------------- */
  function renderCollection() {
    var g = $("#collection"); g.textContent = "";
    var s = K.state(), owned = 0;
    CAT.cards.forEach(function (c, i) {
      var has = K.owns(c.id), tier = K.tier(c.id); if (has) owned++;
      var slot = el("button", "slot" + (has ? "" : " empty") + (s.eq === c.id ? " eq" : "")); slot.type = "button";
      slot.setAttribute("aria-label", has ? NP.pick(c.name) : "#" + (i + 1));
      if (has) slot.appendChild(holo(c, tier, { uid: "g" + i, static: true }));
      else { var e = el("div", "slotempty"); e.innerHTML = NP.icon(c.unlock ? "star" : "lock") + "<b>" + ("00" + (i + 1)).slice(-3) + "</b><span>" + rar(c) + "</span>"; slot.appendChild(e); }
      var meta = el("div", "slotmeta");
      if (has) {
        var nx = CAT.tierXp[tier], xp = s.own[c.id], pct = tier >= 4 ? 100 : Math.round((xp - CAT.tierXp[tier - 1]) / (nx - CAT.tierXp[tier - 1]) * 100);
        meta.innerHTML = '<span class="tierdots">' + [1, 2, 3, 4].map(function (q) { return '<i class="' + (q <= tier ? "on" : "") + '"></i>'; }).join("") + "</span>";
        var bar = el("div", "xpbar"); var ii = el("i"); ii.style.width = pct + "%"; bar.appendChild(ii); meta.appendChild(bar);
        if (s.eq === c.id) meta.appendChild(NP.ib("span", "eqtag", t("cd.equipped"), "check"));
      }
      slot.appendChild(meta);
      slot.addEventListener("click", function () { SFX.play("click"); openDetail(c.id); });
      g.appendChild(slot);
    });
    $("#ownCount").textContent = owned + " / " + CAT.cards.length;
    var pb = $("#setBar i"); if (pb) pb.style.width = Math.round(owned / CAT.cards.length * 100) + "%";
    var eq = cardOf(s.eq);
    $("#eqName").textContent = NP.pick(eq.name) + " · " + tierName(K.tier(eq.id)) + " · " + s.own[eq.id] + " XP";
  }

  /* ---------------- daily pack: 3 cards, 3rd slot is Rare or better ---------------- */
  function weightedPick(rng, minRare) {
    var pool = CAT.cards.filter(function (c) { return !c.unlock && !c.starter && (!minRare || c.rarity !== "common"); }), tot = 0;
    pool.forEach(function (c) { tot += CAT.rarity[c.rarity].w; });
    var r = rng() * tot;
    for (var i = 0; i < pool.length; i++) { r -= CAT.rarity[pool[i].rarity].w; if (r < 0) return pool[i]; }
    return pool[0];
  }
  function renderPack() {
    var stage = $("#packStage"), s = K.state(), today = NP.today(); stage.textContent = ""; stage.className = "packstage";
    var opened = s.draw === today;
    var pack = el("button", "pack3d" + (opened ? " used" : "")); pack.type = "button"; pack.id = "packBtn"; pack.disabled = opened;
    pack.innerHTML = '<span class="pk-flap"></span><span class="pk-body"><span class="pk-shine"></span>' + (window.NPCME_LOGO ? window.NPCME_LOGO(92) : "") + "<b>NPCme</b><small>AWAKENING SET · 3 CARDS</small><em>" + NP.icon("star") + "1 RARE+ GUARANTEED</em></span>";
    stage.appendChild(pack);
    var info = el("div", "packinfo");
    info.appendChild(NP.ib("h3", "th", t("cd.draw"), "gift"));
    info.appendChild(el("p", "verdict", opened ? t("cd.drawn") : t("cd.drawHint3")));
    if (opened) info.appendChild(el("p", "tag", t("cd.nextPack") + " " + nextReset()));
    if (K.tier("dormant") >= 3 && !opened) { var prev = weightedPick(mulberry(NP.fnv("pv" + today))); info.appendChild(NP.ib("p", "tag", t("cd.preview") + ": " + NP.pick(prev.name), "eye")); }
    stage.appendChild(info);
    pack.addEventListener("click", function () { if (K.state().draw !== today) openPack(pack); });
  }
  function nextReset() { var n = new Date(), m = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + 1)); var h = Math.ceil((m - n) / 3600000); return h + "h"; }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var q = Math.imul(a ^ a >>> 15, 1 | a); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }; }
  function openPack(pack) {
    var s = K.state(), rng = mulberry((Math.random() * 4294967296) >>> 0);
    var pulls = [weightedPick(rng), weightedPick(rng), weightedPick(rng, true)];
    s.draw = NP.today();
    var results = pulls.map(function (c) { var isNew = K.grant(c.id); if (!isNew) K.addXp(c.id, 20, "duplicate", true); return { c: c, isNew: isNew }; });
    K.save();
    pack.disabled = true; SFX.play("shake"); pack.classList.add("shaking");
    setTimeout(function () { SFX.play("tear"); pack.classList.add("torn"); }, NP.reduce ? 0 : 650);
    setTimeout(function () { showPulls(results); }, NP.reduce ? 0 : 1250);
  }
  function showPulls(results) {
    var stage = $("#packStage"); stage.textContent = ""; stage.className = "packstage pulls";
    var row = el("div", "pullrow"); stage.appendChild(row);
    var left = results.length;
    results.forEach(function (r, i) {
      var cell = el("div", "pull");
      var h = holo(r.c, Math.max(1, K.tier(r.c.id)), { uid: "p" + i, flip: true, cls: "facedown deal" });
      h.style.animationDelay = (i * 0.12) + "s";
      cell.appendChild(h);
      var lab = el("div", "pulllab"); cell.appendChild(lab);
      row.appendChild(cell);
      setTimeout(function () { SFX.play("whoosh"); }, i * 120);
      function reveal() {
        if (h.classList.contains("shown")) return;
        h.classList.add("shown"); h.classList.remove("facedown"); SFX.play("flip");
        setTimeout(function () {
          var rr = r.c.rarity; SFX.play(rr === "mythic" || rr === "legendary" ? "legendary" : rr === "epic" ? "epic" : rr === "rare" ? "rare" : "common");
          if (rr !== "common") { var b = h.getBoundingClientRect(); boom(b.left + b.width / 2, b.top + b.height / 2, RCOL[rr], rr === "legendary" ? 160 : 90); h.classList.add("pop"); }
          lab.innerHTML = ""; lab.appendChild(NP.ib("span", "pill " + (r.isNew ? "done" : "planned"), r.isNew ? t("cd.newCard") : t("cd.dupe2"), r.isNew ? "sparkle" : "bolt"));
          lab.appendChild(el("b", "", NP.pick(r.c.name))); lab.appendChild(el("span", "tag r-" + rr, rar(r.c)));
          if (--left === 0) done.hidden = false;
        }, NP.reduce ? 0 : 420);
      }
      h.addEventListener("click", reveal);
      cell.reveal = reveal;
    });
    var ctr = el("div", "row center"); stage.appendChild(ctr);
    var all = NP.ib("button", "btn", t("cd.revealAll"), "flip"); ctr.appendChild(all);
    all.addEventListener("click", function () { $$(".pull", row).forEach(function (c, i) { setTimeout(c.reveal, i * 380); }); all.hidden = true; });
    var done = NP.ib("button", "btn pri", t("cd.toCollection"), "cards"); done.hidden = true; ctr.appendChild(done);
    done.addEventListener("click", function () { renderAll(); $("#collection").scrollIntoView({ behavior: NP.reduce ? "auto" : "smooth" }); });
  }

  /* ---------------- detail modal ---------------- */
  var modal = $("#cardModal");
  function openDetail(id) {
    var c = cardOf(id), owned = K.owns(id), tier = Math.max(1, K.tier(id)), s = K.state(), st = window.NPCME_CARD_STATS(id, tier), ty = B.types[st.type];
    var body = $("#cmBody"); body.textContent = "";
    var wrap = el("div", "cmgrid");
    var stage = el("div", "stage");
    var h = owned ? holo(c, tier, { uid: "m", flip: true, cls: "big" }) : holo(c, 1, { uid: "m", back: true, cls: "big" });
    stage.appendChild(h); wrap.appendChild(stage);
    var info = el("div", "cminfo");
    var top = el("div", "row"); top.style.marginTop = "0";
    top.appendChild(el("span", "tag r-" + c.rarity, rar(c))); top.appendChild(NP.ib("span", "pill", NP.pick(ty), ty.icon));
    if (owned) top.appendChild(el("span", "tag", tierName(tier) + " · T" + tier));
    info.appendChild(top);
    info.appendChild(el("h2", "", NP.pick(c.name)));
    info.appendChild(el("p", "verdict", NP.pick(c.tagline)));
    if (!owned) info.appendChild(NP.ib("p", "lockmsg", c.unlock ? NP.pick(c.unlockText) : t("cd.lockedDraw"), "lock"));
    // battle moves
    var mv = el("div", "movelist");
    st.moves.forEach(function (m) {
      var r = el("div", "mv"); r.innerHTML = '<span class="cost">' + new Array(m.cost + 1).join('<i style="background:' + ty.c + '"></i>') + "</span>";
      var n = el("b", "", NP.pick(m)); r.appendChild(n); r.appendChild(el("span", "dmg", m.dmg ? String(m.dmg) : ""));
      if (m.t) r.appendChild(el("small", "", NP.pick(m.t)));
      mv.appendChild(r);
    });
    info.appendChild(NP.ib("div", "tag", "AWR " + st.hp + " · " + t("cd.battleMoves"), "swords")); info.appendChild(mv);
    info.appendChild(NP.ib("div", "tag", t("cd.power"), "bolt")); info.appendChild(el("p", "", NP.pick(c.power)));
    var ul = el("ul", "perks");
    c.perks.forEach(function (p) { var li = el("li", K.tier(id) >= p.t ? "on" : ""); li.appendChild(el("span", "pt", "T" + p.t)); li.appendChild(el("span", "", NP.pick(p))); ul.appendChild(li); });
    info.appendChild(ul);
    if (owned) {
      var xp = s.own[id];
      info.appendChild(el("p", "tag", xp + " XP" + (K.tier(id) < 4 ? " · " + t("cd.next") + ": " + CAT.tierXp[K.tier(id)] + " XP" : " · MAX")));
      var row = el("div", "row");
      if (s.eq !== id) { var eb = NP.ib("button", "btn pri", t("cd.equip"), "check"); eb.addEventListener("click", function () { K.equip(id); SFX.play("energy"); renderAll(); openDetail(id); }); row.appendChild(eb); }
      else row.appendChild(NP.ib("span", "pill done", t("cd.equipped"), "check"));
      var fb = NP.ib("button", "btn", t("cd.flip"), "flip"); fb.addEventListener("click", function () { h.classList.toggle("facedown"); SFX.play("flip"); }); row.appendChild(fb);
      var bb = NP.ib("button", "btn", t("pl.duel"), "swords"); bb.addEventListener("click", function () { closeModal(); showPlay("duel"); }); row.appendChild(bb);
      if (c.game || c.addon || c.lab) { var pb = NP.ib("button", "btn", t("cd.use"), "bolt"); pb.addEventListener("click", function () { closeModal(); if (c.lab && !c.game) location.href = "secrets.html#lab"; else showPlay(c.game || c.addon); }); row.appendChild(pb); }
      var db = NP.ib("button", "btn", t("cd.dl"), "download"); db.addEventListener("click", function () { exportPng(c, tier); }); row.appendChild(db);
      var sh = NP.ib("a", "btn", t("ap.share"), "share"); sh.target = "_blank"; sh.rel = "noopener noreferrer";
      sh.href = NP.shareX("My NPCme card: " + c.name.en + " · " + CAT.rarity[c.rarity].en + " · Tier " + tier + " · AWR " + st.hp + ". Wake up and collect yours."); row.appendChild(sh);
      info.appendChild(row);
    }
    wrap.appendChild(info); body.appendChild(wrap);
    if (typeof modal.showModal === "function") modal.showModal(); else modal.setAttribute("open", "");
    SFX.play("whoosh");
  }
  function closeModal() { if (modal.open && modal.close) modal.close(); else modal.removeAttribute("open"); }
  $("#cmClose").addEventListener("click", closeModal);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
  function exportPng(c, tier) {
    var img = new Image(), svg = window.npcmeCardSVG(c, tier, { static: true, uid: "x" }).replace("<svg ", '<svg width="1260" height="1760" ');
    img.onload = function () { var cv = document.createElement("canvas"); cv.width = 1260; cv.height = 1760; cv.getContext("2d").drawImage(img, 0, 0, 1260, 1760); NP.download(cv, "npcme-card-" + c.id + "-t" + tier + ".png"); };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  /* ---------------- play hub ---------------- */
  var PLAY = [
    { id: "duel", card: null, kind: "game", icon: "swords", feat: true },
    { id: "glitch", card: "glitch", kind: "game", icon: "glitch" }, { id: "loop", card: "loop", kind: "game", icon: "memory" }, { id: "signal", card: "signal", kind: "game", icon: "wave" },
    { id: "reverse", card: "backmask", kind: "game", icon: "backmask" }, { id: "lore", card: "echo", kind: "addon", icon: "book" }, { id: "journal", card: "dreamer", kind: "addon", icon: "journal" },
    { id: "architect", card: "architect", kind: "addon", icon: "terminal" }
  ];
  function access(p) { return !p.card || K.tier(p.card) >= 1 || K.tier("child") >= 1; }
  function renderPlayHub() {
    var g = $("#playHub"); g.textContent = "";
    PLAY.forEach(function (p) {
      var c = p.card && cardOf(p.card), ok = access(p);
      var b = el("button", "card playtile" + (ok ? "" : " locked") + (p.feat ? " feat" : "")); b.type = "button";
      var ico = el("span", "ico"); ico.innerHTML = NP.icon(p.icon); b.appendChild(ico);
      if (!ok) { var lk = el("span", "tilelock"); lk.innerHTML = NP.icon("lock"); b.appendChild(lk); }
      var tx = el("div", "pt-txt");
      if (p.feat) tx.appendChild(el("span", "eyebrow", t("cd.featured")));
      tx.appendChild(el("h3", "", t("pl." + p.id)));
      tx.appendChild(el("p", "", ok ? t("pl." + p.id + "d") : t("cd.needs") + ": " + NP.pick(c.name)));
      if (p.kind === "game" && ok) tx.appendChild(NP.ib("span", "tag", t("cd.xpLeft") + ": " + K.dailyLeft(p.id), "bolt"));
      b.appendChild(tx);
      if (p.feat) { var art = el("div", "featart"); var e0 = B.enemies[Math.min(B.enemies.length - 1, K.state().duel || 0)]; art.appendChild(holo(cardOf(K.state().eq), Math.max(1, K.tier(K.state().eq)), { uid: "fa", static: true, still: true, cls: "fa1" })); art.appendChild(holo(agentCard(e0), 1, { uid: "fb", static: true, still: true, agent: true, stats: agentStats(e0), cls: "fa2" })); b.appendChild(art); }
      b.addEventListener("click", function () { SFX.play("click"); if (!ok) { openDetail(p.card); return; } showPlay(p.id); });
      g.appendChild(b);
    });
  }
  var stopGame = null;
  function showPlay(id) {
    if (stopGame) { stopGame(); stopGame = null; }
    var p = PLAY.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    var box = $("#playArea"); box.textContent = ""; box.hidden = false;
    if (!access(p)) { openDetail(p.card); return; }
    var head = el("div", "phead"); head.appendChild(NP.ib("h3", "th", t("pl." + id), p.icon));
    var x = NP.ib("button", "btn icbtn", "", "close"); x.setAttribute("aria-label", "Close");
    x.addEventListener("click", function () { if (stopGame) stopGame(); stopGame = null; box.hidden = true; renderPlayHub(); });
    head.appendChild(x); box.appendChild(head);
    var inner = el("div", "playinner"); box.appendChild(inner);
    var fn = { duel: gDuel, glitch: gGlitch, loop: gLoop, signal: gSignal, reverse: gReverse, lore: aLore, journal: aJournal, architect: aArchitect }[id];
    stopGame = fn(inner, p) || null;
    box.scrollIntoView({ behavior: NP.reduce ? "auto" : "smooth", block: "start" });
  }
  function reward(gameId, cardId, n, out) {
    var g = K.gameXp(gameId, cardId, n);
    out.innerHTML = NP.icon(g > 0 ? "bolt" : "info"); out.appendChild(document.createTextNode(g > 0 ? "+" + g + " XP · " + NP.pick(cardOf(cardId).name) : t("cd.capped")));
    if (g > 0) SFX.play("xp");
    renderCollection();
  }
  function best(id, score) { var s = K.state(); if (!s.best[id] || score > s.best[id]) { s.best[id] = score; K.save(); return true; } return false; }
  function floatText(host, text, cls) { var f = el("div", "floattxt " + (cls || ""), text); host.appendChild(f); setTimeout(function () { f.remove(); }, 1100); }
  function shake(node) { node.classList.remove("shakefx"); void node.offsetWidth; node.classList.add("shakefx"); }

  /* ================= CARD DUEL ================= */
  function agentCard(e) { return { id: "agent", name: e.name, hue: 0, rarity: "agent" }; }
  function agentStats(e) { return { no: 0, type: e.type, hp: e.hp, retreat: 2, moves: e.moves, flavor: { en: "An agent of the script. It keeps the crowd in line." } }; }
  function gDuel(root) {
    var s = K.state(); s.duel = s.duel || 0;
    var timers = []; function later(f, ms) { timers.push(setTimeout(f, NP.reduce ? Math.min(ms, 60) : ms)); }
    function pickScreen() {
      root.textContent = "";
      root.appendChild(el("p", "verdict", t("pl.duelHow")));
      // ladder
      var lad = el("div", "ladder");
      B.enemies.forEach(function (e, i) {
        var st = i < s.duel ? "won" : i === Math.min(s.duel, B.enemies.length - 1) ? "next" : "locked";
        var it = el("div", "rung " + st); it.appendChild(el("b", "", String(i + 1))); it.appendChild(el("span", "", NP.pick(e.name)));
        var ty = B.types[e.type]; it.appendChild(NP.ib("small", "", NP.pick(ty) + " · AWR " + e.hp, ty.icon)); lad.appendChild(it);
      });
      root.appendChild(lad);
      if (s.duel >= B.enemies.length) root.appendChild(NP.ib("p", "pill done", t("pl.ladderDone"), "trophy"));
      root.appendChild(NP.ib("h4", "th", t("pl.chooseFighter"), "cards"));
      var row = el("div", "fighters");
      CAT.cards.filter(function (c) { return K.owns(c.id); }).forEach(function (c, i) {
        var tier = Math.max(1, K.tier(c.id)), st = window.NPCME_CARD_STATS(c.id, tier), ty = B.types[st.type];
        var b = el("button", "fighter"); b.type = "button";
        b.appendChild(holo(c, tier, { uid: "fi" + i, static: true, still: true }));
        b.appendChild(NP.ib("span", "tag", NP.pick(ty) + " · AWR " + st.hp, ty.icon));
        b.addEventListener("click", function () { SFX.play("energy"); start(c); });
        row.appendChild(b);
      });
      root.appendChild(row);
    }
    function mkSide(name, cardHtmlNode, st, isEnemy) {
      return { name: name, st: st, hp: st.hp, max: st.hp, en: 0, weak: 0, stun: false, enemy: isEnemy, node: null, card: cardHtmlNode };
    }
    function start(card) {
      var stageIx = Math.min(s.duel, B.enemies.length - 1), E = B.enemies[stageIx];
      var tier = Math.max(1, K.tier(card.id)), pst = window.NPCME_CARD_STATS(card.id, tier), est = window.NPCME_CARD_STATS(null, 1, agentStats(E));
      var P = mkSide(NP.pick(card.name), holo(card, tier, { uid: "bp", static: false }), pst, false);
      var X = mkSide(NP.pick(E.name), holo(agentCard(E), 1, { uid: "bx", agent: true, stats: agentStats(E) }), est, true);
      root.textContent = "";
      var arena = el("div", "arena");
      [P, X].forEach(function (S, i) {
        var side = el("div", "side " + (S.enemy ? "foe" : "me")); S.node = side;
        var top = el("div", "sidehead"); top.appendChild(el("b", "", S.name)); var ty = B.types[S.st.type]; top.appendChild(NP.ib("span", "tag", NP.pick(ty), ty.icon)); side.appendChild(top);
        var hp = el("div", "hpbar"); hp.innerHTML = "<i></i><span></span>"; side.appendChild(hp); S.hpEl = hp;
        var en = el("div", "pips"); side.appendChild(en); S.enEl = en;
        var st = el("div", "status"); side.appendChild(st); S.stEl = st;
        var cw = el("div", "cardwrap"); cw.appendChild(S.card); side.appendChild(cw); S.cw = cw;
        arena.appendChild(side);
        if (i === 0) { var vs = el("div", "vs"); vs.innerHTML = "<b>VS</b>"; var coin = el("div", "coin"); coin.innerHTML = "<span>H</span><span>T</span>"; vs.appendChild(coin); arena.appendChild(vs); P.coin = coin; X.coin = coin; }
      });
      root.appendChild(arena);
      var moves = el("div", "moves"); root.appendChild(moves);
      var log = el("div", "blog"); root.appendChild(log);
      var out = el("p", "tag"); root.appendChild(out);
      function say(txt, cls) { var l = el("div", cls || "", txt); log.insertBefore(l, log.firstChild); while (log.children.length > 6) log.lastChild.remove(); }
      function draw() {
        [P, X].forEach(function (S) {
          var pct = Math.max(0, S.hp) / S.max * 100; S.hpEl.querySelector("i").style.width = pct + "%";
          S.hpEl.className = "hpbar" + (pct < 25 ? " low" : pct < 55 ? " mid" : "");
          S.hpEl.querySelector("span").textContent = Math.max(0, S.hp) + " / " + S.max;
          S.enEl.innerHTML = ""; for (var i = 0; i < 5; i++) { var p = el("i", i < S.en ? "on" : ""); p.style.setProperty("--tc", B.types[S.st.type].c); S.enEl.appendChild(p); }
          S.stEl.textContent = (S.stun ? t("pl.stStun") + " " : "") + (S.weak ? t("pl.stWeak") + " −" + S.weak : "");
        });
        moves.textContent = "";
        P.st.moves.forEach(function (m) {
          var b = el("button", "movebtn"); b.type = "button"; b.disabled = busy || P.en < m.cost;
          b.innerHTML = '<span class="cost">' + new Array(m.cost + 1).join('<i style="background:' + B.types[P.st.type].c + '"></i>') + "</span>";
          b.appendChild(el("b", "", NP.pick(m))); b.appendChild(el("span", "dmg", String(m.dmg)));
          if (m.t) b.appendChild(el("small", "", NP.pick(m.t)));
          b.addEventListener("click", function () { act(P, X, m); });
          moves.appendChild(b);
        });
        var ch = NP.ib("button", "movebtn charge", t("pl.charge"), "bolt"); ch.disabled = busy || P.en >= 5;
        ch.addEventListener("click", function () { busy = true; P.en = Math.min(5, P.en + 1); SFX.play("energy"); say(P.name + " · " + t("pl.charged")); draw(); later(enemyTurn, 700); });
        moves.appendChild(ch);
      }
      var busy = false, over = false;
      function mult(A, D) { var ta = B.types[A.st.type], td = B.types[D.st.type]; if (ta && ta.beats === D.st.type) return 2; if (td && td.beats === A.st.type) return -1; return 1; }
      function coin(cb) {
        var heads = Math.random() < 0.5; SFX.play("coin");
        P.coin.className = "coin spin " + (heads ? "h" : "t");
        later(function () { cb(heads); }, 900);
      }
      function act(A, D, m) {
        if (over) return; busy = true; if (!A.enemy) draw();
        A.en -= m.cost;
        A.cw.classList.remove("lunge", "lunge-r"); void A.cw.offsetWidth; A.cw.classList.add(A.enemy ? "lunge-r" : "lunge");
        say(A.name + " · " + NP.pick(m), A.enemy ? "foe" : "me");
        later(function () {
          var fx = m.fx || {};
          var go = function (bonus) {
            var dmg = m.dmg + (bonus || 0) - A.weak; A.weak = 0;
            var k = mult(A, D), crit = false;
            if (dmg > 0) { var v = dmg * (0.85 + Math.random() * 0.3); if (Math.random() < (B.critChance || 0)) { v *= 1.5; crit = true; } dmg = Math.max(5, Math.round(v / 5) * 5); }
            if (k === 2) dmg = Math.round(dmg * (B.weakMult || 2) / 5) * 5; if (k === -1) dmg -= (B.resist || 20);
            dmg = Math.max(0, dmg);
            if (crit) { floatText(D.node, t("pl.crit"), "eff crit"); }
            D.hp -= dmg;
            SFX.play(dmg >= 50 ? "bigHit" : "hit"); shake(D.cw); D.cw.classList.add("flash"); later(function () { D.cw.classList.remove("flash"); }, 300);
            floatText(D.cw, "−" + dmg, "dmgf");
            if (k === 2) { floatText(D.node, t("pl.superEff"), "eff"); }
            if (k === -1) floatText(D.node, t("pl.resisted"), "res");
            if (fx.heal) { A.hp = Math.min(A.max, A.hp + fx.heal); later(function () { SFX.play("heal"); floatText(A.cw, "+" + fx.heal, "healf"); draw(); }, 250); }
            if (fx.drain) { D.en = Math.max(0, D.en - fx.drain); }
            if (fx.weaken) D.weak = fx.weaken;
            if (fx.recoil) { A.hp -= fx.recoil; floatText(A.cw, "−" + fx.recoil, "dmgf"); }
            draw();
            later(function () { if (!checkEnd()) { if (A.enemy) playerTurn(); else enemyTurn(); } }, 750);
          };
          if (fx.stun) coin(function (h) { if (h) { D.stun = true; say(t("pl.coinH") + " · " + D.name + " " + t("pl.stStun")); } else say(t("pl.coinT")); go(0); });
          else if (fx.surge) coin(function (h) { say(h ? t("pl.coinH") + " +" + fx.surge : t("pl.coinT")); go(h ? fx.surge : 0); });
          else go(0);
        }, 340);
      }
      function playerTurn() { if (over) return; if (P.stun) { P.stun = false; say(P.name + " · " + t("pl.skip")); draw(); later(enemyTurn, 800); return; } P.en = Math.min(5, P.en + 1); SFX.play("energy"); busy = false; draw(); }
      function enemyTurn() {
        if (over) return; busy = true; draw();
        if (X.stun) { X.stun = false; say(X.name + " · " + t("pl.skip"), "foe"); later(playerTurn, 800); return; }
        X.en = Math.min(5, X.en + 1);
        var aff = X.st.moves.filter(function (m) { return m.cost <= X.en; }).sort(function (a, b) { return b.dmg - a.dmg; });
        var big = X.st.moves.slice().sort(function (a, b) { return b.dmg - a.dmg; })[0];
        if (!aff.length || (aff[0] !== big && X.en + 1 >= big.cost && Math.random() < 0.45 && X.hp > X.max * 0.3)) { say(X.name + " · " + t("pl.charged"), "foe"); SFX.play("energy"); draw(); later(playerTurn, 800); return; }
        later(function () { act(X, P, aff[0]); }, 500);
      }
      function checkEnd() {
        if (X.hp <= 0 || P.hp <= 0) {
          over = true; busy = true; draw();
          var win = X.hp <= 0;
          var ov = el("div", "duelover " + (win ? "win" : "lose"));
          ov.appendChild(NP.ib("h3", "", win ? t("pl.win") : t("pl.lose"), win ? "trophy" : "loop"));
          root.insertBefore(ov, moves);
          if (win) {
            SFX.play("win"); var r = ov.getBoundingClientRect(); boom(r.left + r.width / 2, r.top, ["#ffd24a", "#7df9ff", "#ff4fd8", "#ffffff"], 140);
            if (stageIx === s.duel) { s.duel = Math.min(B.enemies.length, s.duel + 1); K.save(); }
            reward("duel", card.id, E.reward, out);
          } else SFX.play("lose");
          var row = el("div", "row center"); ov.appendChild(row);
          var again = NP.ib("button", "btn pri", win && s.duel < B.enemies.length ? t("pl.nextAgent") : t("ap.again"), "swords"); again.addEventListener("click", function () { start(card); }); row.appendChild(again);
          var back = NP.ib("button", "btn", t("pl.changeCard"), "cards"); back.addEventListener("click", pickScreen); row.appendChild(back);
          return true;
        }
        return false;
      }
      say(t("pl.duelStart") + " " + X.name);
      SFX.play("whoosh");
      playerTurn();
    }
    pickScreen();
    return function () { timers.forEach(clearTimeout); };
  }

  /* ================= Glitch Reflex (combo + grade) ================= */
  function gGlitch(root) {
    root.appendChild(el("p", "verdict", t("pl.glitchHow")));
    var hud = el("div", "hud"); root.appendChild(hud);
    var tbar = el("div", "timebar"); tbar.innerHTML = "<i></i>"; root.appendChild(tbar);
    var grid = el("div", "ggrid"); root.appendChild(grid);
    var out = el("p", "tag"); root.appendChild(out);
    var start = NP.ib("button", "btn pri", t("ap.start"), "play"); root.appendChild(start);
    var timer = null, left = 30, score = 0, combo = 0, lastHit = 0, size = 4, pts = 0;
    function round() {
      grid.textContent = ""; size = Math.min(8, 4 + Math.floor(score / 4)); grid.style.gridTemplateColumns = "repeat(" + size + ",1fr)";
      var odd = Math.floor(Math.random() * size * size), hue = Math.floor(Math.random() * 360), diff = Math.max(5, 26 - score * 1.3);
      for (var i = 0; i < size * size; i++) {
        var b = el("button", "gcell"); b.type = "button"; b.style.background = "hsl(" + hue + " 60% " + (i === odd ? 48 + diff : 48) + "%)"; b.style.animationDelay = (i % size) * 0.02 + "s";
        (function (isOdd, node) { node.addEventListener("click", function (e) {
          if (!timer) return;
          if (isOdd) { var now = Date.now(); combo = now - lastHit < 1600 ? Math.min(5, combo + 1) : 1; lastHit = now; score++; pts += combo; SFX.play("glitch"); floatText(grid, "+" + combo + (combo > 1 ? " COMBO" : ""), "healf"); round(); }
          else { left = Math.max(0, left - 2); combo = 0; SFX.play("wrong"); shake(grid); }
          draw();
        }); })(i === odd, b);
        grid.appendChild(b);
      }
    }
    function grade(p) { return p >= 60 ? "S" : p >= 40 ? "A" : p >= 24 ? "B" : p >= 10 ? "C" : "D"; }
    function draw() { hud.textContent = t("pl.time") + " " + left + "s · " + t("pl.score") + " " + pts + (combo > 1 ? " · ×" + combo : "") + " · " + t("pl.best") + " " + (K.state().best.glitch || 0); tbar.querySelector("i").style.width = (left / 30 * 100) + "%"; }
    function end() { clearInterval(timer); timer = null; grid.textContent = ""; var nb = best("glitch", pts); var gr = el("div", "grade g" + grade(pts), grade(pts)); grid.appendChild(gr); SFX.play(pts >= 24 ? "win" : "lose"); reward("glitch", "glitch", pts * 1.5, out); if (nb && pts > 0) NP.toast(t("pl.newBest") + ": " + pts, "trophy"); start.hidden = false; draw(); }
    start.addEventListener("click", function () { score = 0; pts = 0; combo = 0; left = 30; start.hidden = true; out.textContent = ""; round(); draw(); timer = setInterval(function () { left--; draw(); if (left <= 0) end(); }, 1000); });
    draw();
    return function () { clearInterval(timer); };
  }

  /* ================= Loop Memory (tones) ================= */
  function gLoop(root) {
    root.appendChild(el("p", "verdict", t("pl.loopHow")));
    var hud = el("div", "hud"); root.appendChild(hud);
    var pad = el("div", "lpad"); root.appendChild(pad);
    var out = el("p", "tag"); root.appendChild(out);
    var start = NP.ib("button", "btn pri", t("ap.start"), "play"); root.appendChild(start);
    var COLS = [195, 140, 45, 320], btns = [], seq = [], pos = 0, busy = true, timers = [];
    COLS.forEach(function (h, i) {
      var b = el("button", "lbtn"); b.type = "button"; b.style.setProperty("--h", h); b.setAttribute("aria-label", "pad " + (i + 1));
      b.innerHTML = NP.icon(["glitch", "loop", "signal", "dreamer"][i]);
      b.addEventListener("click", function () { if (busy) return; flash(i, 200); if (i !== seq[pos]) return fail(); pos++; if (pos === seq.length) { busy = true; hud.textContent = t("pl.level") + " " + seq.length + " · OK"; SFX.play("correct", 0.15); timers.push(setTimeout(next, 800)); } });
      btns.push(b); pad.appendChild(b);
    });
    function flash(i, ms) { btns[i].classList.add("lit"); SFX.play("pad" + i); timers.push(setTimeout(function () { btns[i].classList.remove("lit"); }, ms)); }
    function next() {
      seq.push(Math.floor(Math.random() * 4)); pos = 0; busy = true; hud.textContent = t("pl.level") + " " + seq.length;
      var speed = Math.max(280, 650 - seq.length * 30);
      seq.forEach(function (v, k) { timers.push(setTimeout(function () { flash(v, speed * 0.7); }, 500 + k * speed)); });
      timers.push(setTimeout(function () { busy = false; }, 500 + seq.length * speed));
    }
    function fail() { busy = true; SFX.play("wrong"); shake(pad); var lvl = seq.length - 1; best("loop", lvl); hud.textContent = t("pl.score") + " " + lvl + " · " + t("pl.best") + " " + (K.state().best.loop || 0); reward("loop", "loop", lvl * 5, out); start.hidden = false; }
    start.addEventListener("click", function () { seq = []; out.textContent = ""; start.hidden = true; next(); });
    hud.textContent = t("pl.best") + " " + (K.state().best.loop || 0);
    return function () { timers.forEach(clearTimeout); };
  }

  /* ================= Signal Tuner (you hear it) ================= */
  function gSignal(root) {
    root.appendChild(el("p", "verdict", t("pl.signalHow")));
    var cv = el("canvas", "sigcv"); cv.width = 720; cv.height = 220; root.appendChild(cv);
    var sl = el("input"); sl.type = "range"; sl.min = 1; sl.max = 100; sl.value = 50; sl.className = "range"; sl.setAttribute("aria-label", "frequency"); root.appendChild(sl);
    var hud = el("div", "hud"); root.appendChild(hud);
    var out = el("p", "tag"); root.appendChild(out);
    var row = el("div", "row"); root.appendChild(row);
    var lock = NP.ib("button", "btn pri", t("pl.lock"), "check"); row.appendChild(lock);
    if (K.tier("signal") >= 2) {
      var s = K.state(), claim = NP.ib("button", "btn", t("pl.daily"), "bolt"); claim.disabled = s.claim === NP.today(); row.appendChild(claim);
      claim.addEventListener("click", function () { if (s.claim === NP.today()) return; s.claim = NP.today(); K.save(); K.addXp("signal", 10, "daily", true); SFX.play("xp"); claim.disabled = true; out.textContent = "+10 XP"; renderCollection(); });
    }
    var target = 0, round = 0, total = 0, raf = 0, ph = 0, x = cv.getContext("2d"), hm = null;
    function newTarget() { target = 5 + Math.floor(Math.random() * 90); round++; hud.textContent = t("pl.round") + " " + round + " / 5 · " + t("pl.score") + " " + total; }
    sl.addEventListener("pointerdown", function () { if (!hm) hm = SFX.hum(); });
    function drawW() {
      ph += 0.06; x.clearRect(0, 0, 720, 220);
      var f = +sl.value, diff = Math.abs(f - target), noise = Math.min(1, diff / 30);
      if (hm) hm.set(noise, 220 + f * 6);
      var g = x.createLinearGradient(0, 0, 720, 0); g.addColorStop(0, "rgba(58,160,232,0)"); g.addColorStop(.5, "hsla(" + (120 - noise * 120) + ",90%,60%,.18)"); g.addColorStop(1, "rgba(58,160,232,0)"); x.fillStyle = g; x.fillRect(0, 0, 720, 220);
      if (K.tier("signal") >= 3) { x.strokeStyle = "rgba(255,255,255,.14)"; x.lineWidth = 2; wave(target, 0); }
      x.shadowColor = "hsl(" + (120 - noise * 120) + " 90% 60%)"; x.shadowBlur = 14;
      x.strokeStyle = "hsl(" + (120 - noise * 120) + " 90% 62%)"; x.lineWidth = 3; wave(f, noise); x.shadowBlur = 0;
      raf = requestAnimationFrame(drawW);
    }
    function wave(f, noise) { x.beginPath(); for (var i = 0; i <= 720; i += 4) { var y = 110 + Math.sin(i * f / 900 + ph) * 60 + (Math.random() - 0.5) * noise * 90; if (i) x.lineTo(i, y); else x.moveTo(i, y); } x.stroke(); }
    lock.addEventListener("click", function () {
      var pts = Math.max(0, 20 - Math.abs(+sl.value - target)); total += pts; out.textContent = "+" + pts; SFX.play(pts >= 15 ? "correct" : pts >= 8 ? "xp" : "wrong");
      if (round >= 5) { best("signal", total); reward("signal", "signal", total / 2, out); hud.textContent = t("pl.score") + " " + total + " · " + t("pl.best") + " " + (K.state().best.signal || 0); round = 0; total = 0; newTarget(); round = 0; return; }
      newTarget();
    });
    newTarget(); drawW();
    return function () { cancelAnimationFrame(raf); if (hm) hm.stop(); };
  }

  /* ================= Reverse Word ================= */
  var WORDS = { en: ["awaken", "signal", "matrix", "glitch", "colour", "father", "script", "loop", "reality", "notice", "pattern", "mirror", "dream", "reverse", "conscious"], ar: ["استيقظ", "إشارة", "مصفوفة", "خلل", "لون", "الأب", "نص", "حلقة", "واقع", "لاحظ", "نمط", "مرآة", "حلم", "عكس", "وعي"] };
  function gReverse(root) {
    root.appendChild(el("p", "verdict", t("pl.reverseHow")));
    var show = el("div", "revword"); root.appendChild(show);
    var inp = el("input"); inp.type = "text"; inp.maxLength = 30; inp.setAttribute("aria-label", "answer"); inp.autocomplete = "off"; root.appendChild(inp);
    var hud = el("div", "hud"); root.appendChild(hud);
    var out = el("p", "tag"); root.appendChild(out);
    var row = el("div", "row"); root.appendChild(row);
    var go = NP.ib("button", "btn pri", t("pl.check"), "check"); row.appendChild(go);
    var lab = NP.ib("a", "btn", t("pl.toLab"), "backmask"); lab.href = "secrets.html#lab"; row.appendChild(lab);
    var list = WORDS[NP.lang] || WORDS.en, cur = "", n = 0, ok = 0;
    function nx() {
      cur = list[Math.floor(Math.random() * list.length)]; show.textContent = "";
      Array.from(cur).reverse().forEach(function (ch, i) { var sp = el("span", "", ch); sp.style.animationDelay = i * 0.04 + "s"; show.appendChild(sp); });
      inp.value = ""; n++; hud.textContent = t("pl.round") + " " + n + " / 8 · " + t("pl.score") + " " + ok; inp.focus();
    }
    function check() {
      if (inp.value.trim().toLowerCase() === cur) { ok++; out.innerHTML = NP.icon("check", "ok"); SFX.play("correct"); } else { out.innerHTML = NP.icon("close", "bad"); out.appendChild(document.createTextNode(cur)); SFX.play("wrong"); shake(show); }
      if (n >= 8) { best("reverse", ok); reward("reverse", "backmask", ok * 4, out); n = 0; ok = 0; }
      nx();
    }
    go.addEventListener("click", check); inp.addEventListener("keydown", function (e) { if (e.key === "Enter") check(); });
    nx();
  }

  /* ================= add-ons ================= */
  function aLore(root) {
    var tier = Math.max(K.tier("echo"), K.tier("child") >= 1 ? 4 : 0), L = CAT.lore[NP.lang] || CAT.lore.en;
    L.forEach(function (txt, i) {
      var c = el("div", "card lore" + (i < tier ? "" : " locked")); c.insertAdjacentHTML("afterbegin", NP.icon(i < tier ? "book" : "lock", "loreic"));
      c.appendChild(el("p", "", i < tier ? txt : "▒▒▒▒▒▒▒▒▒▒ " + t("cd.reachTier") + " " + (i + 1)));
      root.appendChild(c);
    });
  }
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
      s.journal.unshift({ d: NP.today(), x: v.slice(0, 1000) }); if (s.journal.length > 200) s.journal.length = 200; K.save(); ta.value = ""; draw(); SFX.play("correct");
      if (first && K.owns("dreamer")) { K.addXp("dreamer", 10, "journal", true); renderCollection(); }
    });
    root.appendChild(el("p", "small", t("pl.journalPriv")));
    draw();
  }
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
    if (tier >= 3) [["Matrix", 120], ["Rainbow", "rainbow"]].forEach(function (p) { var b = el("button", "btn", p[0]); b.type = "button"; b.addEventListener("click", function () { s.rain.hue = p[1]; K.save(); SFX.play("toggle"); }); row.appendChild(b); });
    var rs = NP.ib("button", "btn", t("pl.reset"), "loop"); rs.addEventListener("click", function () { s.rain = { speed: 1, hue: null }; K.save(); sp.value = 10; }); row.appendChild(rs);
  }

  /* ---------------- backup code: NPCME1.<base64 json>.<fnv checksum> ---------------- */
  function b64e(str) { return btoa(unescape(encodeURIComponent(str))); }
  function b64d(str) { return decodeURIComponent(escape(atob(str))); }
  function makeCode() {
    var s = K.state(), loop = NP.LS.get("npcme_loop", []);
    var data = { v: 1, own: s.own, eq: s.eq, best: s.best, duel: s.duel || 0, found: NP.found(), loop: Array.isArray(loop) ? loop.slice(-60) : [] };
    var body = b64e(JSON.stringify(data));
    return "NPCME1." + body + "." + NP.fnv(body).toString(36);
  }
  function readCode(code) {
    var m = /^NPCME1\.([A-Za-z0-9+/=]+)\.([a-z0-9]+)$/.exec(String(code).trim());
    if (!m || NP.fnv(m[1]).toString(36) !== m[2]) throw new Error("checksum");
    var d = JSON.parse(b64d(m[1])); if (!d || d.v !== 1 || typeof d.own !== "object") throw new Error("format");
    var own = {}, ids = CAT.cards.map(function (c) { return c.id; });
    Object.keys(d.own).forEach(function (k) { var x = +d.own[k]; if (ids.indexOf(k) !== -1 && isFinite(x) && x >= 0 && x <= 100000) own[k] = Math.floor(x); });
    if (!Object.prototype.hasOwnProperty.call(own, "dormant")) own.dormant = 0;
    var best = {}; Object.keys(d.best || {}).forEach(function (k) { var x = +d.best[k]; if (/^[a-z]{2,12}$/.test(k) && isFinite(x) && x >= 0 && x < 1e6) best[k] = Math.floor(x); });
    var found = (Array.isArray(d.found) ? d.found : []).filter(function (x) { return /^[1-7]$/.test(String(x)); }).map(String).filter(function (x, i, a) { return a.indexOf(x) === i; });
    var loop = (Array.isArray(d.loop) ? d.loop : []).filter(function (x) { return /^\d{4}-\d{2}-\d{2}$/.test(x); }).slice(-60);
    return { own: own, eq: own[d.eq] !== undefined ? d.eq : "dormant", best: best, duel: Math.max(0, Math.min(B.enemies.length, Math.floor(+d.duel || 0))), found: found, loop: loop };
  }
  (function () {
    var ta = $("#bkCode"), msg = $("#bkMsg"); if (!ta) return;
    $("#bkExport").addEventListener("click", function () { ta.value = makeCode(); ta.select(); msg.textContent = t("cd.bkMade"); SFX.play("xp"); });
    $("#bkCopy").addEventListener("click", function () { if (!ta.value) ta.value = makeCode(); if (navigator.clipboard) navigator.clipboard.writeText(ta.value).catch(function () {}); else { ta.select(); try { document.execCommand("copy"); } catch (e) {} } NP.toast(t("jn.copied"), "copy"); });
    $("#bkImport").addEventListener("click", function () {
      var r; try { r = readCode(ta.value); } catch (e) { msg.textContent = t("cd.bkBad"); SFX.play("wrong"); return; }
      if (!confirm(t("cd.bkConfirm"))) return;
      var s = K.state(); s.own = r.own; s.eq = r.eq; s.best = r.best; s.duel = r.duel; K.save();
      NP.setFound(r.found); NP.LS.set("npcme_loop", r.loop);
      msg.textContent = t("cd.bkDone"); SFX.play("tierup"); K.applyFx(); renderAll();
    });
  })();

  /* ---------------- wiring ---------------- */
  function renderAll() { renderShowcase(); renderCollection(); renderPack(); renderPlayHub(); }
  NP.onLang(renderAll);
  window.addEventListener("npcme:tierup", function (e) { SFX.play("tierup"); renderCollection(); renderShowcase(); });
  window.addEventListener("npcme:xp", function () { /* sound handled by reward() */ });
  var hb = $("#heroPack"); if (hb) hb.addEventListener("click", function () { $("#packStage").scrollIntoView({ behavior: NP.reduce ? "auto" : "smooth", block: "center" }); });
  var hd = $("#heroDuel"); if (hd) hd.addEventListener("click", function () { showPlay("duel"); });
  var h = (location.hash || "").replace("#play-", "");
  NP.init();
  if (h && h !== location.hash) showPlay(h);
})();
