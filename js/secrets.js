/* secrets.html: Hidden Messages cases, Exploring Reality, and the Reverse Lab (unlocked by the Backmasker card). */
(function () {
  "use strict";
  var NP = window.NPCME, $ = NP.$, t = NP.t, K = NP.cards, S = window.NPCME_SECRETS;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function ext(a, href) { a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; }
  var filter = "all";
  var TCOL = { deliberate: "#7ff0ac", alleged: "#ffd466", court: "#e7a6ff", science: "#8fd6ff" };
  var TICON = { all: "sparkle", deliberate: "pen", alleged: "info", court: "scale", science: "flask" };
  var MICON = { music: "music", tv: "tv", film: "film", law: "scale", science: "flask" };
  var RICON = { cave: "eye", sim: "terminal", matrix: "film", butterfly: "dreamer", pareidolia: "brain" };

  function renderFilters() {
    var box = $("#secFilters"); box.textContent = "";
    ["all", "deliberate", "alleged", "court", "science"].forEach(function (f) {
      var b = NP.ib("button", "chip" + (filter === f ? " on" : ""), t("sc.f." + f), TICON[f]);
      b.addEventListener("click", function () { filter = f; renderFilters(); renderCases(); }); box.appendChild(b);
    });
  }
  function renderCases() {
    var g = $("#cases"); g.textContent = "";
    S.cases.filter(function (c) { return filter === "all" || c.type === filter; }).forEach(function (c) {
      var a = el("article", "card case t-" + c.type);
      if (c.art && window.NPCME_ART_URL) { var ci = el("img", "artimg"); ci.alt = ""; ci.width = 640; ci.height = 400; ci.loading = "lazy"; ci.src = window.NPCME_ART_URL(c.art, c.seed); a.appendChild(ci); }
      var top = el("div", "row"); top.style.marginTop = "0";
      top.appendChild(NP.ib("span", "pill tp-" + c.type, t("sc.f." + c.type), TICON[c.type])); top.appendChild(NP.ib("span", "tag", c.year, MICON[c.media] || "info"));
      a.appendChild(top);
      a.appendChild(el("h3", "", NP.pick(c.title)));
      [["sc.claim", c.claim], ["sc.witness", c.witness], ["sc.verdict", c.verdict]].forEach(function (r) {
        var p = el("p", ""); var b = el("b", "", t(r[0]) + ": "); p.appendChild(b); p.appendChild(document.createTextNode(NP.pick(r[1]))); a.appendChild(p);
      });
      var links = el("div", "row");
      c.sources.forEach(function (s) { links.appendChild(ext(NP.ib("a", "btn", s[0], "doc"), s[1])); });
      if (c.video) links.appendChild(ext(NP.ib("a", "btn", t("sc.video"), "youtube"), "https://www.youtube.com/results?search_query=" + encodeURIComponent(c.video)));
      links.appendChild(NP.shareBtn(NP.pick(c.title) + " · " + t("sc.f." + c.type), "secrets.html"));
      a.appendChild(links);
      g.appendChild(a);
    });
  }
  function renderReality() {
    var g = $("#reality"); g.textContent = "";
    S.reality.forEach(function (r) {
      var a = el("article", "card");
      if (r.art && window.NPCME_ART_URL) { var rim = el("img", "artimg"); rim.alt = ""; rim.width = 640; rim.height = 400; rim.loading = "lazy"; rim.src = window.NPCME_ART_URL(r.art, r.seed); a.appendChild(rim); }
      var ri = el("div", "rico"); ri.innerHTML = NP.icon(RICON[r.id] || "eye"); a.appendChild(ri);
      a.appendChild(el("h3", "", NP.pick(r.title)));
      a.appendChild(el("p", "verdict", NP.pick(r.text)));
      var row = el("div", "row");
      row.appendChild(ext(NP.ib("a", "btn", r.src[0], "doc"), r.src[1]));
      row.appendChild(ext(NP.ib("a", "btn", t("sc.video"), "youtube"), "https://www.youtube.com/results?search_query=" + encodeURIComponent(r.video)));
      row.appendChild(NP.shareBtn(NP.pick(r.title), "secrets.html"));
      a.appendChild(row); g.appendChild(a);
    });
  }

  /* ---------- Reverse Lab ---------- */
  var ac = null, buf = null, rev = null, src = null;
  function labAccess() { return K.tier("backmask") >= 1 || K.tier("child") >= 1; }
  function labTier() { return K.tier("child") >= 1 ? 4 : K.tier("backmask"); }
  function renderLab() {
    var box = $("#labBox"); box.textContent = "";
    if (!labAccess()) {
      box.appendChild(NP.ib("p", "lockmsg", t("sc.labLocked"), "lock"));
      var a = NP.ib("a", "btn pri", t("sc.getCard"), "cards"); a.href = "cards.html"; box.appendChild(a); return;
    }
    var tier = labTier();
    box.appendChild(el("p", "verdict", t("sc.labHow")));
    var lbl = NP.ib("label", "btn", t("sc.pick"), "upload"); lbl.setAttribute("for", "labFile"); box.appendChild(lbl);
    var f = el("input"); f.type = "file"; f.id = "labFile"; f.accept = "audio/*"; f.hidden = true; box.appendChild(f);
    var name = el("span", "tag"); box.appendChild(name);
    var cv = el("canvas", "sigcv"); cv.width = 720; cv.height = 140; cv.hidden = tier < 3; box.appendChild(cv);
    var row = el("div", "row"); box.appendChild(row);
    var pf = NP.ib("button", "btn", t("sc.fwd"), "play"); pf.disabled = true; row.appendChild(pf);
    var pr = NP.ib("button", "btn pri", t("sc.rev"), "rewind"); pr.disabled = true; row.appendChild(pr);
    var st = NP.ib("button", "btn icbtn", "", "stop"); st.setAttribute("aria-label", "Stop"); row.appendChild(st);
    var rate = null;
    if (tier >= 2) { box.appendChild(el("label", "verdict", t("sc.speed"))); rate = el("input"); rate.type = "range"; rate.min = 50; rate.max = 150; rate.value = 100; rate.className = "range"; box.appendChild(rate); }
    var blindNote = null;
    if (tier >= 4) { blindNote = el("p", "tag", t("sc.blind")); box.appendChild(blindNote); }
    var out = el("p", "tag"); box.appendChild(out);
    box.appendChild(el("p", "small", t("sc.labPriv")));

    f.addEventListener("change", function () {
      var file = f.files && f.files[0]; if (!file) return;
      if (file.size > 30 * 1024 * 1024) { out.textContent = t("sc.tooBig"); return; }
      name.textContent = file.name.slice(0, 60);
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) { out.textContent = t("sc.noAudio"); return; }
      ac = ac || new AC();
      file.arrayBuffer().then(function (ab) { return new Promise(function (res, rej) { ac.decodeAudioData(ab, res, rej); }); })
        .then(function (b) {
          buf = b; rev = ac.createBuffer(b.numberOfChannels, b.length, b.sampleRate);
          for (var ch = 0; ch < b.numberOfChannels; ch++) { var s = b.getChannelData(ch), d = rev.getChannelData(ch); for (var i = 0, n = s.length; i < n; i++) d[i] = s[n - 1 - i]; }
          pf.disabled = pr.disabled = false; out.textContent = t("sc.ready") + " (" + b.duration.toFixed(1) + "s)";
          if (tier >= 3) wave(cv, rev);
          if (K.owns("backmask")) { var g = K.gameXp("lab", "backmask", 10); if (g) out.textContent += " · +" + g + " XP"; }
        }).catch(function () { out.textContent = t("sc.decodeErr"); });
    });
    function play(b) { stop(); src = ac.createBufferSource(); src.buffer = b; src.playbackRate.value = rate ? rate.value / 100 : 1; src.connect(ac.destination); src.start(); }
    function stop() { if (src) { try { src.stop(); } catch (e) {} src = null; } }
    pf.addEventListener("click", function () { if (buf) play(buf); });
    pr.addEventListener("click", function () { if (rev) play(rev); });
    st.addEventListener("click", stop);
  }
  function wave(cv, b) {
    var x = cv.getContext("2d"), d = b.getChannelData(0), W = cv.width, H = cv.height, step = Math.max(1, Math.floor(d.length / W));
    x.clearRect(0, 0, W, H); x.fillStyle = "hsl(280 80% 65%)";
    for (var i = 0; i < W; i++) { var m = 0; for (var j = 0; j < step; j += 16) { var v = Math.abs(d[i * step + j] || 0); if (v > m) m = v; } x.fillRect(i, H / 2 - m * H / 2, 1, Math.max(1, m * H)); }
  }

  function renderAll() { renderFilters(); renderCases(); renderReality(); renderLab(); }
  NP.onLang(renderAll);
  NP.init();
})();
