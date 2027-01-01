/* Support Wall + Random Support of the Day (used on join.html). */
(function () {
  "use strict";
  var NP = window.NPCME, C = NP.C, $ = NP.$, LS = NP.LS, t = NP.t, toast = NP.toast, download = NP.download, safeUrl = NP.safeUrl, fnv = NP.fnv;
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
  var DB = C.SUPABASE_URL && C.SUPABASE_ANON_KEY ? window.NPDB : null, shared = [];
  if (DB && DB.live) { mine = []; SAMPLES = []; var sb = $("[data-i18n='wall.sub']"); if (sb) sb.setAttribute("data-i18n", "wall.subLive"); DB.wall().then(function (l) { shared = l.map(function (w) { return { id: "w" + w.id, handle: "@" + w.handle, cat: w.cat, text: w.body, votes: 0 }; }); renderAll(); }).catch(function () {}); }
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
  function allPosts() { return shared.concat(mine, SAMPLES); }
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
    ft.appendChild(sp); if (!p.sample) ft.appendChild(NP.shareBtn(p.handle + ": " + p.text, "join.html#wall", "linkbtn")); ft.appendChild(vb);
    body.appendChild(tg); body.appendChild(tx); body.appendChild(ft);
    art.appendChild(sw); art.appendChild(body); return art;
  }
  function renderWall() {
    var g = $("#wallGrid"); g.textContent = "";
    allPosts().filter(function (p) { return filter === "all" || p.cat === filter; }).forEach(function (p) { g.appendChild(card(p)); });
  }
  function renderDaily() {
    var list = allPosts(), day = new Date().toISOString().slice(0, 10);
    $("#daily").hidden = !list.length; if (!list.length) return;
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
    if (DB && DB.live) { // shared wall: text only, reviewed by a moderator
      DB.addWall(cat, text).then(function () { msg.textContent = t("nt.pending"); $("#wallForm").reset(); }).catch(function (e2) { msg.textContent = t("er." + e2.message, "") || t("er.server"); });
      return;
    }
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

  function renderAll() { buildChips(); renderWall(); renderDaily(); fillCatSelect(); }
  NP.onLang(renderAll);
  renderAll(); NP.init();
})();
