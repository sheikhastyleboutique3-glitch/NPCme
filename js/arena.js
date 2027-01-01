/* Duo Arena (arena.html): online card duels with a friend (versus, or together against the Agent), card and power gifts
   and trades, daily free cards. Also star levels with a progress bar. The database decides every result. */
(function () {
  "use strict";
  var NP = window.NPCME, t = NP.t, DB = window.NPDB;
  var POWERS = { heal: "heart", shield: "shield", boost: "bolt", energy: "sparkle" };
  var NPX = (window.NPX = window.NPX || {});
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) { e.textContent = text; e.setAttribute("dir", "auto"); } return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  function btn(label, icon, fn, cls) { var b = NP.ib("button", cls === undefined ? "btn" : cls, label, icon); b.addEventListener("click", fn); return b; }
  function say(e) { NP.toast(t("er." + (e && e.message), "") || t("er.server")); }
  function rpc(n, a) { return DB.rpc ? DB.rpc(n, a) : Promise.reject(new Error("upgrade")); }
  function sfx(n) { if (window.NPCME_SFX) window.NPCME_SFX.play(n); }
  function section(title) { var s = el("section", "card psec"); add(s, el("h3", "", title)); return s; }
  function stars(n, of) { var d = el("span", "stars"); d.setAttribute("role", "img"); d.setAttribute("aria-label", n + " / " + of); for (var i = 0; i < of; i++) d.appendChild(NP.ib("i", i < n ? "on" : "", "", "star")); return d; }
  function meter(value, max, cls, label) { var b = el("div", "pbar " + (cls || "")), i = el("i"); i.style.width = Math.max(0, Math.min(100, max ? value / max * 100 : 0)) + "%"; b.setAttribute("role", "progressbar"); b.setAttribute("aria-valuenow", value); b.setAttribute("aria-valuemax", max); b.setAttribute("aria-label", label || ""); return add(b, i); }

  /* ---------- stars and progress, used on the panel, profiles and here ---------- */
  NPX.level = function (handle, box, canGive) {
    rpc("level", { h: handle }).then(function (l) {
      if (!l || !box.isConnected) return;
      box.textContent = "";
      var d = el("div", "level"); add(d, add(el("div", "row"), stars(l.stars, 5), el("span", "tag", l.points + " " + t("lv.points") + " · " + l.kudos + " " + t("lv.kudos"))),
        meter(l.next ? l.points - l.from : 1, l.next ? l.next - l.from : 1, "gold", t("lv.progress")), el("small", "", l.next ? (l.next - l.points) + " " + t("lv.toNext") : t("lv.max")));
      if (canGive) add(d, btn(t("lv.give"), "star", function () { rpc("give_star", { h: handle }).then(function () { NP.toast(t("lv.given")); sfx("rare"); NPX.level(handle, box, canGive); }).catch(say); }));
      add(box, d);
    }).catch(function () {});
  };

  var root = document.getElementById("app");
  if (document.body.getAttribute("data-page") !== "arena") return;

  var CAT = window.NPCME_CARDS, B = window.NPCME_BATTLE, me = null, bag = null, friends = [], matches = [], ver = 0, view = null, timer = 0, turn = 0;
  function cardInfo(id) { return CAT.cards.filter(function (c) { return c.id === id; })[0]; }
  function itemName(i) { return i.indexOf("p:") === 0 ? t("pw." + i.slice(2)) : NP.pick((cardInfo(i) || { name: {} }).name) || i; }
  function art(id, level, uid) { var d = el("div", "dcard"); d.innerHTML = window.npcmeCardSVG(cardInfo(id), Math.min(4, Math.max(1, level)), { static: true, uid: uid }); return d; }
  function owned(cardsOnly) { return Object.keys(bag.items || {}).filter(function (k) { return cardsOnly ? k.indexOf("p:") !== 0 && cardInfo(k) : true; }); }
  function select(options, label) { var s = el("select"); s.setAttribute("aria-label", label); options.forEach(function (o) { var x = el("option", "", o[1]); x.value = o[0]; add(s, x); }); return s; }
  function cardOptions() { return owned(true).map(function (c) { return [c, itemName(c) + " " + "★".repeat(Math.min(5, bag.items[c]))]; }); }

  /* ---------- lobby ---------- */
  function lobby() {
    var n = ++turn;
    return Promise.all([rpc("bag", {}), rpc("my_friends", {}), rpc("duel_list", {})]).then(function (r) {
      if (n !== turn || matchId()) return;
      bag = r[0]; bag.items = bag.items || {}; friends = r[1].filter(function (f) { return f.state === "friend"; }).map(function (f) { return f.handle; }); matches = r[2];
      owned(true).forEach(function (c) { if (NP.cards && NP.cards.grant) NP.cards.grant(c); }); /* received cards also appear on the Cards page */
      drawLobby();
    });
  }
  function drawLobby() {
    root.textContent = "";
    var lv = el("section", "card psec"), lvb = el("div"); add(lv, el("h3", "", "@" + me.handle), lvb); NPX.level(me.handle, lvb); add(root, lv);

    var day = section(t("ar.daily"));
    add(day, el("p", "note", t("ar.dailyHow")), bag.claimed ? el("p", "pill done", t("ar.claimed")) : btn(t("ar.claim"), "gift", function () {
      rpc("daily_claim", {}).then(function (got) { sfx("rare"); if (window.confetti && !NP.reduce) window.confetti({ particleCount: 100, spread: 80 }); NP.toast(t("ar.got") + " " + got.map(itemName).join(" · ")); return lobby(); }).catch(say);
    }, "btn pri"));
    add(root, day);

    var duel = section(t("ar.duels"));
    if (!friends.length) add(duel, el("p", "verdict", t("ar.needFriend")), add(el("a", "btn pri", t("nav.people")), null));
    if (!friends.length) duel.lastChild.href = "people.html";
    else {
      var who = select(friends.map(function (f) { return [f, "@" + f]; }), t("ar.friend")), mode = select([["versus", t("ar.versus")], ["team", t("ar.team")]], t("ar.mode")), card = select(cardOptions(), t("ar.card"));
      add(duel, add(el("div", "composer"), who, mode, card, btn(t("ar.invite"), "swords", function () { rpc("duel_invite", { h: who.value, m: mode.value, c: card.value }).then(function (id) { location.hash = "#m=" + id; }).catch(say); }, "btn pri")));
    }
    matches.forEach(function (m) {
      var label = m.status === "done" ? t(m.result === "teamwin" ? "ar.wonTeam" : m.result === "teamloss" || m.result === "stopped" ? "ar.lostTeam" : m.won ? "ar.won" : "ar.lost") : m.invited ? t("ar.invitedYou") : m.status === "invited" ? t("ar.waiting") : m.turn ? t("ar.yourTurn") : t("ar.theirTurn");
      var a = el("a", "note-row" + (m.invited || m.turn ? " new" : "")); a.href = "#m=" + m.id; add(a, el("b", "", label), el("span", "", "@" + m.other + " · " + t("ar." + m.mode))); add(duel, a);
    });
    add(root, duel);

    var coll = section(t("ar.bag")), grid = el("div", "bag");
    owned(true).forEach(function (c) { var d = el("div", "bagitem"); add(d, art(c, bag.items[c], "b" + c), stars(Math.min(5, bag.items[c]), 5), el("small", "", itemName(c) + " ×" + bag.items[c])); add(grid, d); });
    var pw = el("div", "tbadges"); Object.keys(POWERS).forEach(function (k) { add(pw, NP.ib("span", "tbadge", t("pw." + k) + " ×" + (bag.items["p:" + k] || 0), POWERS[k])); });
    add(root, add(coll, el("p", "note", t("ar.starsHow")), grid, pw));

    var give = section(t("ar.gifts"));
    add(give, el("p", "note", t("ar.giftHow")));
    var spare = owned(false).filter(function (i) { return i !== "child" && (i.indexOf("p:") === 0 || bag.items[i] > 1); });
    if (friends.length && spare.length) {
      var to = select(friends.map(function (f) { return [f, "@" + f]; }), t("ar.friend")), item = select(spare.map(function (i) { return [i, itemName(i)]; }), t("ar.give"));
      var wants = [["", t("ar.justGift")]].concat(CAT.cards.filter(function (c) { return c.id !== "child"; }).map(function (c) { return [c.id, t("ar.for") + " " + NP.pick(c.name)]; }), Object.keys(POWERS).map(function (k) { return ["p:" + k, t("ar.for") + " " + t("pw." + k)]; }));
      var want = select(wants, t("ar.justGift"));
      add(give, add(el("div", "composer"), to, item, want, btn(t("ar.send"), "gift", function () {
        if (!confirm(t("ar.sendSure"))) return;
        rpc("send_item", { h: to.value, i: item.value, w: want.value || null }).then(function () { sfx("rare"); NP.toast(t(want.value ? "ar.offered" : "ar.sent")); return lobby(); }).catch(say);
      }, "btn pri")));
    } else add(give, el("p", "verdict", t(friends.length ? "ar.noSpare" : "ar.needFriend")));
    bag.offers.forEach(function (o) {
      var row = add(el("div", "row"), el("span", "", "@" + (o.mine ? o.to : o.from) + ": " + itemName(o.item) + " ⇄ " + itemName(o.want)));
      if (!o.mine) add(row, btn(t("tg.accept"), "check", function () { rpc("answer_trade", { t: o.id, yes: true }).then(lobby).catch(say); }, "btn pri"));
      add(row, btn(o.mine ? t("fr.cancel") : t("tg.decline"), "close", function () { rpc("answer_trade", { t: o.id, yes: false }).then(lobby).catch(say); }));
      add(give, row);
    });
    bag.history.forEach(function (h) { add(give, el("div", "tag", "@" + h.from + " → @" + h.to + ": " + itemName(h.item) + (h.want ? " ⇄ " + itemName(h.want) : ""))); });
    add(root, give);
  }

  /* ---------- a match ---------- */
  function matchId() { var m = /^#m=(\d+)$/.exec(location.hash); return m ? +m[1] : 0; }
  function fighterBox(key, v) {
    var f = v.state[key], d = el("div", "duelist" + (v.status === "active" && ((key === v.you) === v.turn) ? " turn" : ""));
    add(d, el("b", "", "@" + v[key]));
    if (!f) return add(d, el("p", "tag", t("ar.waiting")));
    add(d, art(f.card, f.stars, "m" + key), stars(f.stars, 5), meter(f.hp, f.max, f.hp / f.max < 0.3 ? "low" : "", "HP"), el("small", "", "HP " + f.hp + "/" + f.max),
      meter(f.en, 6, "energy", t("pw.energy")), el("small", "", t("pw.energy") + " " + f.en + "/6" + (f.shield ? " · " + t("pw.shield") : "") + (f.boost ? " · " + t("pw.boost") : "") + (f.guard ? " · " + t("ar.guard") : "")));
    return d;
  }
  function drawMatch(v) {
    root.textContent = "";
    var back = el("a", "btn", t("ar.back")); back.href = "#"; add(root, add(el("div", "row"), back));
    var team = v.mode === "team", field = el("div", "duelfield" + (team ? " team" : ""));
    if (team) {
      var boss = el("div", "duelist boss"); add(boss, el("b", "", t("ar.agent")));
      var face = el("div", "face s3"); face.innerHTML = window.npcmeMascot ? window.npcmeMascot(false, "boss", false, { agent: true }) : ""; add(boss, face);
      if (v.state.boss) add(boss, meter(v.state.boss.hp, v.state.boss.max, "low", "HP"), el("small", "", "HP " + v.state.boss.hp + "/" + v.state.boss.max));
      add(field, fighterBox("p1", v), fighterBox("p2", v), boss);
    } else add(field, fighterBox("p1", v), el("div", "vs", "VS"), fighterBox("p2", v));
    add(root, field);

    var ctl = el("section", "card psec");
    function act(a, arg) { Array.prototype.forEach.call(ctl.querySelectorAll("button"), function (b) { b.disabled = true; }); sfx(a === "guard" ? "click" : "energy"); rpc("duel_act", { m: v.id, act: a, arg: arg || null }).then(function () { ver = 0; return tick(); }).catch(function (e) { say(e); ver = 0; tick(); }); }
    if (v.status === "invited") {
      if (v.you === "p2") {
        add(ctl, el("h3", "", "@" + v.p1 + " " + t("ar.invites") + " · " + t("ar." + v.mode)));
        rpc("bag", {}).then(function (b) { bag = b; bag.items = b.items || {}; var card = select(cardOptions(), t("ar.card"));
          add(ctl, add(el("div", "composer"), card, btn(t("tg.accept"), "check", function () { rpc("duel_answer", { m: v.id, yes: true, c: card.value }).then(function () { ver = 0; return tick(); }).catch(say); }, "btn pri"),
            btn(t("tg.decline"), "close", function () { rpc("duel_answer", { m: v.id, yes: false, c: null }).then(function () { location.hash = ""; }).catch(say); }))); });
      } else add(ctl, el("p", "verdict", t("ar.waiting")), btn(t("fr.cancel"), "close", function () { rpc("duel_answer", { m: v.id, yes: false, c: null }).then(function () { location.hash = ""; }).catch(say); }));
    } else if (v.status === "active") {
      var f = v.state[v.you], stats = B.stats[f.card];
      add(ctl, el("h3", "", t(v.turn ? "ar.yourTurn" : "ar.theirTurn")));
      var row = el("div", "moves");
      stats.moves.forEach(function (m, i) { var b = btn(NP.pick(m) + " · " + (m.dmg + (f.stars - 1) * 5) + " · " + t("pw.energy") + " " + m.cost, "swords", function () { act("move" + (i + 1)); }, "btn pri"); b.disabled = !v.turn || f.en < m.cost || f.hp <= 0; add(row, b); });
      var g = btn(t("ar.guard") + " (+1 " + t("pw.energy") + ")", "shield", function () { act("guard"); }); g.disabled = !v.turn; add(row, g);
      add(ctl, row);
      var pw = el("div", "row");
      Object.keys(POWERS).forEach(function (k) { var n = (bag && bag.items && bag.items["p:" + k]) || 0, b = btn(t("pw." + k) + " ×" + n, POWERS[k], function () { if (bag) bag.items["p:" + k] = n - 1; act("power", k); }); b.disabled = !v.turn || f.used || !n; add(pw, b); });
      add(ctl, el("p", "note", t("ar.powerHow")), pw, btn(t("ar.leave"), "close", function () { if (confirm(t("ar.leaveSure"))) act("leave"); }, "linkbtn"));
    } else if (v.status === "done") {
      var msg = v.result === "teamwin" ? "ar.wonTeam" : v.result === "teamloss" || v.result === "stopped" ? "ar.lostTeam" : v.won ? "ar.won" : "ar.lost";
      add(ctl, el("h3", "duelend", t(msg)), NP.shareBtn(t(msg) + " · NPCme " + t("ar.title"), "arena.html"));
      if (/won|teamwin/.test(msg) && window.confetti && !NP.reduce) window.confetti({ particleCount: 140, spread: 90 });
    }
    var log = el("div", "duellog");
    (v.state.log || []).slice().reverse().forEach(function (e) {
      var name = "@" + v[e.who], s = e.act === "guard" ? t("ar.guard") : e.act === "power" ? t("pw." + e.power) : NP.pick(B.stats[v.state[e.who].card].moves[e.act === "move1" ? 0 : 1]) + " −" + e.dmg + (e.crit ? " ‼" : "");
      add(log, el("div", "tag", name + ": " + s + (e.boss !== undefined ? " · " + t("ar.agent") + " −" + e.boss : "")));
    });
    add(root, ctl, log);
  }
  function tick() {
    var id = matchId(); if (!id) return Promise.resolve();
    return rpc("duel_view", { m: id, v: ver }).then(function (v) { if (v && id === matchId()) { var mine = v.turn && view && !view.turn; view = v; ver = v.ver; if (mine) sfx("flip"); drawMatch(v); } });
  }
  function loop() { clearTimeout(timer); timer = setTimeout(function () { (document.visibilityState === "visible" ? tick() : Promise.resolve()).then(loop, loop); }, 3000); }
  function route() {
    turn++; clearTimeout(timer); ver = 0; view = null;
    if (!matchId()) return lobby().catch(fail);
    return rpc("bag", {}).then(function (b) { bag = b; bag.items = b.items || {}; return tick(); }).then(loop).catch(fail);
  }
  function fail(e) { root.textContent = ""; add(root, el("p", "card verdict", t("er." + e.message, "") || t("er.server"))); }
  function boot() {
    DB.me().then(function (u) {
      me = u;
      if (!me) { root.textContent = ""; var a = el("a", "btn pri", t("pn.signTitle")); a.href = "account.html"; add(root, add(el("div", "card"), el("p", "verdict", t("ar.signIn")), a)); return; }
      return route();
    }).catch(fail);
  }
  window.addEventListener("hashchange", function () { if (me) route(); });
  NP.onLang(boot); NP.init(); boot();
})();
