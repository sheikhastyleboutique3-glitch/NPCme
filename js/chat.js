/* Members' chat (chat.html): lobby, groups, project rooms, NPC stickers and reactions, attachments, voice notes, calls.
   Member text only ever goes in through textContent. Also adds reported messages to the admin page. */
(function () {
  "use strict";
  var NP = window.NPCME, t = NP.t, DB = window.NPDB;
  var EMOJI = ["awake", "love", "laugh", "fire", "wow", "sad", "clap", "zzz"];
  var MAX = 10 * 1024 * 1024, TYPES = /^(image\/(jpeg|png|gif|webp)|audio\/(webm|ogg|mp4|mpeg)|video\/(mp4|webm|quicktime)|application\/pdf|text\/plain)$/;
  var urls = {};

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) { e.textContent = text; e.setAttribute("dir", "auto"); } return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  function btn(label, icon, fn, cls, aria) { var b = NP.ib("button", cls === undefined ? "btn" : cls, label, icon); if (aria) { b.setAttribute("aria-label", aria); b.title = aria; } b.addEventListener("click", fn); return b; }
  function say(e) { NP.toast(t("er." + (e && e.message), "") || t("er.server")); }
  function rpc(n, a) { return DB.rpc ? DB.rpc(n, a) : Promise.reject(new Error("upgrade")); }
  function sfx(n) { if (window.NPCME_SFX) window.NPCME_SFX.play(n); }

  /* ---------- NPC emojis: the character's face plus a small mark ---------- */
  var MARK = { awake: '<path fill="#7df9ff" d="M12 2l2 8 8 2-8 2-2 8-2-8-8-2 8-2z"/>', love: '<path fill="#ff4f8b" d="M12 21s-8-5.2-8-11a4.4 4.4 0 018-2.6A4.4 4.4 0 0120 10c0 5.8-8 11-8 11z"/>', laugh: '<text x="12" y="17" text-anchor="middle" font-size="13" font-weight="900" fill="#ffd24a">HA</text>',
    fire: '<path fill="#ff7a2f" d="M12 2c1 5 7 7 7 13a7 7 0 01-14 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4 0-7 2-10z"/>', wow: '<path fill="#ffd24a" d="M10 3h4l-1 12h-2zM12 18a2 2 0 110 4 2 2 0 010-4z"/>', sad: '<path fill="#5cc8ff" d="M12 3s7 8 7 12a7 7 0 01-14 0c0-4 7-12 7-12z"/>',
    clap: '<path stroke="#46d17a" stroke-width="3" stroke-linecap="round" d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.500M15.500 15.500L19 19M19 5l-3.500 3.500M8.500 15.500L5 19"/>', zzz: '<path fill="none" stroke="#b9a6ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M4 6h7l-7 8h7M14 3h6l-6 6h6"/>' };
  var faces = {};
  function face(awake) { var k = awake ? "a" : "s"; if (!faces[k]) faces[k] = window.npcmeMascot ? window.npcmeMascot(awake, "ch" + k, false) : ""; return faces[k]; }
  function emoji(name, big) {
    var s = el("span", "npc-e" + (big ? " big" : "") + " e-" + name);
    s.innerHTML = face(name !== "zzz" && name !== "sad") + '<svg class="mark" viewBox="0 0 24 24" aria-hidden="true">' + MARK[name] + "</svg>";
    s.setAttribute("role", "img"); s.setAttribute("aria-label", "NPC " + name);
    return s;
  }
  function avatar(handle) { var s = el("span", "avatar"); s.innerHTML = face(true); s.style.filter = "hue-rotate(" + (NP.fnv(handle) % 360) + "deg)"; return s; }

  /* ---------- private files ---------- */
  function fileUrl(path) {
    var c = urls[path]; if (c && c.until > Date.now()) return c.p;
    var p = DB.fileUrl(path); urls[path] = { p: p, until: Date.now() + 50 * 60000 }; p.catch(function () { delete urls[path]; }); return p;
  }
  function attachment(m) {
    var box = el("div", "attach"), type = m.type || "";
    fileUrl(m.path).then(function (u) {
      if (!/^https:\/\//.test(u)) return;
      var n;
      if (/^image\//.test(type)) { n = el("img"); n.src = u; n.alt = m.file || ""; n.loading = "lazy"; n.addEventListener("click", function () { window.open(u, "_blank", "noopener"); }); }
      else if (/^audio\//.test(type)) { n = el("audio"); n.controls = true; n.preload = "none"; n.src = u; }
      else if (/^video\//.test(type)) { n = el("video"); n.controls = true; n.preload = "metadata"; n.playsInline = true; n.src = u; }
      else { n = NP.ib("a", "btn", m.file || "file", "doc"); n.href = u; n.target = "_blank"; n.rel = "noopener noreferrer"; }
      box.appendChild(n);
    }).catch(function () { box.appendChild(el("span", "tag", t("ch.noFile"))); });
    return box;
  }

  /* ================================================================ chat page */
  var root = document.getElementById("app");
  if (document.body.getAttribute("data-page") === "chat") start();

  function start() {
    var me = null, room = 0, ver = 0, info = null, nodes = {}, newest = 0, timer = 0, listTimer = 0, busy = false, recorder = null;
    var side = el("aside", "chside card"), main = el("section", "chmain card"), head = el("div", "chhead"), list = el("div", "chlist"), foot = el("div", "chfoot");

    function layout() { root.textContent = ""; add(root, add(el("div", "chat"), side, add(main, head, list, foot))); }
    function drawRooms() {
      return rpc("chat_rooms", {}).then(function (d) {
        var open = side.querySelector("details[open]"), typing = side.contains(document.activeElement) && /INPUT/.test(document.activeElement.tagName);
        if (typing) return d;
        side.textContent = "";
        d.mine.forEach(function (r) {
          var a = el("a", "chroom" + (r.id === room ? " on" : "")); a.href = "#r=" + r.id;
          add(a, NP.ib("span", "", r.name, r.kind === "lobby" ? "globe" : r.kind === "project" ? "bolt" : r.kind === "direct" ? "user" : "team"), r.unread && r.id !== room ? el("b", "unread", String(r.unread)) : null);
          side.appendChild(a);
        });
        var make = el("details", "chmake"); make.open = !!open;
        var name = el("input"); name.type = "text"; name.maxLength = 90; name.placeholder = t("ch.groupName"); name.setAttribute("aria-label", t("ch.groupName"));
        var pub = el("input"); pub.type = "checkbox";
        var code = el("input"); code.type = "text"; code.maxLength = 32; code.placeholder = t("ch.code"); code.setAttribute("aria-label", t("ch.code"));
        add(make, el("summary", "", t("ch.newGroup")), name, add(el("label", "chopen"), pub, el("span", "", t("ch.openGroup"))),
          btn(t("ch.create"), "team", function () { if (name.value.trim().length < 2) return name.focus(); rpc("create_group", { n: name.value.trim(), is_open: pub.checked }).then(function (id) { location.hash = "#r=" + id; }).catch(say); }, "btn pri"),
          code, btn(t("ch.join"), "arrow", function () { if (code.value.trim()) join(code.value.trim()); }));
        side.appendChild(make);
        if (d.open.length) { side.appendChild(el("h4", "", t("ch.openGroups"))); d.open.forEach(function (r) { side.appendChild(btn(r.name + " · " + r.members, "team", function () { rpc("join_open", { r: r.id }).then(function () { location.hash = "#r=" + r.id; }).catch(say); }, "chroom")); }); }
        return d;
      });
    }
    function join(code) { rpc("join_code", { c: code.replace(/^.*#join=/, "") }).then(function (id) { location.hash = "#r=" + id; }).catch(say); }

    /* ---------- one room ---------- */
    function call(video) {
      var url = "https://meet.jit.si/npcme-" + encodeURIComponent(info.call) + (video ? "" : "#config.startWithVideoMuted=true");
      window.open(url, "_blank", "noopener");
      rpc("send_message", { r: room, b: video ? "[[call:video]]" : "[[call:voice]]", path: null, ftype: null, fname: null }).then(poll).catch(say);
    }
    function drawHead() {
      head.textContent = "";
      var back = btn("", "arrow", function () { location.hash = ""; }, "icb chback", t("ch.back"));
      var online = info.members.filter(function (m) { return m.online; });
      var people = el("details", "chpeople"); add(people, el("summary", "", online.length + " " + t("ch.online") + " · " + info.members.length));
      var pl = el("div", "chplist");
      info.members.forEach(function (m) {
        var row = add(el("div", "row"), el("i", "dot" + (m.online ? " on" : "")), (function () { var a = el("a", "who", "@" + m.handle); a.href = "profile.html#" + m.handle; return a; })());
        if (info.owner && info.kind !== "lobby" && m.handle !== me.handle) add(row, btn(t("tg.remove"), "close", function () { if (confirm(t("ch.kickSure"))) rpc("kick", { r: room, h: m.handle }).then(poll).catch(say); }, "linkbtn"));
        add(pl, row);
      });
      add(people, pl);
      var title = add(el("div", "chtitle"), el("b", "", info.name), people);
      if (info.project) { var pa = el("a", "who", t("ch.openProject")); pa.href = "projects.html#p=" + info.project; add(title, pa); }
      add(head, back, title,
        btn("", "phone", function () { call(false); }, "icb", t("ch.voiceCall")), btn("", "camera", function () { call(true); }, "icb", t("ch.videoCall")),
        info.code ? btn("", "share", function () { NP.share({ text: t("ch.invite") + " " + info.name, url: NP.abs("chat.html#join=" + info.code) }); }, "icb", t("ch.inviteBtn")) : null,
        info.kind !== "lobby" ? btn("", "close", function () { if (confirm(t(info.owner && info.kind === "group" ? "ch.closeSure" : "ch.leaveSure"))) rpc("leave_room", { r: room }).then(function () { location.hash = ""; }).catch(say); }, "icb", t("ch.leave")) : null);
    }
    function body(m) {
      var wrap = el("div", "txt"), call_ = /^\[\[call:(voice|video)\]\]$/.exec(m.body);
      if (call_) { add(wrap, NP.ib("b", "", t("ch.started." + call_[1]), call_[1] === "video" ? "camera" : "phone"), btn(t("ch.joinCall"), "arrow", function () { window.open("https://meet.jit.si/npcme-" + encodeURIComponent(info.call) + (call_[1] === "video" ? "" : "#config.startWithVideoMuted=true"), "_blank", "noopener"); }, "btn pri")); return wrap; }
      var only = /^(\s*\[\[s:[a-z]+\]\]\s*)+$/.test(m.body);
      m.body.split(/(\[\[s:[a-z]+\]\])/).forEach(function (part) {
        var s = /^\[\[s:([a-z]+)\]\]$/.exec(part);
        if (s && EMOJI.indexOf(s[1]) !== -1) wrap.appendChild(emoji(s[1], only)); else if (part) wrap.appendChild(document.createTextNode(part));
      });
      wrap.setAttribute("dir", "auto"); return wrap;
    }
    function message(m) {
      var d = el("div", "msg2" + (m.mine ? " mine" : ""));
      if (m.blocked) { add(d, el("span", "tag", t("ch.blockedMsg")), btn(t("ch.unblock"), "eye", function () { rpc("block_member", { h: m.handle, blocking: false }).then(poll).catch(say); }, "linkbtn")); return d; }
      var bubble = el("div", "bubble"), who = el("a", "who", "@" + m.handle); who.href = "profile.html#" + m.handle;
      add(bubble, add(el("div", "meta"), who, el("small", "", new Date(m.at).toLocaleTimeString(NP.lang === "ar" ? "ar-QA" : "en-GB", { hour: "2-digit", minute: "2-digit" }))));
      if (m.deleted) add(bubble, el("p", "tag", t("ch.deleted")));
      else {
        if (m.body) add(bubble, body(m));
        if (m.path) add(bubble, attachment(m));
        var reacts = el("div", "reacts");
        m.reactions.forEach(function (r) { var b = btn(String(r.n), null, function () { rpc("react", { m: m.id, e: r.e }).then(poll).catch(say); }, "react" + (r.me ? " on" : "")); b.insertBefore(emoji(r.e), b.firstChild); add(reacts, b); });
        var picker = el("details", "rpick"); add(picker, el("summary", "", "+"));
        var grid = el("div", "egrid"); EMOJI.forEach(function (n) { var b = btn("", null, function () { picker.open = false; sfx("click"); rpc("react", { m: m.id, e: n }).then(poll).catch(say); }, "", "NPC " + n); b.appendChild(emoji(n)); add(grid, b); }); add(picker, grid);
        var more = el("details", "mmore"); add(more, el("summary", "", "•••"));
        var acts = el("div", "row");
        if (m.mine || info.owner) add(acts, btn(t("ch.delete"), "close", function () { rpc("delete_message", { m: m.id }).then(function (path) { if (path) DB.removeFiles([path]).catch(function () {}); return poll(); }).catch(say); }, "linkbtn"));
        if (!m.mine) add(acts, btn(t("pb.report"), "shield", function () { rpc("report_message", { m: m.id }).then(function () { NP.toast(t("pb.reported")); }).catch(say); }, "linkbtn"),
          btn(t("ch.block"), "lock", function () { if (confirm(t("ch.blockSure"))) rpc("block_member", { h: m.handle, blocking: true }).then(poll).catch(say); }, "linkbtn"));
        add(more, acts);
        add(bubble, add(reacts, picker, more));
      }
      return add(d, m.mine ? null : avatar(m.handle), bubble);
    }
    /* only changed messages are redrawn, so a playing voice note or video is not restarted */
    function draw(d) {
      var atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 80, first = !newest, seen = {}, incoming = false;
      info = d; ver = d.ver; drawHeadIfChanged();
      d.messages.forEach(function (m) {
        seen[m.id] = 1; var key = JSON.stringify([m, info.owner]), n = nodes[m.id];
        if (!n) { n = nodes[m.id] = { el: message(m), key: key }; list.appendChild(n.el); if (m.id > newest) { if (!first && !m.mine && !m.blocked) incoming = true; newest = m.id; } }
        else if (n.key !== key) { var fresh = message(m); list.replaceChild(fresh, n.el); nodes[m.id] = { el: fresh, key: key }; }
      });
      Object.keys(nodes).forEach(function (id) { if (!seen[id]) { nodes[id].el.remove(); delete nodes[id]; } });
      var empty = list.querySelector(".chempty"); if (empty) empty.remove();
      if (!d.messages.length) list.appendChild(el("p", "chempty verdict", t("ch.empty")));
      if (first || atEnd) list.scrollTop = list.scrollHeight;
      if (incoming) sfx("flip");
    }
    var headKey = "";
    function drawHeadIfChanged() { var k = JSON.stringify([info.name, info.code, info.owner, info.members, NP.lang]); if (k !== headKey) { headKey = k; var was = head.querySelector(".chpeople[open]"); drawHead(); if (was) head.querySelector(".chpeople").open = true; } }
    function poll() {
      if (!room) return Promise.resolve();
      var r = room;
      return rpc("chat_poll", { r: r, v: ver }).then(function (d) {
        if (r !== room) return;
        if (d) draw(d); else if (Date.now() % 30000 < 3000) ver = 0; /* refresh who is online now and then */
      }).catch(function (e) { if (r === room && (e.message === "denied" || e.message === "banned")) { say(e); location.hash = ""; } });
    }

    /* ---------- writing ---------- */
    function sendText(text) { return rpc("send_message", { r: room, b: text, path: null, ftype: null, fname: null }).then(function () { sfx("click"); return poll(); }); }
    function sendFile(file, caption) {
      var type = String(file.type || "").split(";")[0];
      if (!TYPES.test(type)) return Promise.reject(new Error("filetype"));
      if (file.size > MAX) return Promise.reject(new Error("filesize"));
      var r = room, ext = ((/\.([A-Za-z0-9]{1,5})$/.exec(file.name || "") || [])[1] || type.split("/")[1]).replace(/[^A-Za-z0-9]/g, "").slice(0, 5);
      NP.toast(t("ch.uploading"), "upload");
      return DB.uid().then(function (u) {
        var path = r + "/" + u + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
        return DB.upload(path, file, type).then(function () { return rpc("send_message", { r: r, b: caption, path: path, ftype: type, fname: (file.name || "voice." + ext).slice(0, 120) }).catch(function (e) { DB.removeFiles([path]).catch(function () {}); throw e; }); });
      }).then(function () { sfx("click"); return poll(); });
    }
    function record(button) {
      if (recorder) { recorder.stop(); return; }
      if (!navigator.mediaDevices || !window.MediaRecorder) return say(new Error("nomic"));
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        var type = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4", chunks = [], r = room;
        recorder = new MediaRecorder(stream, { mimeType: type });
        var stop = setTimeout(function () { if (recorder) recorder.stop(); }, 120000);
        recorder.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
        recorder.onstop = function () {
          clearTimeout(stop); stream.getTracks().forEach(function (x) { x.stop(); }); recorder = null; button.classList.remove("rec");
          if (r !== room || !chunks.length) return; /* left the room: throw the recording away */
          var blob = new Blob(chunks, { type: type }); sendFile(new File([blob], "voice." + (type === "audio/webm" ? "webm" : "m4a"), { type: type }), "").catch(say);
        };
        recorder.start(); button.classList.add("rec"); NP.toast(t("ch.recording"), "mic");
      }).catch(function () { say(new Error("nomic")); });
    }
    function drawFoot() {
      foot.textContent = "";
      var ta = el("textarea"); ta.maxLength = 2000; ta.rows = 1; ta.placeholder = t("ch.write"); ta.setAttribute("aria-label", t("ch.write")); ta.setAttribute("dir", "auto");
      var file = el("input"); file.type = "file"; file.accept = "image/*,audio/*,video/*,application/pdf,text/plain"; file.hidden = true;
      var stickers = el("div", "egrid stickers"); stickers.hidden = true;
      EMOJI.forEach(function (n) { var b = btn("", null, function () { stickers.hidden = true; sendText("[[s:" + n + "]]").catch(say); }, "", "NPC " + n); b.appendChild(emoji(n, true)); add(stickers, b); });
      function send() { var v = ta.value.trim(); if (!v || busy) return; busy = true; sendText(v).then(function () { ta.value = ""; }).catch(say).then(function () { busy = false; ta.focus(); }); }
      ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !/android|iphone|ipad/i.test(navigator.userAgent)) { e.preventDefault(); send(); } });
      file.addEventListener("change", function () { var f = file.files[0]; file.value = ""; if (f) sendFile(f, ta.value.trim()).then(function () { ta.value = ""; }).catch(say); });
      var mic = btn("", "mic", function () { record(mic); }, "icb", t("ch.voiceNote"));
      var smile = btn("", null, function () { stickers.hidden = !stickers.hidden; }, "icb", t("ch.stickers")); smile.appendChild(emoji("awake"));
      add(foot, stickers, add(el("div", "chrow"), smile, btn("", "clip", function () { file.click(); }, "icb", t("ch.attach")), mic, ta, btn("", "arrow", send, "icb send", t("ch.send"))), file, el("p", "note", t("ch.rules")));
    }

    function open(id) {
      room = id; ver = 0; info = null; nodes = {}; newest = 0; headKey = ""; if (recorder) recorder.stop();
      list.textContent = ""; head.textContent = ""; foot.textContent = "";
      root.firstChild.classList.toggle("inroom", !!id);
      if (!id) { add(list, el("p", "chempty verdict", t("ch.pick"))); return drawRooms(); }
      drawFoot(); return poll().then(drawRooms);
    }
    function route() {
      var h = location.hash, m;
      if ((m = /^#join=([a-f0-9]{32})$/.exec(h))) return join(m[1]);
      if ((m = /^#p=(\d+)$/.exec(h))) return rpc("project_room", { p: +m[1] }).then(function (id) { location.replace("#r=" + id); }).catch(function (e) { say(e); location.replace("#"); });
      m = /^#r=(\d+)$/.exec(h);
      open(m ? +m[1] : 0).catch(say);
    }
    function loop() { clearTimeout(timer); timer = setTimeout(function () { (document.visibilityState === "visible" ? poll() : Promise.resolve()).then(loop, loop); }, 3000); }
    function boot() {
      clearTimeout(timer); clearInterval(listTimer);
      DB.me().then(function (u) {
        me = u;
        if (!me) { root.textContent = ""; var a = NP.ib("a", "btn pri", t("pn.signTitle"), "user"); a.href = "account.html"; add(root, add(el("div", "card"), el("p", "verdict", t("ch.signIn")), a)); return; }
        return rpc("chat_rooms", {}).then(function () {
          layout(); route(); loop();
          listTimer = setInterval(function () { if (document.visibilityState === "visible") drawRooms().catch(function () {}); }, 15000);
        });
      }).catch(function (e) { root.textContent = ""; add(root, el("p", "card verdict", t("er." + e.message, "") || t("er.server"))); });
    }
    window.addEventListener("hashchange", function () { if (me && root.contains(list)) route(); });
    NP.onLang(boot); NP.init(); boot();
  }

  /* ---------- reported messages on the admin page (called by panel.js) ---------- */
  var before = window.NPX && window.NPX.admin;
  if (window.NPX) window.NPX.admin = function (box, rerender) {
    if (before) before(box, rerender);
    rpc("chat_reports", {}).then(function (items) {
      if (!box.isConnected) return;
      var s = add(el("section", "card psec"), el("h3", "", t("ch.reports") + " (" + items.length + ")"));
      items.forEach(function (m) {
        add(s, add(el("div", "entry"), el("div", "tag", "@" + m.handle), el("p", "", m.body), m.path ? attachment({ path: m.path, type: /\.(jpe?g|png|gif|webp)$/i.test(m.path) ? "image/x" : "", file: m.file }) : null,
          add(el("div", "row"), btn(t("ch.delete"), "close", function () { rpc("delete_message", { m: m.id }).then(function (p) { if (p) DB.removeFiles([p]).catch(function () {}); rerender(); }).catch(say); }, "btn pri"),
            btn(t("ad.dismiss"), "check", function () { rpc("dismiss_report", { m: m.id }).then(rerender).catch(say); }))));
      });
      if (!items.length) add(s, el("p", "verdict", t("ad.none")));
      add(box, s);
    }).catch(function () {});
  };
})();
