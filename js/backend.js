/* One data API, two engines.
   - Preview: no keys in config.js. Everything lives in this browser, so the whole flow can be tried before going live.
   - Live: SUPABASE_URL + SUPABASE_ANON_KEY set. Access rules are enforced by the database (supabase/setup.sql). */
(function () {
  "use strict";
  if (window.NPDB) return;
  var C = window.NPCME_CONFIG || {};
  var URL_ = String(C.SUPABASE_URL || "").replace(/\/+$/, ""), KEY = String(C.SUPABASE_ANON_KEY || "");
  var LIVE = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(URL_) && KEY.length > 20 && KEY.indexOf("[") === -1;
  var SECRET = /(0x[a-f0-9]{40}|bc1[a-z0-9]{25,}|(seed phrase|recovery phrase|private key|mnemonic)\s*[:=])/i;
  var DB = (window.NPDB = { live: LIVE });

  function fail(code) { return Promise.reject(new Error(code)); }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } }
  function write(k, v) { localStorage.setItem(k, JSON.stringify(v)); }

  /* ---------- progress snapshot (cards, XP, passport, quests...) ---------- */
  var NOSYNC = { npcme_lang: 1, npcme_db: 1, npcme_board: 1, npcme_sync: 1 };
  function snapshot() { var o = {}; Object.keys(localStorage).sort().forEach(function (k) { if (k.indexOf("npcme_") === 0 && !NOSYNC[k]) o[k] = localStorage.getItem(k); }); return o; }
  function restore(data) {
    Object.keys(snapshot()).forEach(function (k) { localStorage.removeItem(k); });
    Object.keys(data || {}).forEach(function (k) { if (k.indexOf("npcme_") === 0 && !NOSYNC[k] && typeof data[k] === "string") localStorage.setItem(k, data[k]); });
  }
  function hash(o) { var s = Object.keys(o).sort().map(function (k) { return k + "=" + o[k]; }).join("\n"), h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
  function bestScores() { var cs = read("npcme_cards", {}) || {}, out = []; Object.keys(cs.best || {}).forEach(function (g) { var n = Math.round(+cs.best[g]); if (/^[A-Za-z0-9_-]{1,30}$/.test(g) && n >= 0 && n <= 1000000) out.push({ game: g, score: n }); }); return out; }

  /* =================================================================== preview engine */
  function localEngine() {
    function load() { var d = read("npcme_db", null); if (!d || !d.projects) d = seed(); return d; }
    function store(d) { write("npcme_db", d); }
    function now() { return new Date().toISOString(); }
    function seed() {
      var d = { seq: 10, me: null, users: { s1: { id: "s1", handle: "sample_maker", bio: "Sample member.", skills: "art, design" } }, projects: [], follows: [], updates: [], comments: [], milestones: [], offers: [], notes: [], reports: [], wall: [] };
      d.projects.push({ id: 1, owner: "s1", cat: "project", status: "approved", title: "Sample: sticker pack for the awakened", summary: "An example project so you can try following, commenting and offering help.", need: "Someone to draw three more poses.", created_at: now() });
      d.milestones.push({ id: 2, project_id: 1, title: "First five stickers", done: true }, { id: 3, project_id: 1, title: "Share the pack", done: false });
      d.updates.push({ id: 4, project_id: 1, author: "s1", body: "Sample update: the first drafts are done.", created_at: now() });
      store(d); return d;
    }
    function me(d) { return d.me ? d.users[d.me] : null; }
    function need(d) { var u = me(d); if (!u) throw new Error("signin"); if (u.banned) throw new Error("banned"); return u; }
    function clean(t) { if (SECRET.test(t)) throw new Error("secret"); return t; }
    function sees(d, p) { var u = me(d); return p.status === "approved" || (u && (u.admin || p.owner === u.id)); }
    function find(d, id) { var p = d.projects.filter(function (x) { return x.id === +id; })[0]; if (!p || !sees(d, p)) throw new Error("notfound"); return p; }
    function shape(d, p) {
      var u = me(d), f = d.follows.filter(function (x) { return x.project_id === p.id; }), ms = d.milestones.filter(function (x) { return x.project_id === p.id; });
      return Object.assign({}, p, { handle: (d.users[p.owner] || {}).handle || "?", followers: f.length, following: !!u && f.some(function (x) { return x.user_id === u.id; }), mine: !!u && p.owner === u.id,
        updates: d.updates.filter(function (x) { return x.project_id === p.id; }).length, offers: d.offers.filter(function (x) { return x.project_id === p.id; }).length, done: ms.filter(function (m) { return m.done; }).length, total: ms.length });
    }
    function named(d, list) { return list.map(function (x) { return Object.assign({}, x, { handle: (d.users[x.author || x.user_id] || {}).handle || "?" }); }); }
    function note(d, to, pid, kind) { if (to) d.notes.unshift({ id: ++d.seq, user_id: to, project_id: pid, kind: kind, read: false, created_at: now() }); }
    function act(fn) { return new Promise(function (res, rej) { try { var d = load(), out = fn(d); store(d); res(out); } catch (e) { rej(e); } }); }
    function table(k) { return { projects: "projects", updates: "updates", comments: "comments", wall: "wall" }[k]; }
    return {
      me: function () { return act(function (d) { var u = me(d); return u ? Object.assign({}, u) : null; }); },
      /* preview only: "sign in" with any handle; "as admin" lets you try moderation */
      previewSignIn: function (handle, admin) {
        return act(function (d) {
          handle = String(handle).trim(); if (!/^[A-Za-z0-9_]{3,24}$/.test(handle)) throw new Error("handle");
          var u = Object.keys(d.users).map(function (k) { return d.users[k]; }).filter(function (x) { return x.handle === handle; })[0];
          if (u && u.id === "s1") throw new Error("handle");
          if (!u) { u = { id: "u" + ++d.seq, handle: handle, bio: "", skills: "" }; d.users[u.id] = u; }
          u.admin = !!admin; d.me = u.id;
        });
      },
      signOut: function () { return act(function (d) { d.me = null; }); },
      saveProfile: function (p) {
        return act(function (d) {
          var u = need(d); if (!/^[A-Za-z0-9_]{3,24}$/.test(p.handle)) throw new Error("handle");
          if (Object.keys(d.users).some(function (k) { return k !== u.id && d.users[k].handle === p.handle; })) throw new Error("taken");
          u.handle = p.handle; u.bio = clean(String(p.bio).slice(0, 300)); u.skills = clean(String(p.skills).slice(0, 200));
        });
      },
      projects: function () { return act(function (d) { return d.projects.filter(function (p) { return sees(d, p); }).map(function (p) { return shape(d, p); }).reverse(); }); },
      project: function (id) {
        return act(function (d) {
          var p = find(d, id), u = me(d), mine = function (x) { return x.project_id === p.id; }, vis = function (x) { return mine(x) && (!x.hidden || (u && (u.admin || x.author === u.id))); };
          return { project: shape(d, p), updates: named(d, d.updates.filter(vis)).reverse(), comments: named(d, d.comments.filter(vis)), milestones: d.milestones.filter(mine), offers: named(d, d.offers.filter(mine)) };
        });
      },
      create: function (p) { return act(function (d) { var u = need(d); clean(p.title + " " + p.summary + " " + p.need); var id = ++d.seq; d.projects.push({ id: id, owner: u.id, cat: p.cat, title: p.title, summary: p.summary, need: p.need, status: "pending", created_at: now() }); return id; }); },
      edit: function (id, p) { return act(function (d) { var u = need(d), x = find(d, id); if (x.owner !== u.id) throw new Error("denied"); clean(p.title + " " + p.summary + " " + p.need); Object.assign(x, { title: p.title, summary: p.summary, need: p.need, cat: p.cat }); delete x.donate_url; if (x.status !== "hidden") x.status = "pending"; }); },
      follow: function (id, on) {
        return act(function (d) {
          var u = need(d), p = find(d, id); d.follows = d.follows.filter(function (f) { return !(f.user_id === u.id && f.project_id === p.id); });
          if (on) { d.follows.push({ user_id: u.id, project_id: p.id }); if (p.owner !== u.id) note(d, p.owner, p.id, "follow"); }
        });
      },
      post: function (kind, pid, body) {
        return act(function (d) {
          var u = need(d), p = find(d, pid); if (kind === "updates" && p.owner !== u.id) throw new Error("denied");
          d[kind].push({ id: ++d.seq, project_id: p.id, author: u.id, body: clean(body), created_at: now() });
          if (kind === "comments" && p.owner !== u.id) note(d, p.owner, p.id, "comment");
          if (kind === "updates" && p.status === "approved") d.follows.forEach(function (f) { if (f.project_id === p.id && f.user_id !== u.id) note(d, f.user_id, p.id, "update"); });
        });
      },
      addMilestone: function (pid, title) { return act(function (d) { var u = need(d), p = find(d, pid); if (p.owner !== u.id) throw new Error("denied"); d.milestones.push({ id: ++d.seq, project_id: p.id, title: clean(title), done: false }); }); },
      tickMilestone: function (id, done) { return act(function (d) { var u = need(d), m = d.milestones.filter(function (x) { return x.id === id; })[0]; if (!m || find(d, m.project_id).owner !== u.id) throw new Error("denied"); m.done = done; }); },
      offer: function (pid, skill, text) {
        return act(function (d) {
          var u = need(d), p = find(d, pid); if (d.offers.some(function (o) { return o.project_id === p.id && o.user_id === u.id; })) throw new Error("once");
          d.offers.push({ id: ++d.seq, project_id: p.id, user_id: u.id, skill: clean(skill), note: clean(text) }); if (p.owner !== u.id) note(d, p.owner, p.id, "offer");
        });
      },
      feed: function () {
        return act(function (d) {
          var u = need(d), ids = d.follows.filter(function (f) { return f.user_id === u.id; }).map(function (f) { return f.project_id; });
          return named(d, d.updates.filter(function (x) { return ids.indexOf(x.project_id) !== -1 && !x.hidden; })).reverse().slice(0, 30).map(function (x) { x.title = (d.projects.filter(function (p) { return p.id === x.project_id; })[0] || {}).title; return x; });
        });
      },
      notes: function () { return act(function (d) { var u = need(d); return d.notes.filter(function (n) { return n.user_id === u.id; }).slice(0, 40).map(function (n) { return Object.assign({ title: (d.projects.filter(function (p) { return p.id === n.project_id; })[0] || {}).title }, n); }); }); },
      readNotes: function () { return act(function (d) { var u = need(d); d.notes.forEach(function (n) { if (n.user_id === u.id) n.read = true; }); }); },
      report: function (kind, target) { return act(function (d) { var u = need(d); if (!d.reports.some(function (r) { return r.kind === kind && r.target === target && r.reporter === u.id; })) d.reports.push({ id: ++d.seq, kind: kind, target: target, reporter: u.id }); }); },
      queue: function () {
        return act(function (d) {
          if (!need(d).admin) throw new Error("denied");
          var pend = function (x) { return x.status === "pending"; };
          return { projects: named(d, d.projects.filter(pend).map(function (p) { return Object.assign({ author: p.owner }, p); })), wall: named(d, d.wall.filter(pend)),
            reports: d.reports.map(function (r) { var x = d[table(r.kind)].filter(function (y) { return y.id === r.target; })[0] || {}; return Object.assign({ text: x.title || x.body || "" }, r); }) };
        });
      },
      moderate: function (kind, id, status) {
        return act(function (d) {
          if (!need(d).admin) throw new Error("denied"); var x = d[table(kind)].filter(function (y) { return y.id === id; })[0]; if (!x) return;
          if (kind === "updates" || kind === "comments") x.hidden = status === "hidden";
          else { x.status = status; if (kind === "projects") note(d, x.owner, x.id, status); }
        });
      },
      clearReport: function (id) { return act(function (d) { if (!need(d).admin) throw new Error("denied"); d.reports = d.reports.filter(function (r) { return r.id !== id; }); }); },
      ban: function (handle) { return act(function (d) { if (!need(d).admin) throw new Error("denied"); var u = Object.keys(d.users).map(function (k) { return d.users[k]; }).filter(function (x) { return x.handle === handle; })[0]; if (!u || u.admin) throw new Error("notfound"); u.banned = true; }); },
      setDonate: function (id, url) { return act(function (d) { if (!need(d).admin) throw new Error("denied"); if (url && url.indexOf("https://") !== 0) throw new Error("url"); find(d, id).donate_url = url || null; }); },
      wall: function () { return act(function (d) { return named(d, d.wall.filter(function (w) { return w.status === "approved"; })).reverse(); }); },
      addWall: function (cat, body) { return act(function (d) { var u = need(d); d.wall.push({ id: ++d.seq, author: u.id, cat: cat, body: clean(body), status: "pending" }); }); },
      top: function () { return act(function (d) { var u = me(d); return bestScores().map(function (s) { return { game: s.game, score: s.score, handle: u ? u.handle : "you" }; }); }); },
      sync: function () { return Promise.resolve("preview"); },
      exportData: function () { return act(function (d) { var u = need(d); var own = function (x) { return (x.owner || x.author || x.user_id) === u.id; }; return { profile: u, projects: d.projects.filter(own), updates: d.updates.filter(own), comments: d.comments.filter(own), offers: d.offers.filter(own), progress: snapshot() }; }); },
      deleteAccount: function () {
        return act(function (d) {
          var u = need(d), gone = d.projects.filter(function (p) { return p.owner === u.id; }).map(function (p) { return p.id; });
          d.projects = d.projects.filter(function (p) { return p.owner !== u.id; });
          ["follows", "updates", "comments", "milestones", "offers", "notes", "reports", "wall"].forEach(function (k) { d[k] = d[k].filter(function (x) { return (x.author || x.user_id || x.reporter) !== u.id && gone.indexOf(x.project_id) === -1; }); });
          delete d.users[u.id]; d.me = null;
        });
      }
    };
  }

  /* =================================================================== live engine (Supabase) */
  function liveEngine() {
    var ready;
    function sb() {
      if (!ready) ready = new Promise(function (res, rej) {
        var s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js";
        s.integrity = "sha384-8iyj9fdzaHyaEbnrpV+/XO7DfQDpyCLUCXjvf8ZUSCdo2V6Tl2aFEkgp+PKsaN+p"; s.crossOrigin = "anonymous";
        s.onload = function () { res(window.supabase.createClient(URL_, KEY)); }; s.onerror = function () { ready = null; rej(new Error("offline")); };
        document.head.appendChild(s);
      });
      return ready;
    }
    function ok(r) {
      if (!r.error) return r.data;
      var m = r.error.message || "";
      throw new Error(/name is not allowed/i.test(m) ? "handle" : /not allowed/i.test(m) ? "secret" : /too many/i.test(m) ? "rate" : r.error.code === "23505" ? "taken" : /row-level|permission/i.test(m) ? "denied" : /check constraint/i.test(m) ? "invalid" : "server");
    }
    function q(fn) { return sb().then(fn).then(ok); }
    function uid() { return sb().then(function (c) { return c.auth.getSession(); }).then(function (r) { return r.data.session ? r.data.session.user.id : null; }); }
    function must() { return uid().then(function (u) { if (!u) throw new Error("signin"); return u; }); }
    var SEL = "*,followers,profiles!projects_owner_fkey(handle),milestones(done),updates(id),offers(id)";
    function shape(p, me, fset) {
      return Object.assign({}, p, { handle: (p.profiles || {}).handle || "?", followers: +p.followers || 0, following: !!fset[p.id], mine: p.owner === me,
        updates: (p.updates || []).length, offers: (p.offers || []).length, total: (p.milestones || []).length, done: (p.milestones || []).filter(function (m) { return m.done; }).length });
    }
    function myFollows(me) { return me ? q(function (c) { return c.from("follows").select("project_id").eq("user_id", me); }).then(function (r) { var s = {}; r.forEach(function (x) { s[x.project_id] = 1; }); return s; }) : Promise.resolve({}); }
    function named(list) { return list.map(function (x) { x.handle = (x.profiles || {}).handle || "?"; return x; }); }
    var api = {
      me: function () {
        return uid().then(function (id) {
          if (!id) return null;
          return Promise.all([q(function (c) { return c.from("profiles").select("*").eq("id", id).single(); }), q(function (c) { return c.rpc("is_admin"); })]).then(function (r) { return Object.assign(r[0], { admin: r[1] === true }); });
        });
      },
      signIn: function (email) { return q(function (c) { return c.auth.signInWithOtp({ email: email, options: { emailRedirectTo: location.origin + location.pathname.replace(/[^/]*$/, "account.html") } }); }); },
      providers: function () {
        return fetch(URL_ + "/auth/v1/settings", { headers: { apikey: KEY } }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (s) {
          var e = s.external || {}; // Supabase does not report the "x" provider here, so X is switched on with SIGNIN_X in config.js
          return ["google", "x"].filter(function (p) { return e[p] === true || (p === "x" && C.SIGNIN_X === true); });
        }).catch(function () { return []; });
      },
      signInWith: function (provider) {
        if (provider !== "google" && provider !== "x") return fail("invalid");
        return q(function (c) { return c.auth.signInWithOAuth({ provider: provider, options: { redirectTo: location.origin + location.pathname.replace(/[^/]*$/, "account.html") } }); });
      },
      /* database functions from supabase/upgrade-1.sql */
      rpc: function (name, args) {
        return sb().then(function (c) { return c.rpc(name, args || {}); }).then(function (r) {
          if (!r.error) return r.data;
          var m = String(r.error.message || "");
          if (r.error.code === "PGRST202") throw new Error("upgrade");
          if (/^(signin|banned|once|rate|own|closed|denied|notfound|secret|invalid|noitem|turn|energy)$/.test(m)) throw new Error(m);
          throw new Error(/check constraint/i.test(m) ? "invalid" : "server");
        });
      },
      /* private chat attachments (bucket "chat") */
      uid: function () { return must(); },
      upload: function (path, file, type) { return sb().then(function (c) { return c.storage.from("chat").upload(path, file, { contentType: type, upsert: false }); }).then(function (r) { if (r.error) throw new Error(/size|large/i.test(r.error.message) ? "filesize" : "server"); }); },
      fileUrl: function (path) { return sb().then(function (c) { return c.storage.from("chat").createSignedUrl(path, 3600); }).then(function (r) { if (r.error) throw new Error("notfound"); return r.data.signedUrl; }); },
      removeFiles: function (paths) { return sb().then(function (c) { return c.storage.from("chat").remove(paths); }); },
      signOut: function () { return sb().then(function (c) { localStorage.removeItem("npcme_sync"); return c.auth.signOut(); }); },
      saveProfile: function (p) { return must().then(function (id) { return q(function (c) { return c.from("profiles").update({ handle: p.handle, bio: p.bio, skills: p.skills }).eq("id", id); }); }); },
      projects: function () {
        return uid().then(function (me) {
          return Promise.all([q(function (c) { return c.from("projects").select(SEL).order("id", { ascending: false }).limit(200); }), myFollows(me)]).then(function (r) { return r[0].map(function (p) { return shape(p, me, r[1]); }); });
        });
      },
      project: function (pid) {
        return uid().then(function (me) {
          function child(t, fk, asc) { return q(function (c) { return c.from(t).select(fk ? "*,profiles!" + fk + "(handle)" : "*").eq("project_id", pid).order("id", { ascending: asc }).limit(100); }); }
          return Promise.all([q(function (c) { return c.from("projects").select(SEL).eq("id", pid).single(); }), myFollows(me), child("updates", "updates_author_fkey", false), child("comments", "comments_author_fkey", true), child("milestones", null, true), child("offers", "offers_user_id_fkey", true)])
            .then(function (r) { return { project: shape(r[0], me, r[1]), updates: named(r[2]), comments: named(r[3]), milestones: r[4], offers: named(r[5]) }; });
        });
      },
      create: function (p) { return must().then(function () { return q(function (c) { return c.from("projects").insert({ title: p.title, cat: p.cat, summary: p.summary, need: p.need }).select("id").single(); }); }).then(function (r) { return r.id; }); },
      edit: function (id, p) { return q(function (c) { return c.from("projects").update({ title: p.title, cat: p.cat, summary: p.summary, need: p.need }).eq("id", id); }); },
      follow: function (pid, on) { return must().then(function (me) { return q(function (c) { return on ? c.from("follows").insert({ project_id: pid }) : c.from("follows").delete().eq("user_id", me).eq("project_id", pid); }); }); },
      post: function (kind, pid, body) { return must().then(function () { return q(function (c) { return c.from(kind).insert({ project_id: pid, body: body }); }); }); },
      addMilestone: function (pid, title) { return q(function (c) { return c.from("milestones").insert({ project_id: pid, title: title }); }); },
      tickMilestone: function (id, done) { return q(function (c) { return c.from("milestones").update({ done: done }).eq("id", id); }); },
      offer: function (pid, skill, note) { return must().then(function () { return q(function (c) { return c.from("offers").insert({ project_id: pid, skill: skill, note: note }); }); }).catch(function (e) { throw e.message === "taken" ? new Error("once") : e; }); },
      feed: function () {
        return must().then(function (me) { return myFollows(me); }).then(function (s) {
          var ids = Object.keys(s); if (!ids.length) return [];
          return q(function (c) { return c.from("updates").select("*,profiles!updates_author_fkey(handle),projects(title)").in("project_id", ids).eq("hidden", false).order("id", { ascending: false }).limit(30); }).then(function (r) { return named(r).map(function (x) { x.title = (x.projects || {}).title; return x; }); });
        });
      },
      notes: function () { return must().then(function () { return q(function (c) { return c.from("notifications").select("*,projects(title)").order("id", { ascending: false }).limit(40); }); }).then(function (r) { return r.map(function (n) { n.title = (n.projects || {}).title; return n; }); }); },
      readNotes: function () { return must().then(function (me) { return q(function (c) { return c.from("notifications").update({ read: true }).eq("user_id", me).eq("read", false); }); }); },
      report: function (kind, target) { return must().then(function () { return q(function (c) { return c.from("reports").insert({ kind: kind, target: target }); }); }).catch(function (e) { if (e.message !== "taken") throw e; }); },
      queue: function () {
        return Promise.all([
          q(function (c) { return c.from("projects").select("*,profiles!projects_owner_fkey(handle)").eq("status", "pending").order("id"); }),
          q(function (c) { return c.from("wall").select("*,profiles!wall_author_fkey(handle)").eq("status", "pending").order("id"); }),
          q(function (c) { return c.from("reports").select("*").order("id"); })
        ]).then(function (r) {
          return Promise.all(r[2].map(function (x) { return q(function (c) { return c.from(x.kind).select("*").eq("id", x.target).maybeSingle(); }).then(function (y) { x.text = y ? y.title || y.body : ""; return x; }); }))
            .then(function (reports) { return { projects: named(r[0]), wall: named(r[1]), reports: reports }; });
        });
      },
      moderate: function (kind, id, status) { return q(function (c) { return c.from(kind).update(kind === "updates" || kind === "comments" ? { hidden: status === "hidden" } : { status: status }).eq("id", id); }); },
      clearReport: function (id) { return q(function (c) { return c.from("reports").delete().eq("id", id); }); },
      ban: function (handle) { return q(function (c) { return c.from("profiles").select("id").eq("handle", handle).maybeSingle(); }).then(function (p) { if (!p) throw new Error("notfound"); return q(function (c) { return c.from("banned").insert({ user_id: p.id }); }); }); },
      setDonate: function (id, url) { if (url && url.indexOf("https://") !== 0) return fail("url"); return q(function (c) { return c.from("projects").update({ donate_url: url || null }).eq("id", id); }); },
      wall: function () { return q(function (c) { return c.from("wall").select("*,profiles!wall_author_fkey(handle)").eq("status", "approved").order("id", { ascending: false }).limit(60); }).then(named); },
      addWall: function (cat, body) { return must().then(function () { return q(function (c) { return c.from("wall").insert({ cat: cat, body: body }); }); }); },
      top: function () { return q(function (c) { return c.from("scores").select("game,score,profiles(handle)").order("score", { ascending: false }).limit(200); }).then(named); },
      /* Cloud save. Returns "saved" | "same" | "restored" (reload the page) | "conflict" (ask the member) | "signedout".
         force: "up" keeps this device, "down" takes the cloud copy. */
      sync: function (force) {
        return uid().then(function (me) {
          if (!me) return "signedout";
          var local = snapshot(), h = hash(local), meta = read("npcme_sync", null);
          return q(function (c) { return c.from("saves").select("data,rev").eq("user_id", me).maybeSingle(); }).then(function (cloud) {
            function mark(rev, hh) { write("npcme_sync", { uid: me, rev: rev, hash: hh }); }
            function scores() { var s = bestScores(); return s.length ? q(function (c) { return c.from("scores").upsert(s.map(function (x) { return { user_id: me, game: x.game, score: x.score }; })); }).catch(function () {}) : Promise.resolve(); }
            function up() {
              var rev = cloud ? cloud.rev + 1 : 1;
              return q(function (c) { return cloud ? c.from("saves").update({ data: local, rev: rev, updated_at: new Date().toISOString() }).eq("user_id", me).eq("rev", cloud.rev).select("rev") : c.from("saves").insert({ data: local, rev: rev }).select("rev"); })
                .then(function (r) { if (!r.length) return "conflict"; mark(rev, h); return scores().then(function () { return "saved"; }); });
            }
            function down() { restore(cloud.data); mark(cloud.rev, hash(snapshot())); return "restored"; }
            if (force === "up" || !cloud) return up();
            if (force === "down") return down();
            if (hash(cloud.data) === h) { mark(cloud.rev, h); return "same"; }
            var linked = meta && meta.uid === me;
            if (linked && meta.rev === cloud.rev) return up();
            if ((linked && meta.hash === h) || (!meta && !local.npcme_cards)) return down();
            return "conflict";
          });
        });
      },
      exportData: function () {
        return must().then(function (me) {
          function mine(t, col) { return q(function (c) { return c.from(t).select("*").eq(col, me); }); }
          return Promise.all([mine("profiles", "id"), mine("projects", "owner"), mine("updates", "author"), mine("comments", "author"), mine("offers", "user_id"), mine("wall", "author"), mine("follows", "user_id"), mine("saves", "user_id"), mine("scores", "user_id")])
            .then(function (r) { return { profile: r[0][0], projects: r[1], updates: r[2], comments: r[3], offers: r[4], wall: r[5], follows: r[6], save: r[7][0], scores: r[8] }; });
        });
      },
      deleteAccount: function () { return must().then(function () { return api.rpc("my_files").then(function (f) { return f && f.length ? api.removeFiles(f) : null; }).catch(function () {}); }).then(function () { return q(function (c) { return c.rpc("delete_my_account"); }); }).then(function () { return sb(); }).then(function (c) { localStorage.removeItem("npcme_sync"); return c.auth.signOut({ scope: "local" }); }); }
    };
    return api;
  }

  var engine = LIVE ? liveEngine() : localEngine();
  Object.keys(engine).forEach(function (k) { DB[k] = engine[k]; });

  /* Keep progress saved on every page: once on load, and when the tab is hidden. Conflicts are left for the panel. */
  if (LIVE) {
    var busy = false;
    var auto = function (reload) {
      var linked = read("npcme_sync", null); if (busy || (!linked && !Object.keys(localStorage).some(function (k) { return /^sb-.*-auth-token$/.test(k); }))) return;
      busy = true; DB.sync().then(function (r) { busy = false; if (r === "restored" && reload) location.reload(); }).catch(function () { busy = false; });
    };
    auto(true);
    var badge = function () {
      var target = document.querySelector(".userbtn");
      if (!target || document.visibilityState !== "visible" || !Object.keys(localStorage).some(function (k) { return /^sb-.*-auth-token$/.test(k); })) return;
      DB.rpc("inbox").then(function (d) {
        var n = d ? Number(d.chat) + Number(d.notes) : 0, b = target.querySelector(".ubadge");
        if (!n) { if (b) b.remove(); return; }
        if (!b) { b = document.createElement("b"); b.className = "ubadge"; target.appendChild(b); }
        b.textContent = n > 99 ? "99+" : String(n);
      }).catch(function () {});
    };
    setTimeout(badge, 1200); setInterval(badge, 45000);
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") auto(false); });
  }
})();
