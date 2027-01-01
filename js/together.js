/* Together features: Living Crowd + meter (home), Canvas, Weekly Challenge, Endless Story, public profiles,
   project crews and pictures, and their moderation. Data goes through database functions only (DB.rpc).
   All member text is written with textContent. */
(function () {
  "use strict";
  var NP = window.NPCME, t = NP.t, DB = window.NPDB;
  var page = document.body.getAttribute("data-page");
  var COLORS = ["#ffffff", "#9b9b9b", "#141414", "#3aa0e8", "#7df9ff", "#ffd24a", "#46d17a", "#ff4fd8", "#ff5a5a", "#ff9d3c", "#8a5cf6", "#6b4a2b"];
  var W = 64, H = 36, color = 3, cursor = { x: 32, y: 18 }, playing = 0, drawn = 0;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) { e.textContent = text; e.setAttribute("dir", "auto"); } return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  function btn(label, icon, fn, cls) { var b = NP.ib("button", "btn" + (cls ? " " + cls : ""), label, icon); b.addEventListener("click", fn); return b; }
  function link(label, href, cls) { var a = el("a", cls || "", label); a.href = href; return a; }
  function who(handle) { return link("@" + handle, "profile.html#" + encodeURIComponent(handle), "who"); }
  function section(title) { var s = el("section", "card psec"); if (title) add(s, el("h3", "", title)); return s; }
  function field(ph, max, multi) { var i = el(multi ? "textarea" : "input"); if (!multi) i.type = "text"; i.placeholder = ph; i.setAttribute("aria-label", ph); i.maxLength = max; i.setAttribute("dir", "auto"); return i; }
  function say(e) { NP.toast(t("er." + (e && e.message), "") || t("er.server")); if (e && e.message === "signin") setTimeout(function () { location.href = "account.html"; }, 1200); }
  function call(name, args) { return DB.rpc ? DB.rpc(name, args) : Promise.reject(new Error("upgrade")); }
  function act(name, args, then) { return call(name, args).then(then).catch(say); }
  /* load, then draw into box; explain instead of failing when the feature is not installed yet */
  function load(box, name, args, draw) {
    var mine = ++drawn;
    return call(name, args).then(function (d) { if (mine !== drawn) return; box.textContent = ""; draw(d); })
      .catch(function (e) { if (mine !== drawn) return; box.textContent = ""; add(box, el("p", "card verdict", t("er." + e.message, "") || t("er.server"))); });
  }
  function form(inputs, label, submit) {
    var f = el("form", "composer"), go = NP.ib("button", "btn pri", label, "arrow"); go.type = "submit";
    inputs.forEach(function (i) { add(f, i); }); add(f, go);
    f.addEventListener("submit", function (e) { e.preventDefault(); if (!inputs[0].value.trim()) return inputs[0].focus(); go.disabled = true; submit().then(refresh).catch(function (x) { go.disabled = false; say(x); }); });
    return f;
  }

  /* ---------- Together Canvas ---------- */
  function canvasPage(root) {
    return load(root, "canvas", {}, function (d) {
      var cells = {}; d.pixels.forEach(function (p) { cells[p[0] + "," + p[1]] = { c: p[2], by: p[3] }; });
      var left = d.left, cv = el("canvas", "tcanvas"), ctx = cv.getContext("2d"), S = 12;
      cv.width = W * S; cv.height = H * S; cv.tabIndex = 0; cv.setAttribute("role", "application"); cv.setAttribute("aria-label", t("tg.canvasHelp"));
      var info = el("p", "verdict", ""), status = el("p", "tag", "");
      function cell(x, y, c) { ctx.fillStyle = c < 0 ? ((x + y) % 2 ? "#12141a" : "#161922") : COLORS[c]; ctx.fillRect(x * S, y * S, S, S); }
      function paint() { for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var p = cells[x + "," + y]; cell(x, y, p ? p.c : -1); } ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.strokeRect(cursor.x * S + 1, cursor.y * S + 1, S - 2, S - 2); }
      function note() { info.textContent = left === null ? t("tg.signToPaint") : t("tg.left") + " " + left; var p = cells[cursor.x + "," + cursor.y]; status.textContent = "(" + (cursor.x + 1) + ", " + (cursor.y + 1) + ")" + (p ? " · @" + p.by : ""); }
      function place() {
        if (playing) return;
        if (left === null) return say(new Error("signin"));
        var x = cursor.x, y = cursor.y, c = color;
        act("place_pixel", { px: x, py: y, pc: c }, function (n) { left = n; cells[x + "," + y] = { c: c, by: t("tg.you") }; paint(); note(); if (window.NPCME_SFX) window.NPCME_SFX.play("click"); });
      }
      function stop() { clearInterval(playing); playing = 0; }
      cv.addEventListener("click", function (e) {
        var r = cv.getBoundingClientRect(), x = Math.min(W - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * W))), y = Math.min(H - 1, Math.max(0, Math.floor((e.clientY - r.top) / r.height * H)));
        var again = x === cursor.x && y === cursor.y; cursor = { x: x, y: y }; paint(); note(); if (again) place(); /* first tap selects, second tap paints */
      });
      cv.addEventListener("keydown", function (e) {
        var m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (m) { cursor = { x: (cursor.x + m[0] + W) % W, y: (cursor.y + m[1] + H) % H }; paint(); note(); e.preventDefault(); }
        else if (e.key === "Enter" || e.key === " ") { place(); e.preventDefault(); }
      });
      var pal = el("div", "palette");
      COLORS.forEach(function (hex, i) { var b = el("button", i === color ? "on" : ""); b.type = "button"; b.style.background = hex; b.setAttribute("aria-label", t("tg.colour") + " " + (i + 1)); b.setAttribute("aria-pressed", i === color);
        b.addEventListener("click", function () { color = i; Array.prototype.forEach.call(pal.children, function (x, j) { x.className = j === i ? "on" : ""; x.setAttribute("aria-pressed", j === i); }); }); add(pal, b); });
      var replay = btn(t("tg.replay"), "loop", function () {
        stop();
        act("canvas_history", {}, function (log) {
          var i = 0, step = Math.max(1, Math.ceil(log.length / 250));
          for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) cell(x, y, -1);
          playing = setInterval(function () { for (var k = 0; k < step && i < log.length; k++, i++) cell(log[i][0], log[i][1], log[i][2]); if (i >= log.length || !cv.isConnected) { stop(); paint(); } }, 30);
        });
      });
      var save = btn(t("tg.savePic"), "download", function () { NP.download(cv, "npcme-together.png"); });
      var shareIt = btn(t("sh.share"), "share", function () { NP.share({ text: t("tg.canvasS"), url: NP.abs("canvas.html"), canvas: cv, name: "npcme-together.png" }); });
      add(root, el("p", "", t("tg.canvasHelp")), add(el("div", "cvwrap"), cv), status, pal, info, add(el("div", "row"), btn(t("tg.place"), "pen", place, "pri"), replay, save, shareIt, btn(t("tg.refresh"), "loop", refresh)));
      paint(); note();
    });
  }

  /* ---------- Weekly Challenge ---------- */
  var withPicture = {};
  function picture(id, alt) {
    var box = el("div");
    if (withPicture[id]) call("entry_image", { e: id }).then(function (d) { if (d && /^data:image\/jpeg;base64,/.test(d)) { var im = el("img", "projpic"); im.src = d; im.alt = alt; add(box, im); } }).catch(function () {});
    return box;
  }
  function entryForm(challenge) {
    var i = field(t("tg.yourEntry"), 600, true), file = el("input"); file.type = "file"; file.accept = "image/*"; file.setAttribute("aria-label", t("tg.addPic"));
    var f = form([i], t("tg.enter"), function () {
      var chosen = file.files[0];
      if (!chosen) return call("enter_challenge", { c: challenge, b: i.value.trim() });
      return shrink(chosen).then(function (d) { return call("enter_with_image", { c: challenge, b: i.value.trim(), d: d }); });
    });
    f.insertBefore(add(el("label", "filepick"), el("span", "", t("tg.addPic")), file), f.lastChild);
    return f;
  }
  function challengePage(root) {
    return call("entries_with_image", {}).catch(function () { return []; }).then(function (ids) {
    withPicture = {}; (Array.isArray(ids) ? ids : []).forEach(function (id) { withPicture[id] = 1; });
    return load(root, "arena", {}, function (list) {
      if (!list.length) add(root, el("p", "card verdict", t("tg.noChallenge")));
      list.forEach(function (c, n) {
        var s = section(c.title), best = !c.open && c.entries.filter(function (e) { return e.status === "approved"; })[0];
        add(s, el("p", "", c.brief), add(el("div", "row"), NP.shareBtn(c.title + " · NPCme " + t("tg.chT"), "challenge.html")), el("div", "tag", c.open ? t("tg.ends") + " " + new Date(c.ends).toLocaleString(NP.lang === "ar" ? "ar-QA" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : t("tg.closed")));
        if (best) add(s, add(el("div", "winner"), NP.ib("b", "", t("tg.winner"), "trophy"), who(best.handle), el("p", "", best.body), picture(best.id, best.body)));
        c.entries.forEach(function (e) {
          var d = el("div", "entry"); add(d, add(el("div", "tag"), who(e.handle)), el("p", "", e.body), picture(e.id, e.body));
          if (e.status !== "approved") add(d, el("span", "pill active", t("nt." + e.status)));
          else {
            var row = el("div", "row"); add(row, el("span", "tag", e.votes + " " + t("tg.votes")));
            if (c.open && !e.mine) add(row, btn(c.my_vote === e.id ? t("tg.voted") : t("tg.vote"), "vote", function () { act("vote_entry", { e: e.id }, refresh); }, c.my_vote === e.id ? "pri" : ""));
            add(row, NP.shareBtn("@" + e.handle + " · " + c.title + ": " + e.body.slice(0, 160), "challenge.html", "linkbtn")); if (!e.mine) add(row, flagBtn("entry", e.id)); add(d, row);
          }
          add(s, d);
        });
        if (c.open && !c.entries.some(function (e) { return e.mine; })) add(s, entryForm(c.id));
        if (n === 0 || c.open) add(root, s); else { var det = el("details", "card"); add(det, el("summary", "", c.title), s); add(root, det); }
      });
      DB.me().then(function (me) {
        if (!root.isConnected) return;
        if (!me || !me.admin) { /* say why there is no "new challenge" form */
          add(root, add(el("p", "note", me ? t("tg.signedAs") + " @" + me.handle + ". " + t("tg.adminOnly") : t("tg.notSigned") + " "), link(t("nav.panel"), "account.html", "who")));
          return;
        }
        var s = section(t("tg.newChallenge")), ti = field(t("pb.title_"), 90), br = field(t("tg.brief"), 500, true), dd = field(t("tg.days"), 2); dd.value = "7";
        add(root, add(s, form([ti, br, dd], t("tg.open"), function () { return call("new_challenge", { t: ti.value.trim(), b: br.value.trim(), days: parseInt(dd.value, 10) || 7 }); })));
      }).catch(say);
    });
    });
  }
  function flagBtn(kind, id) { var b = el("button", "linkbtn", t("pb.report")); b.type = "button"; b.addEventListener("click", function () { act("flag", { k: kind, t: id }, function () { NP.toast(t("pb.reported")); }); }); return b; }

  /* ---------- Endless Story ---------- */
  function storyPage(root) {
    return load(root, "story", {}, function (d) {
      var s = section(t("tg.theStory")), text = el("div", "storytext");
      add(text, el("p", "", t("tg.opening")));
      d.story.forEach(function (l) { var p = el("p", "", l.body + " "); add(p, who(l.handle)); add(text, p); });
      add(root, add(s, text, NP.shareBtn(t("tg.stT") + ": " + (d.story.length ? d.story[d.story.length - 1].body : t("tg.opening")), "story.html")));
      var today = section(t("tg.nextLine"));
      add(today, el("p", "note", t("tg.storyHow")));
      d.today.forEach(function (l) {
        var row = el("div", "row"); add(row, el("span", "tag", l.votes + " " + t("tg.votes")), who(l.handle));
        if (!l.mine) add(row, btn(d.my_vote === l.id ? t("tg.voted") : t("tg.vote"), "vote", function () { act("vote_line", { l: l.id }, refresh); }, d.my_vote === l.id ? "pri" : ""), flagBtn("line", l.id));
        add(row, NP.shareBtn(l.body, "story.html", "linkbtn"));
        add(today, add(el("div", "entry"), el("p", "", l.body), row));
      });
      if (!d.today.some(function (l) { return l.mine; })) { var i = field(t("tg.yourLine"), 200); add(today, form([i], t("pb.post"), function () { return call("add_line", { b: i.value.trim() }); })); }
      add(root, today);
    });
  }

  /* ---------- public profile ---------- */
  function profilePage(root) {
    var h = ""; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) {}
    if (!/^[A-Za-z0-9_]{3,24}$/.test(h)) { root.textContent = ""; add(root, el("p", "card verdict", t("tg.pickProfile")), link(t("nav.crowd"), "index.html#crowd", "btn pri")); return; }
    return load(root, "public_profile", { h: h }, function (p) {
      if (!p) { add(root, el("p", "card verdict", t("er.notfound"))); return; }
      var head = el("div", "card phero"), face = el("div", "face s2"); if (window.npcmeMascot) face.innerHTML = window.npcmeMascot(true, "pf", p.wins > 0);
      var info = add(el("div"), el("h2", "", "@" + p.handle), p.bio ? el("p", "", p.bio) : null, p.skills ? el("p", "proj-help", p.skills) : null,
        add(el("div", "row"), NP.shareBtn("@" + p.handle + " · NPCme", "profile.html#" + p.handle)));
      add(root, add(head, face, info));
      var social = el("div", "extras"); add(info, social); if (window.NPX && window.NPX.profile) window.NPX.profile(p, social);
      var lvl = el("div"); add(info, lvl); if (window.NPX && window.NPX.level) DB.me().then(function (u) { window.NPX.level(p.handle, lvl, !!u && u.handle !== p.handle); }).catch(function () {});
      var stats = el("div", "stats");
      [["pn.s.mine", p.projects.length], ["pn.s.fans", p.followers], ["tg.helped", p.helped], ["tg.pixels", p.pixels], ["tg.lines", p.lines], ["tg.wins", p.wins]].forEach(function (x) { add(stats, add(el("div", "card stat"), el("b", "", String(x[1])), el("span", "", t(x[0])))); });
      add(root, stats);
      var got = { spark: p.projects.length > 0, crowd: p.followers >= 5, build: p.milestones > 0, help: p.helped > 0, win: p.wins > 0 }, bx = section(t("pn.badges")), bl = el("div", "badges2");
      Object.keys(got).forEach(function (k) { add(bl, NP.ib("span", "bdg" + (got[k] ? " on" : ""), t("bg." + k), got[k] ? "trophy" : "lock")); });
      add(root, add(bx, bl));
      if (p.projects.length) { var pr = section(t("pn.t.mine")); p.projects.forEach(function (j) { add(pr, add(el("div", "entry"), link(j.title, "projects.html#p=" + j.id))); }); add(root, pr); }
    });
  }

  /* ---------- home: Together Meter + Living Crowd ---------- */
  function homeCrowd() {
    var box = document.getElementById("crowdBox"), sec = document.getElementById("crowd"); if (!box || !sec) return;
    Promise.all([call("together_stats", {}), call("crowd", {})]).then(function (r) {
      var s = r[0], names = r[1]; box.textContent = ""; sec.hidden = false;
      var meter = el("div", "stats");
      ["members", "projects", "milestones", "offers", "pixels", "lines"].forEach(function (k) { add(meter, add(el("div", "card stat"), el("b", "", String(s[k])), el("span", "", t("tg.m." + k)))); });
      var grid = el("div", "crowdgrid"), slots = Math.max(60, Math.ceil((names.length + 12) / 12) * 12);
      var awake = window.npcmeMascot ? window.npcmeMascot(true, "ca", false) : "", asleep = window.npcmeMascot ? window.npcmeMascot(false, "cz", false) : "";
      for (var i = 0; i < slots; i++) {
        var a = el("a", "soul" + (i < names.length ? " up" : ""));
        a.innerHTML = i < names.length ? awake : asleep;
        if (i < names.length) { a.href = "profile.html#" + encodeURIComponent(names[i]); a.title = "@" + names[i]; a.setAttribute("aria-label", "@" + names[i]); }
        else { a.href = "account.html"; a.title = t("tg.wakeOne"); a.setAttribute("aria-label", t("tg.wakeOne")); a.tabIndex = i === names.length ? 0 : -1; }
        add(grid, a);
      }
      add(box, meter, grid, add(el("div", "row"), link(t("tg.wakeOne"), "account.html", "btn pri"), link(t("nav.canvas"), "canvas.html", "btn"), link(t("nav.challenge"), "challenge.html", "btn"), link(t("nav.story"), "story.html", "btn"), NP.shareBtn(t("tg.crowdS"), "index.html#crowd")));
    }).catch(function () { sec.hidden = true; });
  }

  /* ---------- project page: picture and crew (called by panel.js) ---------- */
  function shrink(file) {
    return new Promise(function (res, rej) {
      if (!/^image\//.test(file.type) || file.size > 8 * 1024 * 1024) return rej(new Error("invalid"));
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var k = Math.min(1, 800 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas"), q = 0.8, out;
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        do { out = c.toDataURL("image/jpeg", q); q -= 0.15; } while (out.length > 190000 && q > 0.2);
        URL.revokeObjectURL(url); out.length > 200000 ? rej(new Error("invalid")) : res(out);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error("invalid")); };
      img.src = url;
    });
  }
  function projectExtras(p, box, rerender) {
    if (!DB.rpc) return;
    call("project_extras", { p: p.id }).then(function (x) {
      if (!box.isConnected) return;
      if (x.image || p.mine) {
        var pic = section(x.image ? null : t("tg.picture"));
        if (x.image && /^data:image\/jpeg;base64,/.test(x.image.data)) { var im = el("img", "projpic"); im.src = x.image.data; im.alt = p.title; add(pic, im); if (x.image.status !== "approved") add(pic, el("span", "pill active", t("nt.pending"))); }
        if (p.mine) {
          var f = el("input"); f.type = "file"; f.accept = "image/*"; f.setAttribute("aria-label", t("tg.picture"));
          f.addEventListener("change", function () { if (f.files[0]) shrink(f.files[0]).then(function (d) { return call("set_image", { p: p.id, d: d }); }).then(rerender).catch(say); });
          add(pic, add(el("div", "row"), f, x.image ? btn(t("tg.remove"), "close", function () { act("set_image", { p: p.id, d: "" }, rerender); }) : null), el("p", "note", t("tg.picNote")));
        }
        add(box, pic);
      }
      if (x.roles.length || p.mine) {
        var crew = section(t("tg.crew"));
        x.roles.forEach(function (r) {
          var d = el("div", "entry"), line = add(el("div", "row"), el("b", "", r.title));
          r.crew.forEach(function (h) { add(line, who(h)); });
          if (p.mine) add(line, btn(t("tg.remove"), "close", function () { act("remove_role", { r: r.id }, rerender); }));
          add(d, line);
          r.waiting.forEach(function (a) { add(d, add(el("div", "row"), who(a.handle), el("span", "", a.note), btn(t("tg.accept"), "check", function () { act("decide_join", { a: a.id, yes: true }, rerender); }, "pri"), btn(t("tg.decline"), "close", function () { act("decide_join", { a: a.id, yes: false }, rerender); }))); });
          if (!p.mine) {
            if (r.mine) add(d, el("span", "pill active", t("tg.app." + r.mine)));
            else { var n = field(t("tg.why"), 300), fm = el("form", "composer"), go = NP.ib("button", "btn", t("tg.join"), "team"); go.type = "submit"; add(fm, n, go);
              fm.addEventListener("submit", function (e) { e.preventDefault(); act("join_role", { r: r.id, n: n.value.trim() }, rerender); }); add(d, fm); }
          }
          add(crew, d);
        });
        if (p.mine) { var ri = field(t("tg.roleName"), 40), rf = el("form", "composer"), rg = NP.ib("button", "btn", t("pb.add"), "arrow"); rg.type = "submit"; add(rf, ri, rg);
          rf.addEventListener("submit", function (e) { e.preventDefault(); if (ri.value.trim().length < 2) return ri.focus(); act("add_role", { p: p.id, t: ri.value.trim() }, rerender); }); add(crew, rf); }
        add(box, crew);
      }
    }).catch(function () {});
  }

  /* ---------- admin page additions (called by panel.js) ---------- */
  function adminExtras(box, rerender) {
    if (!DB.rpc) return;
    call("mod_queue", {}).then(function (q) {
      if (!box.isConnected) return;
      function row(kind, id) { return add(el("div", "row"), btn(t("ad.approve"), "check", function () { act("moderate_extra", { k: kind, t: id, yes: true }, rerender); }, "pri"), btn(t("ad.hide"), "close", function () { act("moderate_extra", { k: kind, t: id, yes: false }, rerender); })); }
      function list(title, items, make) { var s = section(title + " (" + items.length + ")"); items.forEach(function (x) { add(s, make(x)); }); if (!items.length) add(s, el("p", "verdict", t("ad.none"))); add(box, s); }
      call("entries_with_image", {}).catch(function () { return []; }).then(function (ids) {
        if (!box.isConnected) return;
        withPicture = {}; (Array.isArray(ids) ? ids : []).forEach(function (id) { withPicture[id] = 1; });
        list(t("tg.entries"), q.entries, function (e) { return add(el("div", "entry"), add(el("div", "tag"), who(e.handle)), el("p", "", e.body), picture(e.id, e.body), row("entry", e.id)); });
      });
      list(t("tg.pictures"), q.images, function (i) { var d = el("div", "entry"), im = el("img", "projpic"); if (/^data:image\/jpeg;base64,/.test(i.data)) im.src = i.data; im.alt = i.title; return add(d, el("p", "", "#" + i.id + " " + i.title), im, row("image", i.id)); });
      list(t("tg.flagged"), q.flags, function (f) { return add(el("div", "entry"), el("div", "tag", f.kind + " #" + f.id), el("p", "", f.body), row(f.kind, f.id)); });
      var w = section(t("tg.wipe")), i = field("handle", 24);
      add(box, add(w, form([i], t("tg.remove"), function () { return call("wipe_painter", { h: i.value.trim().replace(/^@/, "") }).then(function () { NP.toast(t("pn.saved")); }); })));
    }).catch(function () {});
  }
  window.NPX = { project: projectExtras, admin: adminExtras };

  var PAGES = { canvas: canvasPage, challenge: challengePage, story: storyPage, profile: profilePage };
  function refresh() {
    if (document.getElementById("crowd")) return homeCrowd();
    if (PAGES[page]) return PAGES[page](document.getElementById("app"));
    window.dispatchEvent(new Event("npcme:refresh"));
  }
  var home = !!document.getElementById("crowd");
  if (PAGES[page] || home) {
    NP.onLang(refresh);
    window.addEventListener("hashchange", function () { if (page === "profile") refresh(); });
    if (!home) NP.init();
    refresh();
  }
})();
