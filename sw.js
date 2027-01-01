/* NPCme service worker: offline support + installable app.
   HTML/JS/CSS: network first (updates show immediately), cached copy when offline.
   Images, fonts, CDN libraries: cache first. Bump VERSION to drop old caches. */
var VERSION = "npcme-v12.0";
var CORE = ["./", "js/world-missions.js", "js/world-new.js", "js/world-life.js", "js/content-city.js", "js/city-admin.js", "world.html", "js/world.js", "js/i18n-world.js", "arena.html", "js/arena.js", "people.html", "js/people.js", "chat.html", "js/chat.js", "canvas.html", "challenge.html", "story.html", "profile.html", "js/together.js", "projects.html", "account.html", "admin.html", "js/backend.js", "js/panel.js", "js/i18n-panel.js", "index.html", "cards.html", "apps.html", "secrets.html", "roadmap.html", "whitepaper.html", "join.html", "404.html", "js/content-community.js", "awaken.html", "js/awaken.js", "js/content-awaken.js", "js/i18n-awaken.js", "js/tools.js", "js/wall.js", "game.html", "js/clash.js",
  "css/style.css", "manifest.webmanifest", "assets/favicon.svg", "assets/icon-192.png", "assets/icon-512.png",
  "js/config.js", "js/sfx.js", "js/i18n.js", "js/i18n-pages.js", "js/i18n-cards.js", "js/icons.js", "js/mascot.js", "js/illustrations.js",
  "js/content-cards.js", "js/content-battle.js", "js/shell.js", "js/app.js", "js/apps.js", "js/cards.js", "js/cardart.js",
  "js/pages.js", "js/secrets.js", "js/content-wp.js", "js/content-roadmap.js", "js/content-join.js", "js/content-secrets.js"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) { return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request; if (req.method !== "GET") return;
  var url = new URL(req.url), same = url.origin === self.location.origin;
  var cdn = /^(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(url.hostname);
  if (!same && !cdn) return;
  if (/\.(webm|mp4)$/.test(url.pathname) || req.headers.has("range")) return; // let the browser stream video directly
  var dynamic = same && (req.mode === "navigate" || /\.(html|js|css|webmanifest)$/.test(url.pathname) || url.pathname.endsWith("/"));
  if (dynamic) {
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok) { var cp = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, cp); }); }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || (req.mode === "navigate" ? caches.match("index.html") : Response.error()); });
    }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (res) { if (res.ok || res.type === "opaque") { var cp = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, cp); }); } return res; });
  }));
});
