/* Renderers for whitepaper.html, roadmap.html and join.html. All text goes in via textContent. */
(function () {
  "use strict";
  var NP = window.NPCME, C = NP.C, $ = NP.$, t = NP.t;
  var page = document.body.getAttribute("data-page");
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  /* ---------- whitepaper ---------- */
  var jumped = false;
  function renderWP() {
    var data = (window.NPCME_WP[NP.lang] || window.NPCME_WP.en), toc = $("#toc"), body = $("#wpBody");
    toc.textContent = ""; body.textContent = "";
    data.forEach(function (s) {
      var a = el("a", "", s.h); a.href = "#wp-" + s.id; toc.appendChild(a);
      var sec = el("section", "wpsec"); sec.id = "wp-" + s.id;
      sec.appendChild(el("h2", "", s.h));
      s.p.forEach(function (p) { sec.appendChild(el("p", "", p)); });
      (s.imgs || []).forEach(function (m) {
        var link = el("a", "board"); link.href = m.src; link.target = "_blank"; link.rel = "noopener";
        var img = el("img"); img.src = m.src; img.alt = m.alt; img.width = m.w; img.height = m.h; img.loading = "lazy";
        link.appendChild(img); sec.appendChild(link);
      });
      if (s.tokens) sec.appendChild(tokenTable());
      body.appendChild(sec);
    });
    // sections are built after load, so jump to a linked section (#wp-design) ourselves, once
    if (!jumped && location.hash) { jumped = true; var target = document.getElementById(location.hash.slice(1)); if (target) setTimeout(function () { target.scrollIntoView(); }, 300); }
  }
  function tokenTable() {
    var wrap = el("div", "tokbox"); wrap.appendChild(el("h3", "", t("wp.tokTitle")));
    var tb = el("table", "tok"), TK = C.TOKENOMICS || {};
    var rows = [["tok.chain", C.CHAIN], ["tok.contract", C.CONTRACT_ADDRESS]];
    ["supply", "liquidity", "taxes", "teamAllocation", "communityAllocation", "contractRenounced", "liquidityLocked"].forEach(function (k) { rows.push(["tok." + k, TK[k]]); });
    rows.forEach(function (r) {
      var tr = el("tr"), th = el("th", "", t(r[0])), td = el("td", r[0] === "tok.contract" ? "mono" : "", NP.real(r[1]) ? r[1] : t("tba"));
      tr.appendChild(th); tr.appendChild(td); tb.appendChild(tr);
    });
    wrap.appendChild(tb); wrap.appendChild(el("p", "note", t("wp.tokNote"))); return wrap;
  }

  /* ---------- roadmap ---------- */
  var launch = null;
  (function () { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(C.LAUNCH_DATE || ""); if (m) launch = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); })();
  function fmtDay(n) {
    if (!launch) return t("rm.day") + " " + (n >= 0 ? "+" : "−") + Math.abs(n);
    var d = new Date(launch.getTime() + n * 86400000);
    return d.toLocaleDateString(NP.lang === "ar" ? "ar-QA" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  }
  function renderRoadmap() {
    var box = $("#phases"); box.textContent = "";
    window.NPCME_ROADMAP.forEach(function (p) {
      var card = el("article", "phase rv in");
      var head = el("div", "phead");
      head.appendChild(el("h3", "", NP.pick(p.title)));
      head.appendChild(NP.ib("span", "range", fmtDay(p.offset[0]) + "  ·  " + fmtDay(p.offset[1]), "calendar"));
      card.appendChild(head); card.appendChild(el("p", "goal", NP.pick(p.goal)));
      var ul = el("ul", "items");
      p.items.forEach(function (it) {
        var li = el("li", "it " + it.s); li.appendChild(NP.ib("span", "pill " + it.s, t("rm." + it.s), { done: "check", active: "progress", planned: "clock" }[it.s])); li.appendChild(el("span", "", NP.pick(it)));
        ul.appendChild(li);
      });
      card.appendChild(ul); box.appendChild(card);
    });
    tick();
  }
  var cdTimer;
  function tick() {
    var box = $("#cd"); if (!box) return;
    if (!launch) { box.textContent = t("rm.cdNone"); return; }
    var diff = launch.getTime() - Date.now();
    if (diff <= 0) { box.textContent = t("rm.cdDone") + ": " + Math.floor(-diff / 86400000) + " " + t("rm.ago"); return; }
    var d = Math.floor(diff / 86400000), h = Math.floor(diff / 3600000) % 24, m = Math.floor(diff / 60000) % 60, s = Math.floor(diff / 1000) % 60;
    box.textContent = "";
    [[d, "rm.days"], [h, "rm.hours"], [m, "rm.min"], [s, "rm.sec"]].forEach(function (x) { var u = el("div", "cdu"); u.appendChild(el("b", "", String(x[0]))); u.appendChild(el("span", "", t(x[1]))); box.appendChild(u); });
    clearTimeout(cdTimer); cdTimer = setTimeout(tick, 1000);
  }

  /* ---------- join ---------- */
  function renderJoin() {
    var J = window.NPCME_JOIN;
    var ch = $("#channels"); ch.textContent = "";
    [["jn.channel.x", C.X_URL, "x"], ["jn.channel.tg", C.TELEGRAM_URL, "telegram"], ["jn.channel.gh", C.GITHUB_URL, "github"]].forEach(function (c) {
      var a = NP.ib("a", "btn", t(c[0]), c[2]); a.target = "_blank"; a.rel = "noopener noreferrer"; NP.setLink(a, c[1]); ch.appendChild(a);
    });
    var w = NP.ib("a", "btn pri", t("jn.channel.wall"), "pen"); w.href = "join.html#wall"; ch.appendChild(w);

    var roles = $("#roles"); roles.textContent = "";
    J.roles.forEach(function (r) { var c = el("div", "card role rv in"); var ri = el("div", "ico"); ri.innerHTML = NP.icon(r.ico); c.appendChild(ri); c.appendChild(el("h3", "", NP.pick(r.t))); c.appendChild(el("p", "", NP.pick(r.d))); roles.appendChild(c); });

    var st = $("#steps"); st.textContent = ""; J.steps[NP.lang].forEach(function (s) { st.appendChild(el("li", "", s)); });
    var bt = $("#bounties"); bt.textContent = "";
    J.bounties.forEach(function (b) {
      var c = el("div", "card bounty"); if (b.art && window.NPCME_ART_URL) { var bi = el("img", "artimg"); bi.alt = ""; bi.width = 640; bi.height = 400; bi.loading = "lazy"; bi.src = window.NPCME_ART_URL(b.art, 0, "SAMPLE", "#ffd466"); c.appendChild(bi); } c.appendChild(NP.ib("span", "tag", t("jn.size") + " " + b.size + " · " + t("jn.open") + " · SAMPLE", "code"));
      c.appendChild(el("p", "", NP.pick(b.t))); bt.appendChild(c);
    });
    var ru = $("#rules"); ru.textContent = ""; J.rules[NP.lang].forEach(function (s) { ru.appendChild(el("li", "", s)); });

    var cl = $("#colors"); cl.textContent = "";
    J.colors.forEach(function (c) {
      var b = el("button", "swatch"); b.type = "button"; b.style.background = c[0]; b.setAttribute("aria-label", c[1] + " " + c[0]);
      b.appendChild(el("span", "", c[1] + " " + c[0]));
      b.addEventListener("click", function () { if (navigator.clipboard) navigator.clipboard.writeText(c[0]).catch(function () {}); NP.toast(t("jn.copied") + " " + c[0]); });
      cl.appendChild(b);
    });
    var gal = $("#iconGal"); gal.textContent = "";
    Object.keys(window.NPCME_ICONS).forEach(function (n) {
      var b = el("button", "icg"); b.type = "button"; b.title = n; b.innerHTML = NP.icon(n); b.appendChild(el("span", "", n));
      b.addEventListener("click", function () { dlText(NP.icon(n).replace('class="ic"', 'xmlns="http://www.w3.org/2000/svg" width="96" height="96"').replace(/currentColor/g, "#f2f2f2").replace(' aria-hidden="true" focusable="false"', ""), "npcme-icon-" + n + ".svg"); });
      gal.appendChild(b);
    });
    var dn = $("#donAddr"); dn.textContent = NP.real(C.DONATION_ADDRESS) ? C.DONATION_ADDRESS : t("tba");
  }
  function dlText(svg, name) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  function dlSvg(awake, name) {
    var blob = new Blob([window.npcmeMascot(awake, "dl", true).replace("<svg ", '<svg width="800" height="800" ')], { type: "image/svg+xml" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  if (page === "whitepaper") { NP.onLang(renderWP); var pb = $("#wpPrint"); if (pb) pb.addEventListener("click", function () { window.print(); }); }
  if (page === "roadmap") NP.onLang(renderRoadmap);
  if (page === "join") {
    NP.onLang(renderJoin);
    $("#dlSleep").addEventListener("click", function () { dlSvg(false, "npcme-asleep.svg"); });
    $("#dlAwake").addEventListener("click", function () { dlSvg(true, "npcme-awake.svg"); });
    $("#donCopy").addEventListener("click", function () { if (!NP.real(C.DONATION_ADDRESS)) { NP.toast(t("jn.soon")); return; } if (navigator.clipboard) navigator.clipboard.writeText(C.DONATION_ADDRESS).catch(function () {}); NP.toast(t("jn.copied")); });
  }
  NP.init();
})();
