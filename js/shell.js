/* Shared shell for every page: language, header, footer, toast, awareness colour, code rain, reveal. */
(function () {
  "use strict";
  var C = window.NPCME_CONFIG || {};
  var D = window.NPCME_I18N || { en: {} };
  var NP = (window.NPCME = { C: C });
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  NP.$ = $; NP.$$ = $$;
  NP.LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  NP.reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  NP.TOTAL = 7;

  /* ----- accounts: load the data layer everywhere when live, so progress is saved from any page ----- */
  if (C.SUPABASE_URL && C.SUPABASE_ANON_KEY && !document.querySelector('script[src="js/backend.js"]')) {
    var bs = document.createElement("script"); bs.src = "js/backend.js"; document.body.appendChild(bs);
  }

  /* ----- language ----- */
  NP.lang = NP.LS.get("npcme_lang", (navigator.language || "en").slice(0, 2) === "ar" ? "ar" : "en");
  var listeners = [];
  NP.onLang = function (f) { listeners.push(f); };
  NP.t = function (k, fb) {
    var L = D[NP.lang] || {}, E = D.en || {};
    if (C.FATHER_AGREEMENT === "confirmed" && (L[k + "Ok"] || E[k + "Ok"])) k = k + "Ok";
    return L[k] || E[k] || fb || k;
  };
  NP.pick = function (o) { return (o && (o[NP.lang] || o.en)) || ""; };
  /* Fill every [data-icon] element with its SVG (prepended, once). */
  NP.icon = function (n, cls, title) { return window.NPCME_ICON ? window.NPCME_ICON(n, cls, title) : ""; };
  NP.iconize = function (root) {
    $$("[data-icon]:not([data-iconed])", root).forEach(function (el) {
      el.insertAdjacentHTML("afterbegin", NP.icon(el.getAttribute("data-icon")));
      el.setAttribute("data-iconed", "1"); if (el.textContent.trim()) el.classList.add("has-ic");
    });
  };
  /* Build an element with an icon + text (text via textNode = safe). */
  NP.ib = function (tag, cls, text, icon) {
    var e = document.createElement(tag); if (cls) e.className = cls;
    if (icon) e.innerHTML = NP.icon(icon);
    if (text !== undefined && text !== "") { e.appendChild(document.createTextNode(text)); if (icon) e.classList.add("has-ic"); }
    if (tag === "button") e.type = "button";
    return e;
  };
  NP.applyI18n = function (root) {
    $$("[data-i18n]", root).forEach(function (el) { var v = NP.t(el.getAttribute("data-i18n"), ""); if (v) { el.textContent = v; el.removeAttribute("data-iconed"); } });
    NP.iconize(root);
    $$("[data-i18n-ph]", root).forEach(function (el) { var v = NP.t(el.getAttribute("data-i18n-ph"), ""); if (v) el.placeholder = v; });
  };
  NP.setLang = function (l) {
    NP.lang = l; NP.LS.set("npcme_lang", l);
    document.documentElement.lang = l; document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
    document.documentElement.classList.toggle("rtl", l === "ar");
    NP.applyI18n(document);
    var b = $("#langBtn"); if (b) b.innerHTML = NP.icon("globe") + "<span>" + (l === "ar" ? "EN" : "عربي") + "</span>";
    NP.renderAw();
    var mq = (NP.t("marq", "") + "").repeat(8); var m1 = $("#marq1"), m2 = $("#marq2"); if (m1) m1.textContent = mq; if (m2) m2.textContent = mq;
    listeners.forEach(function (f) { try { f(l); } catch (e) { console.error(e); } });
  };

  /* ----- helpers ----- */
  var toastT;
  NP.toast = function (msg, icon) {
    var el = $("#toast"); if (!el) { el = document.createElement("div"); el.id = "toast"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); document.body.appendChild(el); }
    el.innerHTML = icon ? NP.icon(icon) : ""; el.appendChild(document.createTextNode(msg)); el.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove("show"); }, 3200);
  };
  NP.real = function (v) { return typeof v === "string" && v.length > 0 && v.indexOf("[") === -1; };
  NP.safeUrl = function (v) { return NP.real(v) && /^https?:\/\//i.test(v) ? v : ""; };
  NP.setLink = function (el, url) {
    if (!el) return;
    var u = NP.safeUrl(url);
    if (u) { el.href = u; el.removeAttribute("aria-disabled"); return; }
    el.href = "#"; el.setAttribute("aria-disabled", "true");
    el.addEventListener("click", function (e) { if (el.getAttribute("aria-disabled") === "true") { e.preventDefault(); NP.toast(NP.t("jn.soon")); } });
  };
  NP.fnv = function (str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  NP.today = function () { return new Date().toISOString().slice(0, 10); };
  NP.download = function (canvas, name) {
    canvas.toBlob(function (b) { if (!b) return; var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); }, "image/png");
  };
  NP.shareX = function (msg) { return "https://x.com/intent/tweet?text=" + encodeURIComponent(msg) + "&url=" + encodeURIComponent(location.href.split("#")[0]); };

  /* ----- share sheet: one menu for everything that can be shared ----- */
  var phone = /android|iphone|ipad|ipod|iemobile|blackberry|opera mini|webos/i.test(navigator.userAgent), sheet = null;
  NP.abs = function (u) { return new URL(u || "", location.origin + location.pathname).href; };
  NP.pageUrl = function () { return location.origin + location.pathname + (/^#[\w=.-]{1,40}$/.test(location.hash) ? location.hash : ""); }; /* never carries ?code= and friends */
  NP.shareTargets = function (text, url) {
    var u = encodeURIComponent(url), m = text.indexOf(url) === -1 ? text + "\n" + url : text, e = encodeURIComponent(m), tx = encodeURIComponent(text.replace(url, "").trim());
    return [["whatsapp", "WhatsApp", (phone ? "whatsapp://send?text=" : "https://wa.me/?text=") + e, !phone],
      ["telegram", "Telegram", "https://t.me/share/url?url=" + u + "&text=" + tx, true],
      ["x", "X", "https://x.com/intent/tweet?text=" + tx + "&url=" + u, true],
      ["share", "Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + u, true]];
  };
  NP.share = function (o) {
    var url = o.url || NP.pageUrl(), text = String(o.text || document.title).slice(0, 280);
    if (!sheet) { sheet = document.createElement("dialog"); sheet.className = "sharesheet"; document.body.appendChild(sheet); sheet.addEventListener("click", function (e) { if (e.target === sheet) sheet.close(); }); }
    var box = sheet; box.textContent = "";
    function node(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) { e.textContent = txt; e.setAttribute("dir", "auto"); } return e; }
    box.appendChild(node("h3", "", NP.t("sh.title"))); box.appendChild(node("p", "tag", text));
    var grid = node("div", "shgrid"); box.appendChild(grid);
    NP.shareTargets(text, url).forEach(function (s) {
      var a = NP.ib("a", "btn", s[1], s[0]); a.href = s[2]; if (s[3]) { a.target = "_blank"; a.rel = "noopener noreferrer"; } a.setAttribute("data-share", "1"); grid.appendChild(a);
    });
    var cp = NP.ib("button", "btn", NP.t("sh.copy"), "copy");
    cp.addEventListener("click", function () { var full = text.indexOf(url) === -1 ? text + "\n" + url : text; (navigator.clipboard ? navigator.clipboard.writeText(full) : Promise.reject()).then(function () { NP.toast(NP.t("sh.copied"), "check"); box.close(); }, function () { NP.toast(url); }); });
    grid.appendChild(cp);
    if (navigator.share) { var more = NP.ib("button", "btn", NP.t("sh.more"), "share"); more.addEventListener("click", function () { navigator.share({ title: "NPCme", text: text.replace(url, "").trim(), url: url }).catch(function () {}); }); grid.appendChild(more); }
    if (phone) { var w = node("a", "small", NP.t("sh.waWeb")); w.href = "https://wa.me/?text=" + encodeURIComponent(text + "\n" + url); w.target = "_blank"; w.rel = "noopener noreferrer"; w.setAttribute("data-share", "1"); box.appendChild(w); }
    if (o.canvas && navigator.canShare) o.canvas.toBlob(function (b) {  /* prepared now so the tap can share it at once */
      if (!b) return; var file = new File([b], o.name || "npcme.png", { type: "image/png" }); if (!navigator.canShare({ files: [file] })) return;
      var pic = NP.ib("button", "btn pri", NP.t("sh.picture"), "share"); pic.addEventListener("click", function () { navigator.share({ files: [file], text: text + "\n" + url }).catch(function () {}); }); grid.insertBefore(pic, grid.firstChild);
    }, "image/png");
    var close = NP.ib("button", "btn", NP.t("sh.close"), "close"); close.addEventListener("click", function () { box.close(); }); box.appendChild(close);
    if (box.showModal) { if (!box.open) box.showModal(); } else box.setAttribute("open", "");
  };
  NP.shareBtn = function (text, url, cls) {
    var b = NP.ib("button", cls || "btn", NP.t("sh.share"), "share");
    b.addEventListener("click", function () { NP.share({ text: text, url: url ? NP.abs(url) : "" }); }); return b;
  };
  /* every older "share on X" link opens the same menu instead */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="https://x.com/intent/tweet"]'); if (!a || a.getAttribute("data-share")) return;
    e.preventDefault(); var q = new URL(a.href).searchParams; NP.share({ text: q.get("text") || "", url: q.get("url") || "" });
  }, true);

  /* ----- awareness (shared across pages) ----- */
  var found = NP.LS.get("npcme_found", []); if (!Array.isArray(found)) found = [];
  NP.found = function () { return found; };
  NP.setFound = function (arr) { found = arr; NP.LS.set("npcme_found", arr); NP.renderAw(); };
  NP.aw = found.length / NP.TOTAL;
  NP.renderAw = function () {
    NP.aw = found.length / NP.TOTAL;
    document.documentElement.style.setProperty("--aw", NP.aw.toFixed(3));
    var l = $("#lvlLabel"); if (l) l.textContent = NP.t("lvl" + found.length);
    window.dispatchEvent(new CustomEvent("npcme:awareness", { detail: NP.aw }));
  };
  window.NPCME_STATE = { get aw() { return NP.aw; } };


  /* ----- NPC cards (state + XP + effects). Catalogue lives in content-cards.js ----- */
  var CAT = window.NPCME_CARDS || { cards: [], tierXp: [0, 60, 180, 420], dailyGameXpCap: 60 };
  function freshCards() { return { own: { dormant: 0 }, eq: "dormant", draw: "", claim: "", daily: { d: "", x: {} }, best: {}, journal: [], rain: { speed: 1, hue: null } }; }
  var cs = NP.LS.get("npcme_cards", null);
  if (!cs || typeof cs !== "object" || !cs.own || typeof cs.own !== "object") cs = freshCards();
  cs.daily = cs.daily || { d: "", x: {} }; cs.best = cs.best || {}; cs.journal = Array.isArray(cs.journal) ? cs.journal : []; cs.rain = cs.rain || { speed: 1, hue: null };
  var CARDS = (NP.cards = {});
  CARDS.state = function () { return cs; };
  CARDS.save = function () { NP.LS.set("npcme_cards", cs); };
  CARDS.cat = function (id) { for (var i = 0; i < CAT.cards.length; i++) if (CAT.cards[i].id === id) return CAT.cards[i]; return null; };
  CARDS.tierOf = function (xp) { var t = 0; for (var i = 0; i < CAT.tierXp.length; i++) if (xp >= CAT.tierXp[i]) t = i + 1; return t; };
  CARDS.owns = function (id) { return Object.prototype.hasOwnProperty.call(cs.own, id); };
  CARDS.tier = function (id) { return CARDS.owns(id) ? CARDS.tierOf(cs.own[id]) : 0; };
  CARDS.can = function (id, minTier) { if (CARDS.tier(id) >= (minTier || 1)) return true; return CARDS.tier("child") >= 1 && true; };
  CARDS.boost = function (id) {
    var c = CARDS.cat(id), t = CARDS.tier(id), b = 1;
    if (c && c.xpBoost) Object.keys(c.xpBoost).forEach(function (k) { if (t >= +k) b += c.xpBoost[k]; });
    if (CARDS.tier("child") >= 2) b += 0.25;
    return b;
  };
  CARDS.grant = function (id) { if (CARDS.owns(id) || !CARDS.cat(id)) return false; cs.own[id] = 0; CARDS.save(); return true; };
  function cname(id) { var c = CARDS.cat(id); return c ? NP.pick(c.name) : id; }
  CARDS.addXp = function (id, n, reason, raw) {
    if (!CARDS.owns(id) || !(n > 0)) return 0;
    var amt = raw ? Math.round(n) : Math.max(1, Math.round(n * CARDS.boost(id)));
    var before = CARDS.tier(id); cs.own[id] += amt; var after = CARDS.tier(id); CARDS.save();
    window.dispatchEvent(new CustomEvent("npcme:xp", { detail: { id: id, amount: amt, reason: reason || "" } }));
    if (after > before) {
      var tn = (CAT.tierNames[NP.lang] || CAT.tierNames.en)[after - 1];
      NP.toast(cname(id) + " · " + tn, "sparkle");
      window.dispatchEvent(new CustomEvent("npcme:tierup", { detail: { id: id, tier: after } }));
    }
    CARDS.checkMythic(); CARDS.applyFx();
    return amt;
  };
  CARDS.addXpEquipped = function (n, reason) { return CARDS.addXp(cs.eq, n, reason); };
  CARDS.gameXp = function (gameId, cardId, n) {
    var today = NP.today(); if (cs.daily.d !== today) cs.daily = { d: today, x: {} };
    var used = cs.daily.x[gameId] || 0, room = Math.max(0, CAT.dailyGameXpCap - used), give = Math.min(room, Math.round(n));
    if (give <= 0) return 0;
    cs.daily.x[gameId] = used + give; CARDS.save();
    return CARDS.addXp(cardId, give, gameId, true);
  };
  CARDS.dailyLeft = function (gameId) { var today = NP.today(); if (cs.daily.d !== today) return CAT.dailyGameXpCap; return Math.max(0, CAT.dailyGameXpCap - (cs.daily.x[gameId] || 0)); };
  CARDS.checkMythic = function () {
    if (CARDS.owns("child") || found.length < NP.TOTAL) return false;
    var n = 0; CAT.cards.forEach(function (c) { if (c.id !== "child" && CARDS.tier(c.id) >= 2) n++; });
    if (n < 3) return false;
    CARDS.grant("child"); CARDS.save();
    NP.toast(cname("child"), "star");
    window.dispatchEvent(new CustomEvent("npcme:tierup", { detail: { id: "child", tier: 1, mythic: true } }));
    return true;
  };
  CARDS.equip = function (id) { if (!CARDS.owns(id)) return; cs.eq = id; CARDS.save(); CARDS.applyFx(); };
  CARDS.shieldActive = function () { return CARDS.tier("loop") >= 2; };
  CARDS.rainCfg = function () {
    var arch = CARDS.tier("architect"), r = cs.rain || {};
    return { speed: arch >= 1 ? Math.min(3, Math.max(0.3, +r.speed || 1)) : 1, hue: arch >= 2 && typeof r.hue === "number" ? r.hue : null, rainbow: arch >= 3 && r.hue === "rainbow" };
  };
  CARDS.applyFx = function () {
    var de = document.documentElement;
    // Perks belong to the cards you OWN (by tier). Equipping only decides which card earns XP.
    de.className = de.className.replace(/\bfx-[a-z]+-\d\b/g, "").replace(/\s+/g, " ").trim();
    CAT.cards.forEach(function (c) { var t = CARDS.tier(c.id); for (var i = 1; i <= t; i++) de.classList.add("fx-" + c.id + "-" + i); });
    var c = CARDS.cat(cs.eq); if (!c) return;
    de.setAttribute("data-card", c.id); de.style.setProperty("--card-hue", String(c.hue));
    var chip = $("#cardChip"); if (chip) { chip.innerHTML = NP.icon(c.icon) + "<span>T" + CARDS.tier(c.id) + "</span>"; chip.title = cname(c.id); }
    var sb = $("#sigBars"); if (sb) sb.hidden = CARDS.tier("signal") < 4;
  };
  CARDS.onEvent = function (kind) {
    var n = { glitch: 10, loop: 15 }[kind] || 0;
    if (kind === "glitch" && CARDS.tier("glitch") >= 3) n += 5;
    if (kind === "loop" && CARDS.tier("loop") >= 3) n += 5;
    if (kind === "quiz") return CARDS.gameXp("quiz", cs.eq, 20);
    return CARDS.addXpEquipped(n, kind);
  };

  /* ----- header / footer ----- */
  var path = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  /* grouped navigation: [labelKey, icon, items[[href, key, icon, keywords]]] */
  var GROUPS = [
    ["nav.awaken", "eye", [["awaken.html", "nav.hub", "eye", "daily glitch puzzle story journey passport quests خلل"], ["awaken.html#script", "aw.t.script", "shield", "scam manipulation"], ["secrets.html", "nav.secrets", "backmask", "reverse music movies"]]],
    ["nav.play", "swords", [["world.html", "nav.world", "swords", "3d city adventure ثلاثي الأبعاد لعبة"], ["arena.html", "nav.arena", "swords", "duo duel team gift trade مبارزة ثنائية"], ["cards.html", "nav.cards", "cards", "pack duel collection بطاقات"], ["game.html", "nav.game", "swords", "fight dragon clash قتال"], ["apps.html", "nav.apps", "apps", "quiz loop meme"], ["apps.html#tools", "nav.tools", "scan", "detector pfp avatar"]]],
    ["nav.community", "team", [["people.html", "nav.people", "user", "friends badges members find أصدقاء أعضاء"], ["chat.html", "nav.chat", "team", "chat groups talk call message دردشة مجموعة"], ["projects.html", "nav.board", "bolt", "project follow start help مشروع متابعة"], ["canvas.html", "nav.canvas", "palette", "pixel paint draw رسم"], ["challenge.html", "nav.challenge", "trophy", "weekly vote contest تحدي"], ["story.html", "nav.story", "scroll", "story line write قصة"], ["index.html#crowd", "nav.crowd", "team", "members faces الحشد"], ["account.html", "nav.panel", "user", "login sign in account panel users admin دخول حساب"], ["join.html", "nav.join", "team", "developer roles donate"], ["join.html#wall", "nav.wall", "star", "support ideas"]]],
    ["nav.project", "scroll", [["roadmap.html", "nav.roadmap", "map", "schedule launch"], ["whitepaper.html", "nav.whitepaper", "scroll", "tokenomics risk"]]]
  ];
  function link(n) { var cur = n[0] === path; return '<a href="' + n[0] + '" data-icon="' + n[2] + '" data-i18n="' + n[1] + '"' + (cur ? ' aria-current="page"' : "") + "></a>"; }
  function buildHeader() {
    var h = document.createElement("header");
    var links = '<a href="index.html" class="navhome" data-icon="sparkle" data-i18n="nav.home"' + (path === "index.html" ? ' aria-current="page"' : "") + "></a>" +
      GROUPS.map(function (g) {
        var on = g[2].some(function (n) { return n[0].split("#")[0] === path; });
        return '<div class="ngroup' + (on ? " on" : "") + '"><button type="button" class="ntop" aria-expanded="false" data-icon="' + g[1] + '" data-i18n="' + g[0] + '"></button><div class="ndrop">' + g[2].map(link).join("") + "</div></div>";
      }).join("") + '<a href="index.html#buy" class="navbuy" data-icon="wallet" data-i18n="nav.buy"></a>';
    h.innerHTML = '<div class="wrap nav"><a class="brand" href="index.html" aria-label="NPCme home">' + (window.NPCME_LOGO ? window.NPCME_LOGO(34) : "") + '<span>$NPC<b>me</b></span></a><nav id="mainNav">' + links + '</nav>' +
      '<span class="sigbars" id="sigBars" hidden><i></i><i></i><i></i><i></i></span><a class="userbtn" href="account.html" data-icon="user" aria-label="My Panel"></a><a class="cardchip" id="cardChip" href="cards.html" title="Equipped card"></a>' +
      '<div class="meter" title="Awareness"><span id="lvlLabel"></span><div class="bar"><i></i></div></div>' +
      '<button class="lang icbtn" id="searchBtn" type="button" aria-label="Search"></button>' +
      '<button class="lang icbtn" id="sfxBtn" type="button" aria-label="Sound"></button>' +
      '<button class="lang" id="langBtn" type="button" aria-label="Language"></button>' +
      '<button class="burger" id="burger" type="button" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button></div>';
    document.body.insertBefore(h, document.body.firstChild);
    $("#langBtn").addEventListener("click", function () { NP.setLang(NP.lang === "ar" ? "en" : "ar"); });
    var sb = $("#sfxBtn"), SFX = window.NPCME_SFX;
    function sfxIcon() { if (!SFX) { sb.hidden = true; return; } sb.innerHTML = NP.icon(SFX.on ? "volume" : "mute"); sb.setAttribute("aria-pressed", SFX.on ? "true" : "false"); sb.title = SFX.on ? "Sound on" : "Sound off"; }
    sfxIcon(); sb.addEventListener("click", function () { if (SFX) { SFX.toggle(); sfxIcon(); } });
    var bar = document.createElement("div"); bar.id = "scrollProg"; document.body.appendChild(bar);
    $("#burger").addEventListener("click", function () { var o = $("#mainNav").classList.toggle("open"); this.setAttribute("aria-expanded", o ? "true" : "false"); });
    $("#mainNav").addEventListener("click", function (e) { if (e.target.closest("a")) { $("#mainNav").classList.remove("open"); closeGroups(); } });
    $$(".ntop").forEach(function (b) { b.addEventListener("click", function () { var g = b.parentNode, open = !g.classList.contains("open"); closeGroups(); g.classList.toggle("open", open); b.setAttribute("aria-expanded", open ? "true" : "false"); }); });
    document.addEventListener("click", function (e) { if (!e.target.closest(".ngroup")) closeGroups(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeGroups(); });
    buildSearch(); buildTabbar();
  }
  function closeGroups() { $$(".ngroup.open").forEach(function (g) { g.classList.remove("open"); g.querySelector(".ntop").setAttribute("aria-expanded", "false"); }); }
  /* quick search (button, Ctrl/Cmd+K or "/") */
  function buildSearch() {
    var d = document.createElement("dialog"); d.id = "search"; d.className = "search";
    d.innerHTML = '<input type="text" id="srIn" autocomplete="off" data-i18n-ph="sr.ph" aria-label="Search"><div id="srList" role="listbox"></div><small data-i18n="sr.hint"></small>';
    document.body.appendChild(d);
    var sel = 0, items = [];
    function all() { var out = [["index.html", "nav.home", "sparkle", "home start"], ["index.html#game", "game.title", "glitch", "hunt"], ["index.html#buy", "nav.buy", "wallet", "contract price"]]; GROUPS.forEach(function (g) { out = out.concat(g[2]); }); return out; }
    function draw() {
      var q = $("#srIn").value.trim().toLowerCase(), box = $("#srList"); box.textContent = "";
      items = all().filter(function (n) { var en = (D.en[n[1]] || ""), ar = (D.ar && D.ar[n[1]]) || ""; return !q || (en + " " + ar + " " + n[3]).toLowerCase().indexOf(q) !== -1; });
      sel = Math.max(0, Math.min(sel, items.length - 1));
      if (!items.length) { var p = document.createElement("p"); p.textContent = NP.t("sr.none"); box.appendChild(p); }
      items.forEach(function (n, i) { var a = document.createElement("a"); a.href = n[0]; a.className = i === sel ? "on" : ""; a.setAttribute("role", "option"); a.innerHTML = NP.icon(n[2]); a.appendChild(document.createTextNode(NP.t(n[1]))); a.addEventListener("click", function () { d.close(); }); box.appendChild(a); });
    }
    function open() { if (d.open || !d.showModal) return; d.showModal(); $("#srIn").value = ""; sel = 0; draw(); $("#srIn").focus(); }
    $("#searchBtn").innerHTML = NP.icon("search"); $("#searchBtn").addEventListener("click", open);
    $("#srIn").addEventListener("input", function () { sel = 0; draw(); });
    $("#srIn").addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + items.length) % Math.max(1, items.length); draw(); }
      if (e.key === "Enter" && items[sel]) { d.close(); location.href = items[sel][0]; }
    });
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    document.addEventListener("keydown", function (e) { var tag = (e.target.tagName || ""); if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(tag))) { e.preventDefault(); open(); } });
  }
  /* phone tab bar */
  function buildTabbar() {
    var n = document.createElement("nav"); n.id = "tabbar"; n.setAttribute("aria-label", "Quick");
    n.innerHTML = [["index.html", "nav.home", "sparkle"], ["awaken.html", "nav.awaken", "eye"], ["cards.html", "nav.cards", "cards"], ["game.html", "nav.game", "swords"]].map(link).join("") + '<button type="button" id="tabMore" data-icon="menu" data-i18n="nav.more"></button>';
    document.body.appendChild(n);
    $("#tabMore").addEventListener("click", function (e) { e.stopPropagation(); $("#mainNav").classList.toggle("open"); });
  }
  function buildFooter() {
    var f = document.createElement("footer"); f.className = "site site-full";
    f.innerHTML = '<div class="wrap"><div class="fcols">' +
      '<div><h4 data-i18n="ft.links"></h4><a href="awaken.html" data-i18n="nav.hub"></a><a href="apps.html" data-i18n="nav.apps"></a><a href="roadmap.html" data-i18n="nav.roadmap"></a><a href="whitepaper.html" data-i18n="nav.whitepaper"></a><a href="join.html" data-i18n="nav.join"></a></div>' +
      '<div><h4 data-i18n="ft.social"></h4><a id="fX" target="_blank" rel="noopener noreferrer" data-icon="x" data-i18n="jn.channel.x"></a><a id="fTg" target="_blank" rel="noopener noreferrer" data-icon="telegram" data-i18n="jn.channel.tg"></a><a id="fGh" target="_blank" rel="noopener noreferrer" data-icon="github" data-i18n="jn.channel.gh"></a><a id="fFa" target="_blank" rel="noopener noreferrer" data-icon="x">NPC (father) on X</a></div>' +
      '<div><h4 data-i18n="ft.legal"></h4><p class="small" data-i18n="risk"></p><p class="small" data-i18n="ft.privacy"></p></div></div>' +
      '<div class="row center"><button class="btn" id="installBtn" type="button" data-icon="download" data-i18n="ft.install" hidden>Install app</button></div><div class="copy" data-i18n="ft.copy"></div></div>';
    document.body.appendChild(f);
    var page = document.body.getAttribute("data-page");
    if (page !== "account" && page !== "admin" && page !== "chat" && !/(account|admin|404)\.html$/.test(location.pathname)) {
      var fab = document.createElement("button"); fab.type = "button"; fab.id = "shareFab"; fab.innerHTML = NP.icon("share"); fab.setAttribute("aria-label", "Share this page");
      fab.addEventListener("click", function () { NP.share({ text: document.title }); }); document.body.appendChild(fab);
    }
    NP.setLink($("#fX"), C.X_URL); NP.setLink($("#fTg"), C.TELEGRAM_URL); NP.setLink($("#fGh"), C.GITHUB_URL); NP.setLink($("#fFa"), C.FATHER_X);
  }

  /* ----- reveal ----- */
  var io = null;
  NP.reveal = function (root) {
    var els = $$(".rv:not(.in)", root);
    if (!("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    if (!io) io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }); }, { threshold: 0.1 });
    els.forEach(function (e) { io.observe(e); });
  };

  /* ----- code rain ----- */
  function rain() {
    var cv = $("#rain"); if (!cv) { cv = document.createElement("canvas"); cv.id = "rain"; cv.setAttribute("aria-hidden", "true"); document.body.insertBefore(cv, document.body.firstChild); }
    var cx = cv.getContext("2d"), fs = 16, cols, drops, chars = "NPC01アイウエオカキクケコ$#<>/\\";
    function size() { cv.width = innerWidth; cv.height = innerHeight; cols = Math.ceil(cv.width / fs); drops = []; for (var i = 0; i < cols; i++) drops.push(Math.random() * cv.height / fs); }
    size(); addEventListener("resize", size);
    function step() {
      if (document.hidden) return;
      cx.fillStyle = "rgba(10,10,11,.12)"; cx.fillRect(0, 0, cv.width, cv.height);
      var rc = CARDS.rainCfg(), hue = rc.hue !== null ? rc.hue : 200 + NP.aw * 40, sat = rc.hue !== null || rc.rainbow ? 90 : Math.round(NP.aw * 90);
      cx.font = fs + "px monospace";
      for (var i = 0; i < cols; i++) {
        cx.fillStyle = "hsl(" + (rc.rainbow ? (i * 7 + Date.now() / 40) % 360 : hue) + " " + sat + "% 62%)";
        cx.fillText(chars.charAt(Math.floor(Math.random() * chars.length)), i * fs, drops[i] * fs);
        if (drops[i] * fs > cv.height && Math.random() > 0.975) drops[i] = 0; drops[i] += rc.speed;
      }
    }
    if (NP.reduce) step(); else setInterval(step, 50);
  }

  buildHeader(); CARDS.applyFx(); rain();
  /* UI sounds: soft click on buttons and links (games add their own sounds). */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".btn, .chip, .nav nav a, .lang:not(#sfxBtn), .opt, .vote");
    if (b && window.NPCME_SFX && !b.closest(".playinner")) window.NPCME_SFX.play("click");
  }, true);
  /* Cursor spotlight on cards + scroll progress. */
  document.addEventListener("pointermove", function (e) {
    var c = e.target.closest && e.target.closest(".card, .playtile, .xcard, .post"); if (!c) return;
    var r = c.getBoundingClientRect(); c.style.setProperty("--sx", (e.clientX - r.left) + "px"); c.style.setProperty("--sy", (e.clientY - r.top) + "px");
  }, { passive: true });
  addEventListener("scroll", function () { var b = $("#scrollProg"); if (!b) return; var h = document.documentElement.scrollHeight - innerHeight; b.style.transform = "scaleX(" + (h > 0 ? scrollY / h : 0) + ")"; }, { passive: true });
  /* Smooth scrolling (Lenis, MIT, github.com/darkroomengineering/lenis) when loaded and motion is allowed. */
  document.addEventListener("DOMContentLoaded", function () {
    if (NP.reduce || !window.Lenis) return;
    try { var lenis = new window.Lenis({ lerp: 0.12, smoothWheel: true, prevent: function (n) { return !!(n.closest && n.closest("dialog, #mainNav, .playarea textarea")); } }); (function raf(tm) { lenis.raf(tm); requestAnimationFrame(raf); })(performance.now()); NP.lenis = lenis; } catch (e) {}
  });
  buildFooter();
  /* Offline support + "Install app" (PWA). */
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }
  var deferredInstall = null;
  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferredInstall = e; var b = $("#installBtn"); if (b) b.hidden = false; });
  addEventListener("appinstalled", function () { var b = $("#installBtn"); if (b) b.hidden = true; NP.toast(NP.t("ft.installed"), "check"); });
  document.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest("#installBtn")) return;
    if (deferredInstall) { deferredInstall.prompt(); deferredInstall.userChoice.finally(function () { deferredInstall = null; $("#installBtn").hidden = true; }); }
  });
  addEventListener("offline", function () { NP.toast(NP.t("ft.offline"), "info"); });
  NP.init = function () { NP.setLang(NP.lang); CARDS.checkMythic(); CARDS.applyFx(); NP.reveal(document); };
})();
