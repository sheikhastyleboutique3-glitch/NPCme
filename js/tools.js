/* NPC Script Detector + Awakening PFP Maker (used on apps.html). */
(function () {
  "use strict";
  var NP = window.NPCME, C = NP.C, $ = NP.$, LS = NP.LS, t = NP.t, toast = NP.toast, download = NP.download, safeUrl = NP.safeUrl, fnv = NP.fnv;
  /* ---------- NPC script detector ---------- */
  var CLICHES = ["at the end of the day", "to be honest", "it is what it is", "just saying", "no offense", "you know", "good morning", "have a nice day", "how are you", "fine thank you", "same as always", "nothing new", "work eat sleep", "trust the plan", "everyone knows", "they say", "i heard", "thanks for your", "hope you are well", "as per my last", "circle back", "kindly", "كالعادة", "لا جديد", "نفس الشيء", "الجميع يعرف", "يقولون", "كما تعلم"];
  function scoreText(txt) {
    var low = txt.toLowerCase(), words = low.split(/[\s,.!?;:،؛؟]+/).filter(Boolean);
    var hits = 0; CLICHES.forEach(function (c) { if (low.indexOf(c) !== -1) hits++; });
    var uniq = {}; words.forEach(function (w) { uniq[w] = 1; });
    var rep = words.length >= 6 ? 1 - Object.keys(uniq).length / words.length : 0;
    var sents = txt.split(/[.!?؟\n]+/).filter(function (s) { return s.trim(); });
    var avg = sents.length ? words.length / sents.length : words.length;
    var short = avg < 5 ? 12 : 0;
    var caps = (txt.match(/[A-Z]{4,}/g) || []).length * 3;
    return Math.max(0, Math.min(100, Math.round(hits * 14 + rep * 70 + short + caps)));
  }
  var lastScore = 0;
  $("#detBtn").addEventListener("click", function () {
    var txt = $("#detIn").value.trim();
    if (!txt) { toast(t("det.empty")); return; }
    lastScore = scoreText(txt);
    $("#detOut").hidden = false; $("#detScore").textContent = lastScore;
    $("#detVerdict").textContent = t(lastScore < 25 ? "det.v0" : lastScore < 50 ? "det.v1" : lastScore < 75 ? "det.v2" : "det.v3");
    var msg = "I scored " + lastScore + "% NPC on the $NPCme script detector. Wake up.";
    $("#detShare").href = "https://x.com/intent/tweet?text=" + encodeURIComponent(msg) + "&url=" + encodeURIComponent(location.href.split("#")[0]);
  });
  $("#detDl").addEventListener("click", function () {
    var c = document.createElement("canvas"); c.width = c.height = 1080; var x = c.getContext("2d");
    x.fillStyle = "#0a0a0b"; x.fillRect(0, 0, 1080, 1080);
    var g = x.createLinearGradient(0, 0, 1080, 1080); g.addColorStop(0, "#3aa0e8"); g.addColorStop(1, lastScore > 50 ? "#777" : "#e83ad0");
    x.strokeStyle = g; x.lineWidth = 14; x.strokeRect(40, 40, 1000, 1000);
    x.fillStyle = "#fff"; x.textAlign = "center"; x.font = "bold 70px Impact, Arial Narrow, sans-serif"; x.fillText("$NPCme SCRIPT DETECTOR", 540, 190);
    x.font = "bold 360px Impact, Arial Narrow, sans-serif"; x.fillStyle = g; x.fillText(lastScore + "%", 540, 600);
    x.fillStyle = "#fff"; x.font = "bold 90px Impact, Arial Narrow, sans-serif"; x.fillText("NPC", 540, 720);
    x.fillStyle = "#8d9199"; x.font = "34px system-ui, sans-serif"; x.fillText("Find the glitches. Break the loop.", 540, 920);
    download(c, "npcme-script-score.png");
  });

  /* ---------- PFP maker ---------- */
  var pfp = $("#pfp"), pctx = pfp.getContext("2d"), pImg = null, pMode = "awake";
  function drawPfp() {
    var S = 800, R = 340;
    pctx.clearRect(0, 0, S, S);
    pctx.fillStyle = "#fff"; pctx.beginPath(); pctx.arc(S / 2, S / 2, 390, 0, Math.PI * 2); pctx.fill();
    pctx.save(); pctx.beginPath(); pctx.arc(S / 2, S / 2, R, 0, Math.PI * 2); pctx.clip();
    pctx.fillStyle = "#3aa0e8"; pctx.fillRect(0, 0, S, S);
    if (pImg) {
      var w = pImg.naturalWidth || pImg.width, h = pImg.naturalHeight || pImg.height, sc = Math.max(2 * R / w, 2 * R / h);
      pctx.drawImage(pImg, S / 2 - w * sc / 2, S / 2 - h * sc / 2, w * sc, h * sc);
    }
    pctx.restore();
    finishPfp();
  }
  function finishPfp() {
    var S = 800, R = 340;
    try {
      var d = pctx.getImageData(S / 2 - R, S / 2 - R, 2 * R, 2 * R), p = d.data;
      for (var i = 0; i < p.length; i += 4) {
        var y = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
        if (pMode === "grey") { p[i] = p[i + 1] = p[i + 2] = y * 0.9; }
        else { p[i] = Math.min(255, y + (p[i] - y) * 1.45); p[i + 1] = Math.min(255, y + (p[i + 1] - y) * 1.45); p[i + 2] = Math.min(255, y + (p[i + 2] - y) * 1.45); }
      }
      pctx.putImageData(d, S / 2 - R, S / 2 - R);
    } catch (e) { /* tainted canvas: leave unfiltered */ }
    // re-trim to circle (putImageData writes the square)
    pctx.save(); pctx.globalCompositeOperation = "destination-in"; pctx.beginPath(); pctx.arc(S / 2, S / 2, 390, 0, Math.PI * 2); pctx.fill(); pctx.restore();
    // ring text
    pctx.save(); pctx.translate(S / 2, S / 2); pctx.fillStyle = "#111"; pctx.font = "bold 44px Impact, Arial Narrow, sans-serif"; pctx.textAlign = "center"; pctx.textBaseline = "middle";
    var txt = "I SUPPORT THE CURRENT COIN · ", full = txt + txt, step = (Math.PI * 2) / full.length * 1.0;
    for (var k = 0; k < full.length; k++) { pctx.save(); pctx.rotate(-Math.PI / 2 + k * step); pctx.translate(0, -365); pctx.fillText(full[k], 0, 0); pctx.restore(); }
    pctx.restore();
  }
  function drawDefault() {
    var img = new Image();
    img.onload = function () { pImg = img; drawPfp(); };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(window.npcmeMascot(pMode === "awake", "pf", false).replace("<svg ", '<svg width="600" height="600" '));
  }
  var useDefault = true;
  function setMode(m) { pMode = m; $("#pfpGrey").classList.toggle("on", m === "grey"); $("#pfpAwake").classList.toggle("on", m === "awake"); if (useDefault) drawDefault(); else drawPfp(); }
  $("#pfpGrey").addEventListener("click", function () { setMode("grey"); });
  $("#pfpAwake").addEventListener("click", function () { setMode("awake"); });
  $("#pfpFile").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0]; if (!f || !/^image\//.test(f.type)) return;
    var url = URL.createObjectURL(f), img = new Image();
    img.onload = function () { pImg = img; useDefault = false; drawPfp(); URL.revokeObjectURL(url); };
    img.src = url;
  });
  $("#pfpDl").addEventListener("click", function () { download(pfp, "npcme-pfp.png"); });
  $("#pfpShare").addEventListener("click", function () { NP.share({ text: "My $NPCme profile picture", url: NP.abs("apps.html"), canvas: pfp, name: "npcme-pfp.png" }); });

  setMode("awake");
})();
