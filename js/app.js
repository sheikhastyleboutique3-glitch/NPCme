(function () {
  "use strict";
  var NP = window.NPCME, C = NP.C, $ = NP.$, $$ = NP.$$, LS = NP.LS, t = NP.t, toast = NP.toast, reduce = NP.reduce;
  var download = NP.download, real = NP.real, safeUrl = NP.safeUrl, setLink = NP.setLink, fnv = NP.fnv;

  // glitch #7 lives in the shared footer
  (function () { var c = $("footer.site .copy"); if (c) { var b = document.createElement("button"); b.className = "spot"; b.setAttribute("data-spot", "7"); b.setAttribute("aria-label", "glitch"); b.style.cssText = "position:relative;display:inline-block;margin-inline-end:8px"; b.textContent = "\u2592"; c.insertBefore(b, c.firstChild); } })();

  function burst(x, y) {
    if (reduce) return;
    for (var i = 0; i < 16; i++) {
      var p = document.createElement("i"); p.className = "burst";
      p.style.left = x + "px"; p.style.top = y + "px"; p.style.background = "hsl(" + Math.floor(Math.random() * 360) + " 90% 60%)";
      document.body.appendChild(p);
      var a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 70;
      var an = p.animate([{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: "translate(" + Math.cos(a) * d + "px," + Math.sin(a) * d + "px) scale(0)", opacity: 0 }], { duration: 700, easing: "ease-out" });
      an.onfinish = (function (n) { return function () { n.remove(); }; })(p);
    }
  }

  /* ---------- config links ---------- */
  setLink($("#ctaTg"), C.TELEGRAM_URL); setLink($("#ctaX"), C.X_URL);
  setLink($("#fatherX"), C.FATHER_X); setLink($("#fatherTg"), C.FATHER_TG);
  setLink($("#buyLink"), C.BUY_URL); setLink($("#chartLink"), C.CHART_URL); setLink($("#expLink"), C.EXPLORER_URL);
  function setBuy() {
    $("#chainVal").textContent = real(C.CHAIN) ? C.CHAIN : t("buy.soon");
    $("#caVal").textContent = real(C.CONTRACT_ADDRESS) ? C.CONTRACT_ADDRESS : t("buy.soon");
  }
  $("#caCopy").addEventListener("click", function () {
    if (!real(C.CONTRACT_ADDRESS)) { toast(t("buy.soon")); return; }
    var done = function () { toast(t("buy.copied")); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(C.CONTRACT_ADDRESS).then(done, done);
    else { var ta = document.createElement("textarea"); ta.value = C.CONTRACT_ADDRESS; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (e) {} ta.remove(); done(); }
  });

  /* ---------- mascots ---------- */
  $("#heroMascot").innerHTML = window.npcmeMascot(true, "hero", true);
  $("#pairFather").innerHTML = window.npcmeMascot(false, "father", false, { father: true }) + "<div>$NPC</div>";
  $("#pairSon").innerHTML = window.npcmeMascot(true, "son", false) + "<div>$NPCme</div>";

  /* ---------- awareness / glitch hunt ---------- */
  var found = NP.found();
  var TOTAL = NP.TOTAL;
  function buildLore() {
    var ul = $("#lore"); ul.textContent = "";
    for (var i = 1; i <= TOTAL; i++) {
      var li = document.createElement("li"); li.className = found.length >= i ? "on" : "";
      li.textContent = found.length >= i ? t("lore" + i) : "▒▒▒▒▒▒▒▒▒▒▒▒ " + i + "/" + TOTAL;
      ul.appendChild(li);
    }
    var lv = $("#levels"); lv.textContent = "";
    for (var j = 0; j <= TOTAL; j++) { var s = document.createElement("span"); if (found.length >= j && j > 0) s.className = "on"; lv.appendChild(s); }
  }
  function renderAwareness() {
    var n = found.length;
    NP.renderAw();
    $("#foundN").textContent = n;
    $("#lvlName").textContent = t("lvl" + n);
    $$(".spot").forEach(function (b) { b.classList.toggle("found", found.indexOf(b.getAttribute("data-spot")) !== -1); });
    $$("#levels span").forEach(function (s, i) { s.className = (i > 0 && i <= n) ? "on" : ""; });
    $$("#lore li").forEach(function (li, i) { li.className = i < n ? "on" : ""; if (i < n) li.textContent = t("lore" + (i + 1)); });
  }
  $$(".spot").forEach(function (b) {
    b.addEventListener("click", function (e) {
      var id = b.getAttribute("data-spot");
      if (found.indexOf(id) !== -1) return;
      found.push(id); NP.setFound(found);
      var r = b.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2);
      renderAwareness();
      toast(found.length === TOTAL ? t("game.done") : t("lore" + found.length));
      if (NP.cards) NP.cards.onEvent("glitch");
    });
  });
  $("#resetBtn").addEventListener("click", function () { found.length = 0; NP.setFound(found); renderAwareness(); });

  /* ---------- boot ---------- */
  (function boot() {
    var el = $("#boot"), pre = $("#bootText");
    if (reduce || sessionStorage.getItem("npcme_boot")) { el.classList.add("hide"); return; }
    var lines = ["> loading script...", "> NPC_CHILD.exe", "> loop detected", "> anomaly in sector 0", "> wake up."];
    var i = 0, done = false;
    function end() { if (done) return; done = true; try { sessionStorage.setItem("npcme_boot", "1"); } catch (e) {} el.classList.add("hide"); }
    el.addEventListener("click", end);
    (function next() { if (done) return; if (i >= lines.length) { setTimeout(end, 500); return; } pre.textContent += lines[i++] + "\n"; setTimeout(next, 380); })();
  })();

  NP.onLang(function () { buildLore(); renderAwareness(); setBuy(); var g = $("#h1a"); if (g) g.setAttribute("data-t", $("[data-i18n='hero.t1']").textContent); });
  $("#heroMascot").innerHTML = window.npcmeMascot(true, "hero", true);
  /* trailer: autoplay (muted) only while visible and only if motion is allowed */
  (function () { var v = $("#trailerVid"); if (!v || NP.reduce || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { v.preload = "auto"; var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }); }, { threshold: 0.4 }).observe(v); })();
  NP.init();
})();
