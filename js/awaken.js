/* awaken.html — Daily Glitch (same code for everyone each day), The Journey, Spot the Script,
   NPC Passport and daily quests. Everything is stored in this browser only. */
(function () {
  "use strict";
  var NP = window.NPCME, $ = NP.$, t = NP.t, LS = NP.LS, A = window.NPCME_AWAKEN;
  var SFX = window.NPCME_SFX || { play: function () {} };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function today() { return NP.today(); }
  function dayNo() { return Math.max(1, Math.floor((Date.parse(today()) - Date.parse("2026-01-01")) / 86400000) + 1); }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var q = Math.imul(a ^ a >>> 15, 1 | a); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }; }
  function obj(k, d) { var v = LS.get(k, d); return v && typeof v === "object" ? v : d; }

  /* ================= Daily Glitch ================= */
  var SYM = [["eye", "#7df9ff"], ["loop", "#46d17a"], ["signal", "#3aa0e8"], ["dreamer", "#b66dff"], ["glitch", "#ff4fd8"], ["star", "#ffd24a"]];
  function secretFor(date) { var r = mulberry(NP.fnv("npcme-glitch-" + date)); return [0, 0, 0, 0].map(function () { return Math.floor(r() * SYM.length); }); }
  function score(guess, sec) {
    var res = [0, 0, 0, 0], left = {};
    for (var i = 0; i < 4; i++) { if (guess[i] === sec[i]) res[i] = 2; else left[sec[i]] = (left[sec[i]] || 0) + 1; }
    for (var j = 0; j < 4; j++) if (res[j] !== 2 && left[guess[j]] > 0) { res[j] = 1; left[guess[j]]--; }
    return res;
  }
  function daily() { var d = obj("npcme_daily", {}); if (d.date !== today()) d = { date: today(), g: [], done: null, streak: d.streak || 0, solved: d.solved || 0, lastWin: d.lastWin || "" }; return d; }
  function liveStreak(d) { var gap = (Date.parse(today()) - Date.parse(d.lastWin || "2000-01-01")) / 86400000; return gap <= 1 ? d.streak : 0; }
  var cur = [];
  function renderDaily() {
    var box = $("#dgBox"), d = daily(), sec = secretFor(today()); box.textContent = "";
    var head = el("div", "dg-head");
    head.appendChild(el("span", "tag", t("dg.no") + " #" + dayNo()));
    head.appendChild(NP.ib("span", "tag", t("dg.streak") + " " + liveStreak(d), "flame"));
    head.appendChild(NP.ib("span", "tag", t("dg.solved") + " " + d.solved, "check"));
    box.appendChild(head);
    var board = el("div", "dg-board"); board.setAttribute("dir", "ltr");
    for (var r = 0; r < 6; r++) {
      var row = el("div", "dg-row"), g = d.g[r], sc = g ? score(g, sec) : null, pend = !g && r === d.g.length && !d.done;
      for (var c = 0; c < 4; c++) {
        var cell = el("div", "dg-cell" + (sc ? " s" + sc[c] : "")), v = g ? g[c] : pend ? cur[c] : undefined;
        if (v !== undefined) { cell.innerHTML = NP.icon(SYM[v][0]); cell.style.color = SYM[v][1]; }
        if (sc) cell.style.animationDelay = c * 0.12 + "s";
        row.appendChild(cell);
      }
      board.appendChild(row);
    }
    box.appendChild(board);
    if (!d.done) {
      var pad = el("div", "dg-pad"); pad.setAttribute("dir", "ltr");
      SYM.forEach(function (s, i) {
        var b = NP.ib("button", "dg-key", "", s[0]); b.style.color = s[1]; b.setAttribute("aria-label", s[0]);
        b.addEventListener("click", function () { if (cur.length < 4) { cur.push(i); SFX.play("click"); renderDaily(); } });
        pad.appendChild(b);
      });
      box.appendChild(pad);
      var row2 = el("div", "row center");
      var del = NP.ib("button", "btn", t("dg.clear"), "close"); del.addEventListener("click", function () { cur.pop(); renderDaily(); }); row2.appendChild(del);
      var go = NP.ib("button", "btn pri", t("dg.submit"), "signal"); go.disabled = cur.length !== 4;
      go.addEventListener("click", function () {
        var dd = daily(), res = score(cur, sec); dd.g.push(cur.slice()); cur = [];
        var won = res.every(function (x) { return x === 2; });
        if (won) { dd.done = "win"; dd.streak = liveStreak(dd) + 1; dd.solved++; dd.lastWin = today(); SFX.play("win"); if (window.confetti && !NP.reduce) window.confetti({ particleCount: 150, spread: 90, origin: { y: .6 } }); }
        else if (dd.g.length >= 6) { dd.done = "lose"; dd.streak = 0; SFX.play("lose"); }
        else SFX.play("flip");
        LS.set("npcme_daily", dd);
        if (dd.done && NP.cards) NP.cards.gameXp("daily", NP.cards.state().eq, won ? 30 : 5);
        renderDaily(); renderQuests(); renderPass();
      });
      row2.appendChild(go); box.appendChild(row2);
    } else {
      box.appendChild(el("p", "dg-result " + d.done, t(d.done === "win" ? "dg.win" : "dg.lose")));
      var text = "NPCme Daily Glitch #" + dayNo() + " " + (d.done === "win" ? d.g.length : "X") + "/6\n" +
        d.g.map(function (g) { return score(g, sec).map(function (x) { return x === 2 ? "🟩" : x === 1 ? "🟨" : "⬛"; }).join(""); }).join("\n") +
        "\n" + location.origin + location.pathname.replace(/[^/]*$/, "") + "awaken.html #NPCme";
      var pre = el("pre", "dg-share", text); pre.setAttribute("dir", "ltr"); box.appendChild(pre);
      var row3 = el("div", "row center");
      var cp = NP.ib("button", "btn pri", t("dg.share"), "copy");
      cp.addEventListener("click", function () { if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { NP.toast(t("dg.copied"), "check"); }, function () {}); });
      var x = NP.ib("a", "btn", t("dg.shareX"), "share"); x.target = "_blank"; x.rel = "noopener noreferrer"; x.href = "https://x.com/intent/tweet?text=" + encodeURIComponent(text);
      row3.appendChild(cp); row3.appendChild(x); box.appendChild(row3);
      var h = Math.ceil((Date.parse(today()) + 86400000 - Date.now()) / 3600000);
      box.appendChild(el("p", "tag center", t("dg.next") + " " + Math.max(1, h) + "h"));
    }
  }

  /* ================= The Journey ================= */
  var step = -1, tally = {}, raf = 0, typer = 0;
  function drawScene(now) {
    var cv = $("#stCv"); if (!cv) return; var x = cv.getContext("2d"), W = cv.width, H = cv.height;
    var tt = NP.reduce ? 0 : now / 1000, k = Math.max(0, step) / A.story.length, vx = W / 2 + Math.sin(tt * .4) * 20, vy = H * .46;
    var g = x.createRadialGradient(vx, vy, 10, vx, vy, W * .7); g.addColorStop(0, "hsl(" + (200 + k * 60) + " " + (k * 90) + "% " + (22 + k * 30) + "%)"); g.addColorStop(1, "#040507"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (var i = 0; i < 12; i++) {                     // corridor frames rushing toward the viewer
      var z = ((i + tt * .7) % 12) / 12, s = Math.pow(z, 2.4) * 1.6 + .04;
      x.strokeStyle = "hsla(" + (190 + i * 14 * k) + "," + (25 + k * 70) + "%,65%," + (z * .55) + ")"; x.lineWidth = 1 + z * 3;
      x.strokeRect(vx - W * s / 2, vy - H * s / 2, W * s, H * s);
    }
    x.strokeStyle = "rgba(255,255,255,.08)"; x.lineWidth = 1;
    [[0, 0], [W, 0], [0, H], [W, H], [W * .25, H], [W * .75, H]].forEach(function (p) { x.beginPath(); x.moveTo(vx, vy); x.lineTo(p[0], p[1]); x.stroke(); });
    var bob = Math.sin(tt * 2) * 3, py = H * .86 + bob;   // the child, walking
    x.fillStyle = "#050608"; x.beginPath(); x.ellipse(W / 2, H * .93, 54, 9, 0, 0, 7); x.fill();
    x.fillStyle = "hsl(210 " + (20 + k * 70) + "% " + (28 + k * 26) + "%)"; x.beginPath(); x.moveTo(W / 2 - 34, py + 18); x.quadraticCurveTo(W / 2 - 30, py - 36, W / 2, py - 38); x.quadraticCurveTo(W / 2 + 30, py - 36, W / 2 + 34, py + 18); x.fill();
    x.fillStyle = "#a8a8a8"; x.strokeStyle = "#141414"; x.lineWidth = 3; x.beginPath(); x.ellipse(W / 2, py - 58, 19, 23, 0, 0, 7); x.fill(); x.stroke();
    if (k > .4) { x.save(); x.globalCompositeOperation = "lighter"; var a = x.createRadialGradient(W / 2, py - 40, 4, W / 2, py - 40, 90); a.addColorStop(0, "rgba(125,249,255," + (k * .45) + ")"); a.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = a; x.fillRect(W / 2 - 90, py - 130, 180, 180); x.restore(); }
    if (!NP.reduce) raf = requestAnimationFrame(drawScene);
  }
  function type(node, text) { clearInterval(typer); if (NP.reduce) { node.textContent = text; return; } var i = 0; node.textContent = ""; typer = setInterval(function () { i += 2; node.textContent = text.slice(0, i); if (i >= text.length) clearInterval(typer); }, 24); }
  function renderStory() {
    var box = $("#stBox"), saved = obj("npcme_journey", null); box.textContent = "";
    cancelAnimationFrame(raf);
    var cv = el("canvas", "st-cv"); cv.id = "stCv"; cv.width = 960; cv.height = 420; cv.setAttribute("aria-hidden", "true"); box.appendChild(cv);
    var body = el("div", "st-body"); box.appendChild(body);
    if (step < 0) {
      if (saved && A.types[saved.type]) result(body, saved.type, true);
      else body.appendChild(el("p", "verdict", t("st.how")));
      var b = NP.ib("button", "btn pri", saved ? t("st.again") : t("st.start"), "play"); b.addEventListener("click", function () { step = 0; tally = { o: 0, b: 0, r: 0, g: 0 }; SFX.play("whoosh"); renderStory(); }); body.appendChild(b);
    } else if (step < A.story.length) {
      var s = A.story[step];
      body.appendChild(el("div", "tag", t("st.step") + " " + (step + 1) + " / " + A.story.length));
      var p = el("p", "st-text"); body.appendChild(p); type(p, s[NP.lang] || s.en);
      var opts = el("div", "opts");
      s.c.forEach(function (c) { var o = el("button", "opt", NP.lang === "ar" ? c[2] : c[1]); o.type = "button"; o.addEventListener("click", function () { tally[c[0]]++; step++; SFX.play("flip"); if (step === A.story.length) finish(); else renderStory(); }); opts.appendChild(o); });
      body.appendChild(opts);
    }
    raf = requestAnimationFrame(drawScene);
  }
  function finish() {
    var best = Object.keys(tally).sort(function (a, b) { return tally[b] - tally[a]; })[0];
    LS.set("npcme_journey", { type: best, date: today() }); step = -1; SFX.play("legendary");
    if (NP.cards) NP.cards.gameXp("journey", NP.cards.state().eq, 20);
    renderStory(); renderQuests(); renderPass();
  }
  function result(body, k, withShare) {
    var ty = A.types[k], v = ty[NP.lang] || ty.en;
    body.appendChild(el("div", "tag", t("st.you")));
    var h = el("h3", "st-type", v[0]); h.style.color = ty.c; body.appendChild(h);
    body.appendChild(el("p", "", v[1]));
    if (withShare) { var a = NP.ib("a", "btn", t("st.share"), "share"); a.target = "_blank"; a.rel = "noopener noreferrer"; a.href = NP.shareX("I woke up as " + ty.en[0] + " in the $NPCme Journey. What are you?"); body.appendChild(a); }
  }

  /* ================= Spot the Script ================= */
  var KINDS = ["fomo", "promise", "authority", "herd", "enemy", "honest"], deck = [], si = -1, hits = 0, answered = null;
  function renderScript() {
    var box = $("#ssBox"); box.textContent = "";
    var st = obj("npcme_script", { best: 0 });
    if (si < 0) {
      box.appendChild(el("p", "verdict", t("ss.how")));
      box.appendChild(el("div", "tag", t("ss.best") + " " + (st.best || 0) + " / 6"));
      var b = NP.ib("button", "btn pri", t("ss.start"), "shield");
      b.addEventListener("click", function () { deck = A.script.slice().sort(function () { return Math.random() - .5; }).slice(0, 6); si = 0; hits = 0; answered = null; renderScript(); });
      box.appendChild(b); return;
    }
    if (si >= deck.length) {
      box.appendChild(el("div", "tag", t("ss.done")));
      box.appendChild(el("div", "score", hits + " / 6"));
      var again = NP.ib("button", "btn pri", t("st.again"), "loop"); again.addEventListener("click", function () { si = -1; renderScript(); }); box.appendChild(again); return;
    }
    var m = deck[si];
    box.appendChild(el("div", "tag", (si + 1) + " / 6 · " + t("ss.score") + " " + hits));
    box.appendChild(el("blockquote", "ss-msg", m[NP.lang] || m.en));
    var grid = el("div", "ss-grid");
    KINDS.forEach(function (k) {
      var o = el("button", "opt" + (answered ? (k === m.k ? " right" : k === answered ? " wrong" : "") : ""), t("ss." + k)); o.type = "button"; o.disabled = !!answered;
      o.addEventListener("click", function () { answered = k; if (k === m.k) { hits++; SFX.play("correct"); } else SFX.play("wrong"); renderScript(); });
      grid.appendChild(o);
    });
    box.appendChild(grid);
    if (answered) {
      box.appendChild(el("p", "ss-why " + (answered === m.k ? "ok" : "bad"), t(answered === m.k ? "ss.right" : "ss.wrong") + " " + m.why[NP.lang === "ar" ? 1 : 0]));
      var nx = NP.ib("button", "btn pri", t("ss.next"), "arrow");
      nx.addEventListener("click", function () {
        si++; answered = null;
        if (si >= deck.length) { var s = obj("npcme_script", { best: 0 }); s.best = Math.max(s.best || 0, hits); s.date = today(); LS.set("npcme_script", s); if (NP.cards) NP.cards.gameXp("script", NP.cards.state().eq, hits * 4); renderQuests(); renderPass(); }
        renderScript();
      });
      box.appendChild(nx);
    }
  }

  /* ================= progress, quests, passport ================= */
  function progress() {
    var cs = NP.cards ? NP.cards.state() : { own: {} }, clash = obj("npcme_clash", {}), d = daily(), j = obj("npcme_journey", null), s = obj("npcme_script", {});
    var cards = Object.keys(cs.own || {}).length, p = { glitches: NP.found().length, cards: cards, wins: clash.wins || 0, solved: d.solved || 0, streak: liveStreak(d), journey: j && A.types[j.type] ? j.type : null, script: s.best || 0 };
    p.points = p.glitches * 5 + p.cards * 6 + Math.min(p.wins, 20) * 3 + Math.min(p.solved, 30) * 4 + (p.journey ? 10 : 0) + p.script * 3;
    p.rank = p.points >= 180 ? 4 : p.points >= 110 ? 3 : p.points >= 60 ? 2 : p.points >= 20 ? 1 : 0;
    return p;
  }
  function renderQuests() {
    var box = $("#quests"); box.textContent = "";
    var cs = NP.cards ? NP.cards.state() : {}, loop = LS.get("npcme_loop", []), clash = obj("npcme_clash", {}), j = obj("npcme_journey", {}), s = obj("npcme_script", {});
    var all = [["daily", !!daily().done, "#daily", "glitch"], ["story", j.date === today(), "#story", "book"], ["script", s.date === today(), "#script", "shield"],
      ["loop", Array.isArray(loop) && loop.indexOf(today()) !== -1, "apps.html#loop", "loop"], ["pack", cs.draw === today(), "cards.html", "gift"], ["clash", clash.lastWin === today(), "game.html", "swords"]];
    var r = mulberry(NP.fnv("quests" + today())), pool = all.slice(1).sort(function () { return r() - .5; }).slice(0, 2), list = [all[0]].concat(pool), done = 0;
    list.forEach(function (q) { var a = el("a", "quest" + (q[1] ? " done" : "")); a.href = q[2]; a.innerHTML = NP.icon(q[1] ? "check" : q[3]); a.appendChild(el("span", "", t("aw.q." + q[0]))); box.appendChild(a); if (q[1]) done++; });
    $("#qCount").textContent = done + " / " + list.length;
    var bar = $("#qBar"); bar.style.width = (done / list.length * 100) + "%";
    $("#qAll").textContent = done === list.length ? t("aw.q.all") : "";
  }
  function drawPass() {
    var cv = $("#ppCv"), x = cv.getContext("2d"), p = progress(), W = cv.width, H = cv.height, name = ($("#ppName").value || "NPC #" + (NP.fnv(String(LS.get("npcme_pid", 0))) % 9999)).slice(0, 24);
    var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#0d2238"); g.addColorStop(.55, "#0a0b10"); g.addColorStop(1, "#1d0f2a"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.lineWidth = 1; x.strokeStyle = "rgba(125,249,255,.07)"; for (var i = 0; i <= W; i += 45) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); } for (var j = 0; j <= H; j += 45) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
    x.strokeStyle = "#7df9ff"; x.lineWidth = 6; x.strokeRect(36, 36, W - 72, H - 72); x.lineWidth = 1;
    x.textAlign = "center"; x.fillStyle = "#7df9ff"; x.font = "700 34px Orbitron, Space Grotesk, sans-serif"; x.fillText("NPCme PASSPORT", W / 2, 130);
    x.fillStyle = "#fff"; x.font = "900 92px Orbitron, Space Grotesk, sans-serif"; x.fillText(t("pp.rank" + p.rank).toUpperCase(), W / 2, 760, W - 140);
    x.font = "700 44px Space Grotesk, sans-serif"; x.fillStyle = "#ffd24a"; x.fillText(name, W / 2, 830, W - 140);
    var rows = [["GLITCHES", p.glitches + "/7"], ["NPC CARDS", p.cards + "/9"], ["CLASH WINS", String(p.wins)], ["DAILY GLITCH", String(p.solved)], ["SCRIPT", p.script + "/6"], ["PATH", p.journey ? A.types[p.journey].en[0].replace("The ", "") : "?"]];
    rows.forEach(function (r, k) { var cx = 90 + (k % 2) * 465, cy = 900 + Math.floor(k / 2) * 110; x.fillStyle = "rgba(255,255,255,.05)"; x.fillRect(cx, cy, 435, 92); x.textAlign = "left"; x.fillStyle = "#9aa1ad"; x.font = "500 22px JetBrains Mono, monospace"; x.fillText(r[0].toUpperCase(), cx + 22, cy + 36, 390); x.fillStyle = "#fff"; x.font = "700 36px Space Grotesk, sans-serif"; x.fillText(r[1], cx + 22, cy + 76, 390); });
    x.textAlign = "center"; x.fillStyle = "#8d9199"; x.font = "500 24px JetBrains Mono, monospace"; x.fillText("WAKE UP · " + today(), W / 2, H - 68);
    var img = new Image(); img.onload = function () { x.save(); x.beginPath(); x.arc(W / 2, 420, 232, 0, 7); x.clip(); x.drawImage(img, W / 2 - 232, 188, 464, 464); x.restore(); x.strokeStyle = "#fff"; x.lineWidth = 10; x.beginPath(); x.arc(W / 2, 420, 236, 0, 7); x.stroke(); };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(window.npcmeMascot(p.rank >= 2, "pp", false).replace("<svg ", '<svg width="464" height="464" '));
  }
  function renderPass() {
    var p = progress(); drawPass();
    $("#ppShare").href = NP.shareX("My $NPCme Passport rank: " + ["Sleeper", "Noticer", "Glitcher", "Lucid", "Awakened"][p.rank] + " (" + p.points + " pts). Wake up.");
  }
  if (!LS.get("npcme_pid", 0)) LS.set("npcme_pid", Math.floor(Math.random() * 1e9) + 1);
  $("#ppName").value = String(LS.get("npcme_name", ""));
  $("#ppName").addEventListener("input", function () { LS.set("npcme_name", this.value.slice(0, 24)); drawPass(); });
  $("#ppDl").addEventListener("click", function () { NP.download($("#ppCv"), "npcme-passport.png"); });
  $("#ppPic").addEventListener("click", function () { NP.share({ text: "My $NPCme Passport", url: NP.abs("awaken.html"), canvas: $("#ppCv"), name: "npcme-passport.png" }); });

  NP.onLang(function () { renderDaily(); renderStory(); renderScript(); renderQuests(); renderPass(); });
  NP.init();
})();
