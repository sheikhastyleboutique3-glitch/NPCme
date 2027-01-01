/* community.html — shared board backed by GitHub Issues (public, free, moderated by the repo owner).
   All user text is rendered with textContent only. No money passes through this site. */
(function () {
  "use strict";
  var NP = window.NPCME, $ = NP.$, t = NP.t, LS = NP.LS, C = window.NPCME_COMMUNITY;
  var CATS = [["idea", "Idea", "bolt"], ["project", "Project", "code"], ["talent", "Talent", "palette"], ["help", "Help wanted", "team"], ["charity", "Charity", "heart"]];
  var posts = null, failed = false, filter = "all", web = "https://github.com/" + C.repo;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function ext(a, url) { a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer nofollow"; return a; }
  /* hide things that must never be passed around: wallet addresses, private keys, recovery phrases */
  function clean(s) {
    return String(s || "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\b(0x[a-fA-F0-9]{40,64}|bc1[a-z0-9]{25,62}|[13][a-km-zA-HJ-NP-Z1-9]{25,34}|T[a-km-zA-HJ-NP-Z1-9]{33}|[1-9A-HJ-NP-Za-km-z]{43,88})\b/g, "[" + t("cm.removed") + "]")
      .replace(/(seed phrase|recovery phrase|private key|mnemonic)\s*[:=].*/gi, "[" + t("cm.removed") + "]");
  }
  function section(body, label) {
    var parts = String(body || "").split(/^### +/m);
    for (var i = 0; i < parts.length; i++) if (parts[i].indexOf(label) === 0) { var v = parts[i].slice(label.length).trim(); return v === "_No response_" ? "" : v; }
    return "";
  }
  function parse(x) {
    var labels = (x.labels || []).map(function (l) { return String(l.name || l).toLowerCase(); });
    var cat = section(x.body, "Category").toLowerCase();
    var found = CATS.filter(function (c) { return cat.indexOf(c[1].toLowerCase()) !== -1 || cat.indexOf(c[0]) === 0; })[0];
    return { n: Number(x.number), title: clean(String(x.title).replace(/^\[Project\]\s*/i, "")).slice(0, 120), author: String((x.user && x.user.login) || "?"),
      cat: found ? found[0] : "idea", what: clean(section(x.body, "What is it?") || x.body).slice(0, 600), help: clean(section(x.body, "What help do you need?")).slice(0, 300),
      likes: (x.reactions && x.reactions["+1"]) || 0, comments: x.comments || 0, labels: labels, isPost: /^\[Project\]/i.test(x.title) && !x.pull_request };
  }
  function visible(p) { return p.isPost && p.labels.indexOf("hidden") === -1 && (!C.requireApproval || p.labels.indexOf("approved") !== -1); }
  function donation(n) {
    var u = C.verifiedDonations[n]; if (!u) return "";
    try { var p = new URL(u), h = p.hostname.replace(/^www\./, ""); var ok = p.protocol === "https:" && C.donationHosts.concat(C.charities.map(function (c) { return new URL(c.url).hostname.replace(/^www\./, ""); })).indexOf(h) !== -1; return ok ? p.href : ""; } catch (e) { return ""; }
  }
  function load(force) {
    var cache = LS.get("npcme_board", null);
    if (!force && cache && Date.now() - cache.at < 5 * 60000 && Array.isArray(cache.items)) { posts = cache.items.map(parse).filter(visible); render(); return; }
    failed = false; posts = null; render();
    fetch("https://api.github.com/repos/" + C.repo + "/issues?state=open&per_page=100" + (C.requireApproval ? "&labels=approved" : ""), { headers: { Accept: "application/vnd.github+json" } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (items) { LS.set("npcme_board", { at: Date.now(), items: items }); posts = items.map(parse).filter(visible); render(); })
      .catch(function () { failed = true; posts = cache && Array.isArray(cache.items) ? cache.items.map(parse).filter(visible) : []; render(); });
  }
  function card(p) {
    var c = CATS.filter(function (k) { return k[0] === p.cat; })[0];
    var a = el("article", "card proj c-" + p.cat);
    a.appendChild(NP.ib("span", "pill planned", t("cm.c." + p.cat), c[2]));
    var h = el("h3", "", p.title || "#" + p.n); h.setAttribute("dir", "auto"); a.appendChild(h);
    a.appendChild(el("div", "tag", "@" + p.author));
    var w = el("p", "proj-what", p.what); w.setAttribute("dir", "auto"); a.appendChild(w);
    if (p.help) { var hp = el("p", "proj-help", t("cm.needs") + ": " + p.help); hp.setAttribute("dir", "auto"); a.appendChild(hp); }
    a.appendChild(NP.ib("div", "tag", p.likes + " · " + p.comments + " " + t("cm.replies"), "vote"));
    var row = el("div", "row"), url = web + "/issues/" + p.n;
    row.appendChild(ext(NP.ib("a", "btn pri", t("cm.offer"), "team"), url));
    row.appendChild(ext(NP.ib("a", "btn", t("cm.suggest"), "pen"), url));
    var d = donation(p.n);
    if (d) { var b = ext(NP.ib("a", "btn donate", t("cm.donate") + " · " + new URL(d).hostname.replace(/^www\./, ""), "heart"), d); b.addEventListener("click", function (e) { if (!confirm(t("cm.leave"))) e.preventDefault(); }); row.appendChild(b); }
    row.appendChild(NP.shareBtn(p.title + " · NPCme", url));
    a.appendChild(row); return a;
  }
  function render() {
    var chips = $("#cmChips"); chips.textContent = "";
    [["all", "All", "sparkle"]].concat(CATS).forEach(function (c) { var b = NP.ib("button", "chip" + (filter === c[0] ? " on" : ""), t("cm.c." + c[0]), c[2]); b.addEventListener("click", function () { filter = c[0]; render(); }); chips.appendChild(b); });
    var g = $("#cmGrid"), q = $("#cmSearch").value.trim().toLowerCase(), msg = $("#cmMsg"); g.textContent = ""; msg.textContent = "";
    if (posts === null) { msg.textContent = t("cm.loading"); return; }
    if (failed) msg.textContent = t("cm.failed");
    var list = posts.filter(function (p) { return (filter === "all" || p.cat === filter) && (!q || (p.title + " " + p.what + " " + p.help + " " + p.author).toLowerCase().indexOf(q) !== -1); });
    list.forEach(function (p) { g.appendChild(card(p)); });
    if (!list.length && !failed) { var e = el("div", "card empty"); e.appendChild(el("h3", "", t("cm.emptyT"))); e.appendChild(el("p", "verdict", t("cm.empty"))); var go = NP.ib("a", "btn pri", t("cm.post"), "pen"); go.href = "#post"; e.appendChild(go); g.appendChild(e); }
  }
  function renderCharities() {
    var g = $("#charities"); g.textContent = "";
    C.charities.forEach(function (c) { var a = el("div", "card"); a.appendChild(el("h3", "", c.name)); a.appendChild(el("p", "verdict", c[NP.lang] || c.en)); a.appendChild(ext(NP.ib("a", "btn", new URL(c.url).hostname.replace(/^www\./, ""), "external"), c.url)); g.appendChild(a); });
  }
  $("#cmSearch").addEventListener("input", render);
  $("#cmRefresh").addEventListener("click", function () { load(true); });
  $("#cmForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var title = $("#pTitle").value.trim(), what = $("#pWhat").value.trim(), help = $("#pHelp").value.trim(), don = $("#pDonate").value.trim(), out = $("#pMsg");
    if (!title || !what) { out.textContent = t("cm.need"); return; }
    if (clean(title + " " + what + " " + help + " " + don).indexOf("[" + t("cm.removed") + "]") !== -1) { out.textContent = t("cm.secret"); return; }
    if (don && !/^https:\/\//i.test(don)) { out.textContent = t("cm.badlink"); return; }
    var cat = CATS.filter(function (c) { return c[0] === $("#pCat").value; })[0];
    var q = new URLSearchParams({ template: "project.yml", title: "[Project] " + title, category: cat[1], what: what, help: help, donate: don });
    out.textContent = t("cm.opening");
    window.open(web + "/issues/new?" + q.toString(), "_blank", "noopener");
  });
  function fillSelect() { var s = $("#pCat"), v = s.value; s.textContent = ""; CATS.forEach(function (c) { var o = el("option", "", t("cm.c." + c[0])); o.value = c[0]; s.appendChild(o); }); if (v) s.value = v; }
  NP.onLang(function () { fillSelect(); render(); renderCharities(); });
  NP.init();
  load(false);
})();
