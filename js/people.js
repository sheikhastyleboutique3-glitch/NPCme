/* Talent badges (chosen by each member), friends and the People page. Member text only goes in through textContent. */
(function () {
  "use strict";
  var NP = window.NPCME, t = NP.t, DB = window.NPDB;
  var BADGES = { designer: "pen", developer: "code", coder: "scan", donor: "heart", supporter: "team", music: "volume", artist: "palette", animator: "sparkle", video: "camera", writer: "doc", translator: "globe", marketer: "bolt", idea: "eye", gamer: "swords", tester: "shield", builder: "apps", teacher: "scroll", photographer: "image", voice: "mic" };
  var NPX = (window.NPX = window.NPX || {});
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) { e.textContent = text; e.setAttribute("dir", "auto"); } return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  function btn(label, icon, fn, cls) { var b = NP.ib("button", cls === undefined ? "btn" : cls, label, icon); b.addEventListener("click", fn); return b; }
  function say(e) { NP.toast(t("er." + (e && e.message), "") || t("er.server")); if (e && e.message === "signin") setTimeout(function () { location.href = "account.html"; }, 1200); }
  function rpc(n, a) { return DB.rpc ? DB.rpc(n, a) : Promise.reject(new Error("upgrade")); }
  function chips(list) { var d = el("div", "tbadges"); (list || []).forEach(function (k) { if (BADGES[k]) add(d, NP.ib("span", "tbadge b-" + k, t("tb." + k), BADGES[k])); }); return d; }

  /* buttons that depend on how you know this person */
  function actions(m, redraw) {
    var row = el("div", "row"), h = m.handle;
    function go(name, args) { rpc(name, args).then(redraw).catch(say); }
    if (m.me) return row;
    if (m.state === "friend") add(row, btn(t("fr.message"), "team", function () { rpc("direct_room", { h: h }).then(function (id) { location.href = "chat.html#r=" + id; }).catch(say); }, "btn pri"),
      btn(t("fr.remove"), "close", function () { if (confirm(t("fr.removeSure"))) go("friend_remove", { h: h }); }, "linkbtn"));
    else if (m.state === "asked") add(row, btn(t("tg.accept"), "check", function () { go("friend_answer", { h: h, yes: true }); }, "btn pri"), btn(t("tg.decline"), "close", function () { go("friend_answer", { h: h, yes: false }); }));
    else if (m.state === "sent") add(row, el("span", "pill active", t("fr.sent")), btn(t("fr.cancel"), "close", function () { go("friend_remove", { h: h }); }, "linkbtn"));
    else add(row, btn(t("fr.add"), "user", function () { go("friend_ask", { h: h }); }));
    return row;
  }
  function card(m, redraw) {
    var a = el("article", "card person"), head = el("div", "phead2"), face = el("div", "face s2");
    if (window.npcmeMascot) { face.innerHTML = window.npcmeMascot(true, "pp", false); face.style.filter = "hue-rotate(" + (NP.fnv(m.handle) % 360) + "deg)"; }
    var link = el("a", "who", "@" + m.handle); link.href = "profile.html#" + m.handle;
    add(a, add(head, face, add(el("div"), link)), chips(m.badges), m.bio ? el("p", "", m.bio) : null, actions(m, redraw));
    return a;
  }

  /* on a public profile page */
  NPX.profile = function (p, box) {
    function draw() { rpc("member", { h: p.handle }).then(function (m) { if (!m || !box.isConnected) return; box.textContent = ""; add(box, chips(m.badges), actions(m, draw)); }).catch(function () {}); }
    draw();
  };

  /* in My Panel > Profile */
  NPX.badgePicker = function (box, handle) {
    rpc("member", { h: handle }).then(function (m) {
      if (!m || !box.isConnected) return;
      var chosen = (m.badges || []).slice(), s = add(el("section", "card psec"), el("h3", "", t("tb.title")), el("p", "note", t("tb.how"))), grid = el("div", "tbadges");
      Object.keys(BADGES).forEach(function (k) {
        var b = btn(t("tb." + k), BADGES[k], function () {
          var i = chosen.indexOf(k);
          if (i !== -1) chosen.splice(i, 1); else if (chosen.length >= 6) return NP.toast(t("tb.max")); else chosen.push(k);
          b.classList.toggle("on", i === -1); b.setAttribute("aria-pressed", i === -1);
        }, "tbadge pick b-" + k + (chosen.indexOf(k) !== -1 ? " on" : ""));
        b.setAttribute("aria-pressed", chosen.indexOf(k) !== -1); add(grid, b);
      });
      add(s, grid, add(el("div", "row"), btn(t("tb.save"), "check", function () { rpc("set_badges", { list: chosen }).then(function () { NP.toast(t("pn.saved")); }).catch(say); }, "btn pri")));
      add(box, s);
    }).catch(function () {});
  };

  /* ---------- People page ---------- */
  var root = document.getElementById("app");
  if (document.body.getAttribute("data-page") !== "people") return;
  var query = "", badge = "", turn = 0, timer = 0;
  function render() {
    root.textContent = "";
    var mine = el("div", "extras"), search = el("input"), pick = el("select"), out = el("div", "grid3"), msg = el("p", "verdict");
    search.type = "text"; search.maxLength = 40; search.placeholder = t("fr.search"); search.setAttribute("aria-label", t("fr.search")); search.value = query;
    var all = el("option", "", t("fr.all")); all.value = ""; add(pick, all);
    Object.keys(BADGES).forEach(function (k) { var o = el("option", "", t("tb." + k)); o.value = k; add(pick, o); }); pick.value = badge; pick.setAttribute("aria-label", t("tb.title"));
    add(root, mine, el("h3", "", t("fr.find")), add(el("div", "composer"), search, pick), msg, out);
    function friends() {
      rpc("my_friends", {}).then(function (list) {
        mine.textContent = "";
        [["asked", "fr.requests"], ["friend", "fr.mine"], ["sent", "fr.waiting"]].forEach(function (g) {
          var items = list.filter(function (m) { return m.state === g[0]; }); if (!items.length) return;
          var grid = el("div", "grid3"); items.forEach(function (m) { add(grid, card(m, redraw)); }); add(mine, add(el("section"), el("h3", "", t(g[1]) + " (" + items.length + ")"), grid));
        });
      }).catch(function () {});
    }
    function find() {
      var n = ++turn;
      rpc("people", { q: query, badge: badge }).then(function (list) {
        if (n !== turn) return; out.textContent = ""; msg.textContent = list.length ? "" : t("fr.nobody");
        list.forEach(function (m) { add(out, card(m, redraw)); });
      }).catch(function (e) { msg.textContent = t("er." + e.message, "") || t("er.server"); });
    }
    function redraw() { friends(); find(); }
    search.addEventListener("input", function () { query = search.value.trim(); clearTimeout(timer); timer = setTimeout(find, 300); });
    pick.addEventListener("change", function () { badge = pick.value; find(); });
    redraw();
  }
  NP.onLang(render); NP.init(); render();
})();
