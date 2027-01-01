/* Pages: projects.html (board), account.html (My Panel), admin.html. All member text goes in through textContent. */
(function () {
  "use strict";
  var NP = window.NPCME, $ = NP.$, t = NP.t, DB = window.NPDB;
  var page = document.body.getAttribute("data-page"), root = $("#app");
  var CATS = [["idea", "bolt"], ["project", "code"], ["talent", "palette"], ["help", "team"], ["charity", "heart"]];
  var me = null, tab = "home", filter = "all", query = "", matchOnly = false, turn = 0;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) { e.textContent = text; if (/^(P|H1|H2|H3|DIV|SPAN)$/.test(e.tagName)) e.setAttribute("dir", "auto"); } return e; }
  function add(parent) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]); return parent; }
  function btn(label, icon, fn, cls) { var b = NP.ib("button", "btn" + (cls ? " " + cls : ""), label, icon); b.addEventListener("click", fn); return b; }
  function link(label, href, icon, cls) { var a = NP.ib("a", "btn" + (cls ? " " + cls : ""), label, icon); a.href = href; return a; }
  function input(ph, max, value, multi) { var i = el(multi ? "textarea" : "input"); if (!multi) i.type = "text"; i.placeholder = ph; i.setAttribute("aria-label", ph); i.maxLength = max; i.value = value || ""; i.setAttribute("dir", "auto"); return i; }
  function say(e) { var k = "er." + (e && e.message); NP.toast(t(k, "") || t("er.server")); if (e && e.message === "signin" && page !== "account") setTimeout(function () { location.href = "account.html"; }, 1200); }
  function run(promise, done) { return promise.then(function (r) { if (done) done(r); render(); }).catch(say); }
  function when(s) { return s ? new Date(s).toLocaleDateString(NP.lang === "ar" ? "ar-QA" : "en-GB", { day: "numeric", month: "short" }) : ""; }
  function banner() {
    if (DB.live) return null;
    return el("div", "risk pvbanner", t("pn.preview"));
  }

  /* a project "wakes up" as people follow, help and finish milestones */
  function stage(p) { var s = p.followers * 2 + p.updates + p.done * 3 + p.offers * 2; return s >= 20 ? 3 : s >= 9 ? 2 : s >= 3 ? 1 : 0; }
  function face(p) { var d = el("div", "face s" + stage(p)); if (window.npcmeMascot) d.innerHTML = window.npcmeMascot(stage(p) >= 2, "p" + p.id, stage(p) === 3); return d; }
  function bar(done, total) { var b = el("div", "pbar"), i = el("i"); i.style.width = (total ? Math.round(done / total * 100) : 0) + "%"; b.setAttribute("role", "progressbar"); b.setAttribute("aria-valuenow", done); b.setAttribute("aria-valuemax", total); return add(b, i); }
  function followBtn(p) { return btn(t(p.following ? "pb.unfollow" : "pb.follow"), p.following ? "check" : "star", function () { run(DB.follow(p.id, !p.following)); }, p.following ? "" : "pri"); }
  function card(p) {
    var a = el("article", "card proj c-" + p.cat), head = el("div", "phead2");
    var info = el("div"); add(info, NP.ib("span", "pill planned", t("cm.c." + p.cat), (CATS.filter(function (c) { return c[0] === p.cat; })[0] || CATS[0])[1]));
    if (p.status !== "approved") add(info, el("span", "pill active", t("nt." + p.status)));
    add(info, el("h3", "", p.title), el("div", "tag", "@" + p.handle + " · " + t("st." + stage(p))));
    add(a, add(head, face(p), info), el("p", "proj-what", p.summary.slice(0, 220)));
    if (p.need) add(a, el("p", "proj-help", t("cm.needs") + ": " + p.need.slice(0, 160)));
    if (p.total) add(a, bar(p.done, p.total));
    add(a, el("div", "tag", p.followers + " " + t("pb.followers") + " · " + p.done + "/" + p.total + " " + t("pb.miles")));
    return add(a, add(el("div", "row"), link(t("pb.helpers") + " · " + p.offers, "projects.html#p=" + p.id, "team", "pri"), p.mine ? null : followBtn(p), p.status === "approved" ? NP.shareBtn(p.title + " · NPCme", "projects.html#p=" + p.id) : null));
  }
  function grid(list, emptyKey) { var g = el("div", "grid3"); list.forEach(function (p) { add(g, card(p)); }); if (!list.length) add(g, add(el("div", "card empty"), el("p", "verdict", t(emptyKey)))); return g; }

  /* ---------- board ---------- */
  function words(s) { return String(s || "").toLowerCase().split(/[,،]+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 1; }); }
  function form(existing) {
    var f = el("form", "card formgrid"), title = input(t("pb.title_"), 90, existing && existing.title), cat = el("select"), what = input(t("pb.what"), 1500, existing && existing.summary, true), need = input(t("pb.need"), 500, existing && existing.need, true);
    CATS.forEach(function (c) { var o = el("option", "", t("cm.c." + c[0])); o.value = c[0]; add(cat, o); }); cat.value = existing ? existing.cat : "project"; cat.setAttribute("aria-label", "Category");
    [title, cat, what, need].forEach(function (x) { x.classList.add("full"); });
    var go = NP.ib("button", "btn pri", t("pb.submit"), "upload"); go.type = "submit";
    add(f, title, cat, what, need, add(el("div", "full"), go, el("p", "note", t("pb.reviewNote"))));
    f.addEventListener("submit", function (e) {
      e.preventDefault(); var p = { title: title.value.trim(), cat: cat.value, summary: what.value.trim(), need: need.value.trim() };
      if (p.title.length < 3 || p.summary.length < 10) return say(new Error("short"));
      go.disabled = true;
      (existing ? DB.edit(existing.id, p).then(function () { return existing.id; }) : DB.create(p)).then(function (id) { var h = "#p=" + id; if (location.hash === h) render(); else location.hash = h; }).catch(function (e2) { go.disabled = false; say(e2); });
    });
    return f;
  }
  function renderBoard(mineTurn) {
    var m = /^#p=(\d+)$/.exec(location.hash);
    if (m) return DB.project(+m[1]).then(function (d) { if (mineTurn === turn) renderProject(d); });
    return DB.projects().then(function (list) {
      if (mineTurn !== turn) return;
      root.textContent = "";
      var creating = location.hash === "#new";
      add(root, banner());
      add(root, add(el("div", "row"), creating ? link(t("pb.back"), "#", "arrow") : link(t("pb.new"), me ? "#new" : "account.html", "pen", "pri"),
        btn(t("pb.wake"), "sparkle", function () { var pool = list.filter(function (p) { return p.status === "approved" && !p.mine; }); if (pool.length) location.hash = "#p=" + pool[Math.floor(Math.random() * pool.length)].id; else NP.toast(t("pb.empty")); })));
      if (creating) { add(root, form()); return; }
      var s = input(t("pb.search"), 60, query), chips = el("div", "chips"), out = el("div");
      function paint() {
        var mySkills = words(me && me.skills);
        var shown = list.filter(function (p) {
          var text = (p.title + " " + p.summary + " " + p.need + " " + p.handle).toLowerCase();
          return (filter === "all" || p.cat === filter) && (!query || text.indexOf(query) !== -1) && (!matchOnly || mySkills.some(function (w) { return (p.need + " " + p.summary).toLowerCase().indexOf(w) !== -1; }));
        });
        chips.textContent = "";
        ["all"].concat(CATS.map(function (c) { return c[0]; })).forEach(function (c) { add(chips, btnChip(t("cm.c." + c), filter === c, function () { filter = c; paint(); })); });
        add(chips, btnChip(t("pb.match"), matchOnly, function () { matchOnly = !matchOnly; paint(); }));
        out.textContent = ""; add(out, grid(shown, matchOnly ? "pb.noMatch" : "pb.empty"));
      }
      s.addEventListener("input", function () { query = s.value.trim().toLowerCase(); paint(); });
      add(root, s, chips, out, el("p", "note", t("st.how_")), charities()); paint();
    });
  }
  function charities() {
    var C = window.NPCME_COMMUNITY; if (!C) return null;
    var s = section(t("cm.charity")); s.id = "charity"; add(s, el("p", "note", t("cm.charityHow")));
    var g = el("div", "row"); C.charities.forEach(function (c) { var a = link(c.name, c.url, "heart"); a.target = "_blank"; a.rel = "noopener noreferrer"; a.title = NP.pick(c); add(g, a); });
    return add(s, g);
  }
  function btnChip(label, on, fn) { var b = el("button", "chip" + (on ? " on" : ""), label); b.type = "button"; b.setAttribute("aria-pressed", on); b.addEventListener("click", fn); return b; }
  function reportBtn(kind, id) { var b = el("button", "linkbtn", t("pb.report")); b.type = "button"; b.addEventListener("click", function () { DB.report(kind, id).then(function () { NP.toast(t("pb.reported")); }).catch(say); }); return b; }
  function entry(x, kind) { var d = el("div", "entry"); return add(d, el("div", "tag", "@" + x.handle + " · " + when(x.created_at)), el("p", "", x.body), me && x.author !== me.id ? reportBtn(kind, x.id) : null); }
  function composer(ph, max, label, fn) {
    var f = el("form", "composer"), i = input(ph, max), go = NP.ib("button", "btn", label, "arrow"); go.type = "submit"; add(f, i, go);
    f.addEventListener("submit", function (e) { e.preventDefault(); var v = i.value.trim(); if (!v) return; go.disabled = true; fn(v).then(render).catch(function (e2) { go.disabled = false; say(e2); }); });
    return f;
  }
  function section(title) { var s = el("section", "card psec"); add(s, el("h3", "", title)); return s; }
  function renderProject(d) {
    var p = d.project; root.textContent = "";
    add(root, banner(), add(el("div", "row"), link(t("pb.back"), "#", "arrow")));
    var head = el("div", "card phero"), info = el("div");
    add(info, el("div", "tag", t("cm.c." + p.cat) + " · #" + p.id + " · @" + p.handle + " · " + t("st." + stage(p))), el("h2", "", p.title), el("p", "proj-what", p.summary));
    if (p.need) add(info, el("p", "proj-help", t("cm.needs") + ": " + p.need));
    if (p.status !== "approved") add(info, el("span", "pill active", t("nt." + p.status)));
    var row = el("div", "row"); add(row, p.mine ? null : followBtn(p), me && DB.rpc ? link(t("ch.projectChat"), "chat.html#p=" + p.id, "team", "pri") : null, p.status === "approved" ? NP.shareBtn(p.title + " · NPCme", "projects.html#p=" + p.id) : null, el("span", "tag", p.followers + " " + t("pb.followers")), p.mine || !me ? null : reportBtn("projects", p.id));
    var url = p.donate_url;
    if (url && /^https:\/\//.test(url)) { var host = new URL(url).hostname.replace(/^www\./, ""), a = link(t("pb.donate") + " " + host, url, "heart", "donate"); a.target = "_blank"; a.rel = "noopener noreferrer nofollow"; a.addEventListener("click", function (e) { if (!confirm(t("pb.leave"))) e.preventDefault(); }); add(row, a); }
    add(root, add(head, face(p), add(info, row)));

    var miles = section(t("pb.miles"));
    if (p.total) add(miles, bar(p.done, p.total));
    d.milestones.forEach(function (m) {
      var l = el("label", "mile"), c = el("input"); c.type = "checkbox"; c.checked = m.done; c.disabled = !p.mine;
      c.addEventListener("change", function () { run(DB.tickMilestone(m.id, c.checked), function () { if (c.checked && window.confetti && !NP.reduce) window.confetti({ particleCount: 90, spread: 70 }); }); });
      add(miles, add(l, c, el("span", "", m.title)));
    });
    if (p.mine) add(miles, composer(t("pb.addMile"), 120, t("pb.add"), function (v) { return DB.addMilestone(p.id, v); }));

    var ups = section(t("pb.updates"));
    if (p.mine) add(ups, composer(t("pb.addUpdate"), 1000, t("pb.post"), function (v) { return DB.post("updates", p.id, v); }));
    d.updates.forEach(function (x) { add(ups, entry(x, "updates")); });

    var talk = section(t("pb.comments"));
    d.comments.forEach(function (x) { add(talk, entry(x, "comments")); });
    add(talk, composer(t("pb.addComment"), 500, t("pb.post"), function (v) { return DB.post("comments", p.id, v); }));

    var help = section(t("pb.helpers"));
    d.offers.forEach(function (o) { add(help, add(el("div", "entry"), el("div", "tag", "@" + o.handle + " · " + o.skill), o.note ? el("p", "", o.note) : null)); });
    if (!p.mine) {
      var f = el("form", "formgrid"), sk = input(t("pb.skill"), 40), nt = input(t("pb.note"), 300), go = NP.ib("button", "btn pri", t("pb.offer"), "team"); go.type = "submit"; sk.classList.add("full"); nt.classList.add("full");
      add(f, sk, nt, add(el("div", "full"), go));
      f.addEventListener("submit", function (e) { e.preventDefault(); if (!sk.value.trim()) return sk.focus(); DB.offer(p.id, sk.value.trim(), nt.value.trim()).then(function () { NP.toast(t("pb.offered")); render(); }).catch(say); });
      add(help, f);
    }
    add(root, add(el("div", "pcols"), add(el("div"), miles, ups), add(el("div"), talk, help)));
    var extra = el("div", "extras"); add(root, extra); if (window.NPX) window.NPX.project(p, extra, render);
    if (p.mine) { var det = el("details", "card"), sm = el("summary", "", t("pb.edit")); add(root, add(det, sm, form(p))); }
  }

  /* ---------- My Panel ---------- */
  function signIn() {
    root.textContent = ""; add(root, banner());
    var f = el("form", "card formgrid signin"); add(f, add(el("h3", "full", t("pn.signTitle"))));
    var i = input(t(DB.live ? "pn.email" : "pn.pick"), DB.live ? 120 : 24); i.classList.add("full"); if (DB.live) { i.type = "email"; i.autocomplete = "email"; i.required = true; }
    var go = NP.ib("button", "btn pri", t(DB.live ? "pn.send" : "pn.try"), "arrow"); go.type = "submit";
    var row = add(el("div", "row full"), go);
    if (!DB.live) add(row, btn(t("pn.tryAdmin"), "shield", function () { run(DB.previewSignIn(i.value || "moderator", true)); }));
    add(f, i, row, el("p", "note full", t("pn.consent")));
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!DB.live) return run(DB.previewSignIn(i.value, false));
      go.disabled = true; DB.signIn(i.value.trim()).then(function () { NP.toast(t("pn.sent")); f.appendChild(el("p", "verdict full", t("pn.sent"))); }).catch(function (e2) { go.disabled = false; say(e2); });
    });
    add(root, f);
    if (DB.providers) DB.providers().then(function (list) {
      if (!f.isConnected || !list.length) return;
      var box = el("div", "full oauth");
      list.forEach(function (p) { add(box, btn(t("pn.with." + p), "user", function () { DB.signInWith(p).catch(say); }, "pri")); });
      add(box, el("p", "note", t("pn.or")));
      f.insertBefore(box, i);
    });
  }
  function stat(n, label) { return add(el("div", "card stat"), el("b", "", String(n)), el("span", "", label)); }
  function renderPanel(mineTurn) {
    if (!me) return signIn();
    return Promise.all([DB.projects(), DB.notes(), DB.feed(), DB.top()]).then(function (r) {
      if (mineTurn !== turn) return;
      var all = r[0], notes = r[1], feed = r[2], top = r[3];
      var mine = all.filter(function (p) { return p.mine; }), following = all.filter(function (p) { return p.following; }), unread = notes.filter(function (n) { return !n.read; }).length;
      var fans = mine.reduce(function (s, p) { return s + p.followers; }, 0);
      root.textContent = ""; add(root, banner());
      var head = el("div", "card phero"), av = el("div", "face s2"); if (window.npcmeMascot) av.innerHTML = window.npcmeMascot(true, "me", false);
      var pub = link(t("tg.publicProfile"), "profile.html#" + me.handle, "user");
      var info = add(el("div"), el("h2", "", "@" + me.handle), me.bio ? el("p", "", me.bio) : null,
        add(el("div", "row"), link(t("pb.new"), "projects.html#new", "pen", "pri"), pub, me.admin ? link(t("nav.admin"), "admin.html", "shield") : null, btn(t("pn.signOut"), "lock", function () { run(DB.signOut()); })));
      add(root, add(head, av, info));
      var lvl = el("div"); add(info, lvl); if (window.NPX && window.NPX.level) window.NPX.level(me.handle, lvl);
      var tabs = el("div", "chips tabs");
      ["home", "mine", "follow", "notes", "games", "profile"].forEach(function (k) { add(tabs, btnChip(t("pn.t." + k) + (k === "notes" && unread ? " (" + unread + ")" : ""), tab === k, function () { tab = k; render(); })); });
      add(root, tabs);
      if (tab === "home") {
        var start = el("div", "extras"); add(root, start); firstSteps(start);
        add(root, add(el("div", "row"), link(t("nav.chat"), "chat.html", "team", "pri"), link(t("nav.people"), "people.html", "user"), link(t("nav.arena"), "arena.html", "swords", "pri"), link(t("nav.canvas"), "canvas.html", "palette"), link(t("nav.challenge"), "challenge.html", "trophy"), link(t("nav.story"), "story.html", "scroll")));
        add(root, add(el("div", "stats"), stat(mine.length, t("pn.s.mine")), stat(following.length, t("pn.s.follow")), stat(fans, t("pn.s.fans")), stat(unread, t("pn.s.new"))));
        var owned = 0; try { owned = Object.keys(NP.cards.state().own).length; } catch (e) {}
        var got = { spark: mine.length > 0, watch: following.length >= 3, crowd: fans >= 5, build: mine.some(function (p) { return p.done > 0; }), cards: owned >= 5 };
        var bx = section(t("pn.badges")), bl = el("div", "badges2");
        Object.keys(got).forEach(function (k) { add(bl, NP.ib("span", "bdg" + (got[k] ? " on" : ""), t("bg." + k), got[k] ? "trophy" : "lock")); });
        add(root, add(bx, bl));
      } else if (tab === "mine") add(root, grid(mine, "pn.noMine"));
      else if (tab === "follow") {
        var fx = section(t("pb.updates"));
        feed.forEach(function (x) { var a = el("a", "", x.title); a.href = "projects.html#p=" + x.project_id; add(fx, add(el("div", "entry"), a, el("div", "tag", "@" + x.handle + " · " + when(x.created_at)), el("p", "", x.body))); });
        add(root, feed.length ? fx : null, grid(following, "pn.noFollow"));
      } else if (tab === "notes") {
        var nx = section(t("pn.t.notes"));
        notes.forEach(function (n) { var a = el("a", "note-row" + (n.read ? "" : " new")); a.href = n.project_id ? "projects.html#p=" + n.project_id : /^(duel|gift|trade)$/.test(n.kind) ? "arena.html" : n.kind === "star" ? "profile.html#" + me.handle : "people.html"; add(nx, add(a, el("b", "", t("nt." + n.kind)), el("span", "", n.title || ""), el("small", "", when(n.created_at)))); });
        if (!notes.length) add(nx, el("p", "verdict", t("pn.noNotes")));
        add(root, add(nx, unread ? btn(t("pn.markRead"), "check", function () { run(DB.readNotes()); }) : null));
      } else if (tab === "games") renderGames(top);
      else renderProfile();
    });
  }
  /* a short path for new members; hidden once everything is done */
  function firstSteps(box) {
    if (!DB.rpc) return;
    DB.rpc("inbox").then(function (d) {
      if (!d || !box.isConnected) return;
      var steps = [["name", "account.html"], ["chat", "chat.html"], ["pixel", "canvas.html"], ["story", "story.html"], ["challenge", "challenge.html"], ["project", "projects.html"]];
      var done = steps.filter(function (s) { return d.steps[s[0]]; }).length;
      if (done === steps.length) return;
      var s = section(t("fs.title") + " · " + done + "/" + steps.length); add(s, bar(done, steps.length));
      steps.forEach(function (x) {
        var a = link(t("fs." + x[0]), x[1], d.steps[x[0]] ? "check" : "arrow", "step" + (d.steps[x[0]] ? " ok" : ""));
        if (x[0] === "name") a.addEventListener("click", function (e) { e.preventDefault(); tab = "profile"; render(); });
        add(s, a);
      });
      add(box, s);
    }).catch(function () {});
  }
  function renderGames(top) {
    var sv = section(t("pn.saveTitle")), out = el("div", "row");
    add(sv, el("p", "", t(DB.live ? "pn.saveHow" : "pn.savePreview")));
    function result(r) {
      if (r === "restored") return location.reload();
      NP.toast(t("sy." + r));
      if (r === "conflict") {
        out.textContent = "";
        add(out, el("p", "verdict", t("sy.conflict")), btn(t("sy.up"), "upload", function () { if (confirm(t("sy.sure"))) DB.sync("up").then(result).catch(say); }), btn(t("sy.down"), "download", function () { if (confirm(t("sy.sure"))) DB.sync("down").then(result).catch(say); }));
      }
    }
    if (DB.live) add(sv, btn(t("pn.syncNow"), "upload", function () { DB.sync().then(result).catch(say); }, "pri"), out);
    add(sv, add(el("div", "row"), link(t("nav.cards"), "cards.html", "cards"), link(t("nav.game"), "game.html", "swords"), link(t("nav.hub"), "awaken.html", "eye")));
    var sc = section(t("pn.scores")), seen = {};
    top.forEach(function (s) { (seen[s.game] = seen[s.game] || []).push(s); });
    Object.keys(seen).forEach(function (g) { add(sc, el("h4", "", g)); var ol = el("ol"); seen[g].slice(0, 5).forEach(function (s) { add(ol, el("li", "", "@" + s.handle + " · " + s.score)); }); add(sc, ol); });
    if (!top.length) add(sc, el("p", "verdict", t("pn.noScores")));
    add(root, sv, add(sc, el("p", "note", t("pn.scoresNote"))));
  }
  function renderProfile() {
    var f = el("form", "card formgrid"), h = input("handle", 24, me.handle), b = input(t("pn.bio"), 300, me.bio, true), s = input(t("pn.skills"), 200, me.skills), go = NP.ib("button", "btn pri", t("pn.save"), "check"); go.type = "submit";
    [h, b, s].forEach(function (x) { x.classList.add("full"); }); add(f, h, b, s, add(el("div", "full"), go));
    f.addEventListener("submit", function (e) { e.preventDefault(); run(DB.saveProfile({ handle: h.value.trim(), bio: b.value.trim(), skills: s.value.trim() }), function () { NP.toast(t("pn.saved")); }); });
    var badges = el("div", "extras"); add(root, badges); if (window.NPX && window.NPX.badgePicker) window.NPX.badgePicker(badges, me.handle);
    add(root, f, add(el("div", "row"),
      btn(t("pn.export"), "download", function () { DB.exportData().then(function (d) { var a = el("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: "application/json" })); a.download = "npcme-my-data.json"; document.body.appendChild(a); a.click(); a.remove(); }).catch(say); }),
      btn(t("pn.delete"), "close", function () { if (prompt(t("pn.deleteSure")) === "DELETE") run(DB.deleteAccount()); }, "danger")));
  }

  /* ---------- admin ---------- */
  function renderAdmin(mineTurn) {
    root.textContent = ""; add(root, banner());
    if (!me || !me.admin) { add(root, el("p", "verdict", t("ad.denied")), link(t("nav.panel"), "account.html", "user", "pri")); return; }
    return DB.queue().then(function (q) {
      if (mineTurn !== turn) return;
      function list(title, items, make) { var s = section(title + " (" + items.length + ")"); items.forEach(function (x) { add(s, make(x)); }); if (!items.length) add(s, el("p", "verdict", t("ad.none"))); add(root, s); }
      function decide(kind, x) { return add(el("div", "row"), btn(t("ad.approve"), "check", function () { run(DB.moderate(kind, x.id, "approved")); }, "pri"), btn(t("ad.hide"), "close", function () { run(DB.moderate(kind, x.id, "hidden")); })); }
      list(t("ad.projects"), q.projects, function (p) { return add(el("div", "entry"), el("div", "tag", "#" + p.id + " · @" + p.handle + " · " + p.cat), el("h3", "", p.title), el("p", "", p.summary), p.need ? el("p", "proj-help", p.need) : null, decide("projects", p)); });
      list(t("ad.wall"), q.wall, function (w) { return add(el("div", "entry"), el("div", "tag", "@" + w.handle + " · " + w.cat), el("p", "", w.body), decide("wall", w)); });
      list(t("ad.reports"), q.reports, function (r) {
        return add(el("div", "entry"), el("div", "tag", r.kind + " #" + r.target), el("p", "", r.text), add(el("div", "row"),
          btn(t("ad.hide"), "close", function () { run(DB.moderate(r.kind, r.target, "hidden").then(function () { return DB.clearReport(r.id); })); }, "pri"),
          btn(t("ad.dismiss"), "check", function () { run(DB.clearReport(r.id)); })));
      });
      var bx = section(t("ad.ban")); add(bx, composer("handle", 24, t("ad.banBtn"), function (v) { return DB.ban(v.replace(/^@/, "")).then(function () { NP.toast(t("ad.banned")); }); })); add(root, bx);
      var dx = section(t("ad.donate")), f = el("form", "composer"), id = input(t("ad.pid"), 12), url = input(t("ad.url"), 300), go = NP.ib("button", "btn", t("pn.save"), "check"); go.type = "submit"; add(f, id, url, go);
      f.addEventListener("submit", function (e) { e.preventDefault(); if (!/^\d+$/.test(id.value.trim())) return id.focus(); run(DB.setDonate(+id.value, url.value.trim()), function () { NP.toast(t("pn.saved")); }); });
      add(root, add(dx, f));
      var extra = el("div", "extras"); add(root, extra); if (window.NPX) window.NPX.admin(extra, render);
    });
  }

  function render() {
    var mineTurn = ++turn;
    return DB.me().then(function (u) {
      if (mineTurn !== turn) return;
      me = u;
      return page === "projects" ? renderBoard(mineTurn) : page === "admin" ? renderAdmin(mineTurn) : renderPanel(mineTurn);
    }).catch(function (e) { if (mineTurn !== turn) return; root.textContent = ""; add(root, el("p", "verdict", t("er." + e.message, "") || t("er.server")), link(t("pb.back"), "projects.html", "arrow")); });
  }
  window.addEventListener("hashchange", function () { render().then(function () { window.scrollTo(0, 0); }); });
  NP.onLang(render);
  NP.init(); render();
  /* a cancelled or failed Google / X sign-in comes back with the reason in the address */
  var failed = /[?&#]error_description=([^&]*)/.exec(location.search + location.hash);
  if (failed) NP.toast(decodeURIComponent(failed[1].replace(/\+/g, " ")).slice(0, 160));
})();
