(function () {
  "use strict";
  var NP = window.NPCME, C = NP.C, $ = NP.$, $$ = NP.$$, LS = NP.LS, t = NP.t, toast = NP.toast, reduce = NP.reduce;
  var download = NP.download, real = NP.real, safeUrl = NP.safeUrl, setLink = NP.setLink, fnv = NP.fnv;

  // glitch #7 lives in the shared footer
  (function () { var c = $("footer.site .copy"); if (c) { var b = document.createElement("button"); b.className = "spot"; b.setAttribute("data-spot", "7"); b.setAttribute("aria-label", "glitch"); b.style.cssText = "position:relative;display:inline-block;margin-inline-end:8px"; b.textContent = "\u2592"; c.insertBefore(b, c.firstChild); } })();

  function burst(x, y) {
    if (reduce) return;
    for (var i = 0; i < 16; i++) {
      var p = document.createElement("i"); p.className = "burst";
      p.style.left = x + "px"; p.style.top = y + "px"; p.style.background = "hsl(" + Math.floor(Math.random() * 360) + " 90% 60%)";
      document.body.appendChild(p);
      var a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 70;
      var an = p.animate([{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: "translate(" + Math.cos(a) * d + "px," + Math.sin(a) * d + "px) scale(0)", opacity: 0 }], { duration: 700, easing: "ease-out" });
      an.onfinish = (function (n) { return function () { n.remove(); }; })(p);
    }
  }

  /* ---------- config links ---------- */
  setLink($("#ctaTg"), C.TELEGRAM_URL); setLink($("#ctaX"), C.X_URL);
  setLink($("#fatherX"), C.FATHER_X); setLink($("#fatherTg"), C.FATHER_TG);
  setLink($("#buyLink"), C.BUY_URL); setLink($("#chartLink"), C.CHART_URL); setLink($("#expLink"), C.EXPLORER_URL);
  function setBuy() {
    $("#chainVal").textContent = real(C.CHAIN) ? C.CHAIN : t("buy.soon");
    $("#caVal").textContent = real(C.CONTRACT_ADDRESS) ? C.CONTRACT_ADDRESS : t("buy.soon");
  }
  $("#caCopy").addEventListener("click", function () {
    if (!real(C.CONTRACT_ADDRESS)) { toast(t("buy.soon")); return; }
    var done = function () { toast(t("buy.copied")); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(C.CONTRACT_ADDRESS).then(done, done);
    else { var ta = document.createElement("textarea"); ta.value = C.CONTRACT_ADDRESS; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (e) {} ta.remove(); done(); }
  });

  /* ---------- mascots ---------- */
  $("#heroMascot").innerHTML = window.npcmeMascot(true, "hero", true);
  $("#pairFather").innerHTML = window.npcmeMascot(false, "father", false, { father: true }) + "<div>$NPC</div>";
  $("#pairSon").innerHTML = window.npcmeMascot(true, "son", false) + "<div>$NPCme</div>";

  /* ---------- awareness / glitch hunt ---------- */
  var found = NP.found();
  var TOTAL = NP.TOTAL;
  function buildLore() {
    var ul = $("#lore"); ul.textContent = "";
    for (var i = 1; i <= TOTAL; i++) {
      var li = document.createElement("li"); li.className = found.length >= i ? "on" : "";
      li.textContent = found.length >= i ? t("lore" + i) : "▒▒▒▒▒▒▒▒▒▒▒▒ " + i + "/" + TOTAL;
      ul.appendChild(li);
    }
    var lv = $("#levels"); lv.textContent = "";
    for (var j = 0; j <= TOTAL; j++) { var s = document.createElement("span"); if (found.length >= j && j > 0) s.className = "on"; lv.appendChild(s); }
  }
  function renderAwareness() {
    var n = found.length;
    NP.renderAw();
    $("#foundN").textContent = n;
    $("#lvlName").textContent = t("lvl" + n);
    $$(".spot").forEach(function (b) { b.classList.toggle("found", found.indexOf(b.getAttribute("data-spot")) !== -1); });
    $$("#levels span").forEach(function (s, i) { s.className = (i > 0 && i <= n) ? "on" : ""; });
    $$("#lore li").forEach(function (li, i) { li.className = i < n ? "on" : ""; if (i < n) li.textContent = t("lore" + (i + 1)); });
  }
  $$(".spot").forEach(function (b) {
    b.addEventListener("click", function (e) {
      var id = b.getAttribute("data-spot");
      if (found.indexOf(id) !== -1) return;
      found.push(id); NP.setFound(found);
      var r = b.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2);
      renderAwareness();
      toast(found.length === TOTAL ? t("game.done") : t("lore" + found.length));
      if (NP.cards) NP.cards.onEvent("glitch");
    });
  });
  $("#resetBtn").addEventListener("click", function () { found.length = 0; NP.setFound(found); renderAwareness(); });

  /* ---------- NPC script detector ---------- */
  var CLICHES = ["at the end of the day", "to be honest", "it is what it is", "just saying", "no offense", "you know", "good morning", "have a nice day", "how are you", "fine thank you", "same as always", "nothing new", "work eat sleep", "trust the plan", "everyone knows", "they say", "i heard", "thanks for your", "hope you are well", "as per my last", "circle back", "kindly", "كالعادة", "لا جديد", "نفس الشيء", "الجميع يعرف", "يقولون", "كما تعلم"];
  function scoreText(txt) {
    var low = txt.toLowerCase(), words = low.split(/[\s,.!?;:،؛؟]+/).filter(Boolean);
    var hits = 0; CLICHES.forEach(function (c) { if (low.indexOf(c) !== -1) hits++; });
    var uniq = {}; words.forEach(function (w) { uniq[w] = 1; });
    var rep = words.length >= 6 ? 1 - Object.keys(uniq).length / words.length : 0;
    var sents = txt.split(/[.!?؟\n]+/).filter(function (s) { return s.trim(); });
    var avg = sents.length ? words.length / sents.length : words.length;
    var short = avg < 5 ? 12 : 0;
    var caps = (txt.match(/[A-Z]{4,}/g) || []).length * 3;
    return Math.max(0, Math.min(100, Math.round(hits * 14 + rep * 70 + short + caps)));
  }
  var lastScore = 0;
  $("#detBtn").addEventListener("click", function () {
    var txt = $("#detIn").value.trim();
    if (!txt) { toast(t("det.empty")); return; }
    lastScore = scoreText(txt);
    $("#detOut").hidden = false; $("#detScore").textContent = lastScore;
    $("#detVerdict").textContent = t(lastScore < 25 ? "det.v0" : lastScore < 50 ? "det.v1" : lastScore < 75 ? "det.v2" : "det.v3");
    var msg = "I scored " + lastScore + "% NPC on the $NPCme script detector. Wake up.";
    $("#detShare").href = "https://x.com/intent/tweet?text=" + encodeURIComponent(msg) + "&url=" + encodeURIComponent(location.href.split("#")[0]);
  });
  $("#detDl").addEventListener("click", function () {
    var c = document.createElement("canvas"); c.width = c.height = 1080; var x = c.getContext("2d");
    x.fillStyle = "#0a0a0b"; x.fillRect(0, 0, 1080, 1080);
    var g = x.createLinearGradient(0, 0, 1080, 1080); g.addColorStop(0, "#3aa0e8"); g.addColorStop(1, lastScore > 50 ? "#777" : "#e83ad0");
    x.strokeStyle = g; x.lineWidth = 14; x.strokeRect(40, 40, 1000, 1000);
    x.fillStyle = "#fff"; x.textAlign = "center"; x.font = "bold 70px Impact, Arial Narrow, sans-serif"; x.fillText("$NPCme SCRIPT DETECTOR", 540, 190);
    x.font = "bold 360px Impact, Arial Narrow, sans-serif"; x.fillStyle = g; x.fillText(lastScore + "%", 540, 600);
    x.fillStyle = "#fff"; x.font = "bold 90px Impact, Arial Narrow, sans-serif"; x.fillText("NPC", 540, 720);
    x.fillStyle = "#8d9199"; x.font = "34px system-ui, sans-serif"; x.fillText("Find the glitches. Break the loop.", 540, 920);
    download(c, "npcme-script-score.png");
  });

  /* ---------- PFP maker ---------- */
  var pfp = $("#pfp"), pctx = pfp.getContext("2d"), pImg = null, pMode = "awake";
  function drawPfp() {
    var S = 800, R = 340;
    pctx.clearRect(0, 0, S, S);
    pctx.fillStyle = "#fff"; pctx.beginPath(); pctx.arc(S / 2, S / 2, 390, 0, Math.PI * 2); pctx.fill();
    pctx.save(); pctx.beginPath(); pctx.arc(S / 2, S / 2, R, 0, Math.PI * 2); pctx.clip();
    pctx.fillStyle = "#3aa0e8"; pctx.fillRect(0, 0, S, S);
    if (pImg) {
      var w = pImg.naturalWidth || pImg.width, h = pImg.naturalHeight || pImg.height, sc = Math.max(2 * R / w, 2 * R / h);
      pctx.drawImage(pImg, S / 2 - w * sc / 2, S / 2 - h * sc / 2, w * sc, h * sc);
    }
    pctx.restore();
    finishPfp();
  }
  function finishPfp() {
    var S = 800, R = 340;
    try {
      var d = pctx.getImageData(S / 2 - R, S / 2 - R, 2 * R, 2 * R), p = d.data;
      for (var i = 0; i < p.length; i += 4) {
        var y = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
        if (pMode === "grey") { p[i] = p[i + 1] = p[i + 2] = y * 0.9; }
        else { p[i] = Math.min(255, y + (p[i] - y) * 1.45); p[i + 1] = Math.min(255, y + (p[i + 1] - y) * 1.45); p[i + 2] = Math.min(255, y + (p[i + 2] - y) * 1.45); }
      }
      pctx.putImageData(d, S / 2 - R, S / 2 - R);
    } catch (e) { /* tainted canvas: leave unfiltered */ }
    // re-trim to circle (putImageData writes the square)
    pctx.save(); pctx.globalCompositeOperation = "destination-in"; pctx.beginPath(); pctx.arc(S / 2, S / 2, 390, 0, Math.PI * 2); pctx.fill(); pctx.restore();
    // ring text
    pctx.save(); pctx.translate(S / 2, S / 2); pctx.fillStyle = "#111"; pctx.font = "bold 44px Impact, Arial Narrow, sans-serif"; pctx.textAlign = "center"; pctx.textBaseline = "middle";
    var txt = "I SUPPORT THE CURRENT COIN · ", full = txt + txt, step = (Math.PI * 2) / full.length * 1.0;
    for (var k = 0; k < full.length; k++) { pctx.save(); pctx.rotate(-Math.PI / 2 + k * step); pctx.translate(0, -365); pctx.fillText(full[k], 0, 0); pctx.restore(); }
    pctx.restore();
  }
  function drawDefault() {
    var img = new Image();
    img.onload = function () { pImg = img; drawPfp(); };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(window.npcmeMascot(pMode === "awake", "pf", false).replace("<svg ", '<svg width="600" height="600" '));
  }
  var useDefault = true;
  function setMode(m) { pMode = m; $("#pfpGrey").classList.toggle("on", m === "grey"); $("#pfpAwake").classList.toggle("on", m === "awake"); if (useDefault) drawDefault(); else drawPfp(); }
  $("#pfpGrey").addEventListener("click", function () { setMode("grey"); });
  $("#pfpAwake").addEventListener("click", function () { setMode("awake"); });
  $("#pfpFile").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0]; if (!f || !/^image\//.test(f.type)) return;
    var url = URL.createObjectURL(f), img = new Image();
    img.onload = function () { pImg = img; useDefault = false; drawPfp(); URL.revokeObjectURL(url); };
    img.src = url;
  });
  $("#pfpDl").addEventListener("click", function () { download(pfp, "npcme-pfp.png"); });

  /* ---------- Support wall ---------- */
  var CATS = ["idea", "design", "dev", "donation", "raid"];
  var SAMPLES = [
    { id: "s1", art: "stickers", handle: "@sample_designer", cat: "design", text: "Sample: alternate mascot poses for stickers.", votes: 12, sample: true },
    { id: "s2", art: "dashboard", handle: "@sample_dev", cat: "dev", text: "Sample: open-source holder dashboard.", votes: 9, sample: true },
    { id: "s3", art: "quiz", handle: "@sample_idea", cat: "idea", text: "Sample: weekly awakening quiz with community-voted questions.", votes: 15, sample: true },
    { id: "s4", art: "raid", handle: "@sample_raid", cat: "raid", text: "Sample: coordinated thread raid, 40 members joined.", votes: 6, sample: true },
    { id: "s5", art: "prints", handle: "@sample_donor", cat: "donation", text: "Sample: donation of artwork prints for the community.", votes: 8, sample: true }
  ];
  var mine = LS.get("npcme_posts", []); if (!Array.isArray(mine)) mine = [];
  var votes = LS.get("npcme_votes", {}); if (!votes || typeof votes !== "object") votes = {};
  var filter = "all";
  var HUES = { idea: 48, design: 300, dev: 160, donation: 20, raid: 0 };
  var CICON = { all: "sparkle", idea: "bolt", design: "pen", dev: "code", donation: "heart", raid: "shield" };
  /* Placeholder art for posts without a screenshot: gradient + grid + category icon (pure SVG). */
  function glyphSvg(cat) {
    var h = HUES[cat] || 200, ic = window.NPCME_ICON_RAW(CICON[cat] || "sparkle"), col = "hsl(" + h + ",90%,72%)";
    var grid = ""; for (var x = 0; x <= 320; x += 20) grid += '<path d="M' + x + ' 0V200"/>'; for (var y = 0; y <= 200; y += 20) grid += '<path d="M0 ' + y + 'H320"/>';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(' + h + ',70%,22%)"/><stop offset="1" stop-color="#0b0c0e"/></linearGradient><radialGradient id="r"><stop offset="0" stop-color="' + col + '" stop-opacity=".35"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="320" height="200" fill="url(#g)"/><g stroke="#fff" stroke-opacity=".05">' + grid + '</g><circle cx="160" cy="100" r="80" fill="url(#r)"/>' +
      '<circle cx="160" cy="100" r="38" fill="#000" fill-opacity=".35" stroke="' + col + '" stroke-opacity=".6"/>' +
      '<g transform="translate(136 76) scale(2)" ' + (ic.fill ? 'fill="' + col + '"' : 'fill="none" stroke="' + col + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"') + '>' + ic.body.replace(/currentColor/g, col) + "</g></svg>";
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  function artFor(p) { return p.art && window.NPCME_ART_URL ? window.NPCME_ART_URL(p.art) : glyphSvg(p.cat); }
  function allPosts() { return mine.concat(SAMPLES); }
  function buildChips() {
    var box = $("#chips"); box.textContent = "";
    ["all"].concat(CATS).forEach(function (c) {
      var b = document.createElement("button"); b.type = "button"; b.className = "chip has-ic" + (filter === c ? " on" : ""); b.innerHTML = NP.icon(CICON[c]); b.appendChild(document.createTextNode(t("cat." + c)));
      b.addEventListener("click", function () { filter = c; buildChips(); renderWall(); }); box.appendChild(b);
    });
  }
  function fillCatSelect() {
    var s = $("#fCat"), cur = s.value; s.textContent = "";
    CATS.forEach(function (c) { var o = document.createElement("option"); o.value = c; o.textContent = t("cat." + c); s.appendChild(o); });
    if (cur) s.value = cur;
  }
  function card(p) {
    var art = document.createElement("article"); art.className = "post";
    var sw = document.createElement("div"); sw.className = "shotwrap";
    var im = document.createElement("img"); im.className = "shot"; im.alt = ""; im.width = 640; im.height = 400; im.loading = "lazy"; im.src = p.img || artFor(p); sw.appendChild(im);
    if (p.sample) { var bd = document.createElement("span"); bd.className = "badge"; bd.textContent = t("wall.sample"); sw.appendChild(bd); }
    var body = document.createElement("div"); body.className = "body";
    var tg = document.createElement("div"); tg.className = "tag has-ic"; tg.innerHTML = NP.icon(CICON[p.cat]); tg.appendChild(document.createTextNode(t("cat." + p.cat) + " · " + p.handle));
    var tx = document.createElement("p"); tx.textContent = p.text;
    var ft = document.createElement("footer");
    var sp = document.createElement("span"); sp.textContent = "";
    var vb = document.createElement("button"); vb.type = "button"; vb.className = "vote" + (votes[p.id] ? " on" : "");
    var count = (p.votes || 0) + (votes[p.id] ? 1 : 0);
    vb.innerHTML = NP.icon("vote"); vb.appendChild(document.createTextNode(t("wall.vote") + " · " + count));
    vb.addEventListener("click", function () { if (votes[p.id]) delete votes[p.id]; else votes[p.id] = 1; LS.set("npcme_votes", votes); renderWall(); });
    ft.appendChild(sp); ft.appendChild(vb);
    body.appendChild(tg); body.appendChild(tx); body.appendChild(ft);
    art.appendChild(sw); art.appendChild(body); return art;
  }
  function renderWall() {
    var g = $("#wallGrid"); g.textContent = "";
    allPosts().filter(function (p) { return filter === "all" || p.cat === filter; }).forEach(function (p) { g.appendChild(card(p)); });
  }
  function renderDaily() {
    var list = allPosts(), day = new Date().toISOString().slice(0, 10);
    var p = list[fnv(day) % list.length], box = $("#daily"); box.textContent = "";
    var im = document.createElement("img"); im.className = "shot"; im.alt = ""; im.width = 640; im.height = 400; im.style.borderRadius = "12px"; im.src = p.img || artFor(p);
    var d = document.createElement("div");
    var h = NP.ib("h3", "th", t("wall.daily"), "star");
    var tx = document.createElement("p"); tx.style.margin = "4px 0"; tx.textContent = p.handle + ": " + p.text;
    var sm = document.createElement("small"); sm.textContent = t("wall.dailyHow") + " (" + day + ")";
    d.appendChild(h); d.appendChild(tx); d.appendChild(sm); box.appendChild(im); box.appendChild(d);
  }
  function shrink(file, cb) {
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var w = Math.min(640, img.naturalWidth), h = Math.round(img.naturalHeight * w / img.naturalWidth);
      var c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url); cb(c.toDataURL("image/jpeg", 0.7));
    };
    img.onerror = function () { URL.revokeObjectURL(url); cb(""); };
    img.src = url;
  }
  $("#wallForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var handle = $("#fHandle").value.trim().slice(0, 32), text = $("#fText").value.trim().slice(0, 280), cat = $("#fCat").value;
    var msg = $("#fMsg");
    if (!handle || !text || CATS.indexOf(cat) === -1) { msg.textContent = t("form.err"); return; }
    var file = $("#fImg").files && $("#fImg").files[0];
    var finish = function (img) {
      var post = { id: "u" + Date.now(), handle: handle, cat: cat, text: text, votes: 0, img: img || "" };
      mine.unshift(post);
      if (!LS.set("npcme_posts", mine)) { post.img = ""; LS.set("npcme_posts", mine); }
      renderWall(); renderDaily();
      msg.textContent = t("form.ok");
      if (safeUrl(C.SUBMIT_ENDPOINT)) {
        fetch(C.SUBMIT_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify({ handle: handle, category: cat, text: text }) })
          .then(function (r) { if (r.ok) msg.textContent = t("form.okSent"); }).catch(function () {});
      }
      $("#wallForm").reset();
    };
    if (file && /^image\//.test(file.type) && file.size <= 4 * 1024 * 1024) shrink(file, finish); else finish("");
  });

  /* ---------- boot ---------- */
  (function boot() {
    var el = $("#boot"), pre = $("#bootText");
    if (reduce || sessionStorage.getItem("npcme_boot")) { el.classList.add("hide"); return; }
    var lines = ["> loading script...", "> NPC_CHILD.exe", "> loop detected", "> anomaly in sector 0", "> wake up."];
    var i = 0, done = false;
    function end() { if (done) return; done = true; try { sessionStorage.setItem("npcme_boot", "1"); } catch (e) {} el.classList.add("hide"); }
    el.addEventListener("click", end);
    (function next() { if (done) return; if (i >= lines.length) { setTimeout(end, 500); return; } pre.textContent += lines[i++] + "\n"; setTimeout(next, 380); })();
  })();

  NP.onLang(function () { buildLore(); renderAwareness(); buildChips(); renderWall(); renderDaily(); fillCatSelect(); setBuy(); var g = $("#h1a"); if (g) g.setAttribute("data-t", $("[data-i18n='hero.t1']").textContent); });
  $("#heroMascot").innerHTML = window.npcmeMascot(true, "hero", true);
  setMode("awake");
  /* trailer: autoplay (muted) only while visible and only if motion is allowed */
  (function () { var v = $("#trailerVid"); if (!v || NP.reduce || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { v.preload = "auto"; var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }); }, { threshold: 0.4 }).observe(v); })();
  NP.init();
})();
