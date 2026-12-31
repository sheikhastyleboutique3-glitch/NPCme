/* NPCme illustrations: vector scenes for sample posts, tasks, hidden-message cases and reality topics.
   NPCME_ART(kind, seed) -> SVG string (320×200).  NPCME_ART_URL(kind, seed) -> data: URL for <img>.
   Everything is generated here (no image files, no third-party artwork). */
(function () {
  var W = 320, H = 200;
  function M(awake, uid, opts, x, y, s) { return window.npcmeMascot(awake, uid, false, opts || {}).replace("<svg ", '<svg x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" '); }
  function bg(id, a, b) { return '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient></defs><rect width="320" height="200" fill="url(#' + id + ')"/>'; }
  function grid(op) { var g = ""; for (var x = 0; x <= W; x += 20) g += "M" + x + " 0V200"; for (var y = 0; y <= H; y += 20) g += "M0 " + y + "H320"; return '<path d="' + g + '" stroke="#fff" stroke-opacity="' + (op || .04) + '"/>'; }
  function lines(x, y, w, n, gap, op) { var o = ""; for (var i = 0; i < n; i++) o += '<rect x="' + x + '" y="' + (y + i * gap) + '" width="' + (w * (i === n - 1 ? .6 : 1 - (i % 3) * .12)) + '" height="5" rx="2.5" fill="#fff" fill-opacity="' + (op || .22) + '"/>'; return o; }
  function txt(x, y, s, t, c, w, anchor) { return '<text x="' + x + '" y="' + y + '" font-family="Impact,Arial Narrow,Arial,sans-serif" font-size="' + s + '" fill="' + (c || "#fff") + '"' + (w ? ' font-weight="' + w + '"' : "") + (anchor ? ' text-anchor="' + anchor + '"' : "") + ">" + t + "</text>"; }
  function sticker(inner, x, y, s, rot) { return '<g transform="translate(' + x + " " + y + ") rotate(" + (rot || 0) + ')"><circle cx="0" cy="0" r="' + (s / 2 + 5) + '" fill="#fff"/>' + inner.replace('<svg x="0" y="0"', '<svg x="' + (-s / 2) + '" y="' + (-s / 2) + '"') + "</g>"; }
  function ic(name, x, y, s, col) { var r = window.NPCME_ICON_RAW(name); return '<g transform="translate(' + x + " " + y + ") scale(" + s / 24 + ')" ' + (r.fill ? 'fill="' + col + '"' : 'fill="none" stroke="' + col + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"') + ">" + r.body.replace(/currentColor/g, col) + "</g>"; }
  function badge(label, col) { return '<g><rect x="12" y="12" rx="8" width="' + (label.length * 7.2 + 22) + '" height="22" fill="#000" fill-opacity=".55" stroke="' + col + '" stroke-opacity=".7"/>' + '<text x="23" y="27.5" font-family="Arial,sans-serif" font-size="11" font-weight="700" letter-spacing="1.2" fill="' + col + '">' + label + "</text></g>"; }
  function wave(x, y, w, h, col, n, seed) { var o = "", st = w / n; for (var i = 0; i < n; i++) { var v = Math.abs(Math.sin((i + 1) * 1.7 + seed) * Math.cos(i * .37 + seed)) * h + 3; o += '<rect x="' + (x + i * st) + '" y="' + (y - v / 2) + '" width="' + Math.max(1.5, st - 2) + '" height="' + v + '" rx="1" fill="' + col + '"/>'; } return o; }

  var A = {
    /* ---------- Support Wall samples ---------- */
    stickers: function () {
      var s = bg("g1", "#3a1b3a", "#0d0e12") + grid();
      s += sticker(M(false, "st1", { father: true }, 0, 0, 70), 62, 64, 70, -8);
      s += sticker(M(false, "st2", {}, 0, 0, 70), 160, 58, 70, 5);
      s += sticker(M(true, "st3", {}, 0, 0, 70), 258, 66, 70, -4);
      s += sticker(M(true, "st4", {}, 0, 0, 62), 96, 150, 62, 10);
      s += sticker(M(false, "st5", {}, 0, 0, 62), 214, 150, 62, -12);
      s += ic("pen", 146, 136, 28, "#ff9bec");
      return s;
    },
    dashboard: function () {
      var s = bg("g2", "#0f2433", "#08090b");
      s += '<rect x="0" y="0" width="320" height="30" fill="#000" fill-opacity=".45"/>' + M(true, "db1", {}, 290, 4, 22) + txt(304, 21, 13, "HOLDER DASHBOARD", "#cfe8ff", 0, "end").replace("x=\"304\"", "x=\"284\"");
      [["HOLDERS", "#7df9ff"], ["CARDS", "#b66dff"], ["GLITCHES", "#ffd24a"]].forEach(function (k, i) { var x = 12 + i * 102; s += '<rect x="' + x + '" y="40" width="94" height="46" rx="10" fill="#fff" fill-opacity=".06" stroke="' + k[1] + '" stroke-opacity=".5"/>' + '<text x="' + (x + 10) + '" y="56" font-family="Arial" font-size="9" fill="#9aa3ad" letter-spacing="1">' + k[0] + "</text>" + '<rect x="' + (x + 10) + '" y="63" width="' + (40 + i * 10) + '" height="12" rx="3" fill="' + k[1] + '" fill-opacity=".85"/>'; });
      s += '<rect x="12" y="96" width="190" height="94" rx="10" fill="#fff" fill-opacity=".05"/>';
      s += '<path d="M22 176 L48 160 L74 166 L100 140 L126 146 L152 120 L178 126 L194 108" fill="none" stroke="#3aa0e8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 176 L48 160 L74 166 L100 140 L126 146 L152 120 L178 126 L194 108 L194 182 L22 182Z" fill="#3aa0e8" fill-opacity=".15"/>';
      s += '<rect x="210" y="96" width="98" height="94" rx="10" fill="#fff" fill-opacity=".05"/>';
      for (var r = 0; r < 5; r++) s += M(r % 2 === 0, "dbr" + r, {}, 218, 104 + r * 17, 13) + '<rect x="236" y="' + (108 + r * 17) + '" width="' + (60 - r * 7) + '" height="5" rx="2.5" fill="#fff" fill-opacity=".25"/>';
      return s;
    },
    quiz: function () {
      var s = bg("g3", "#1b2a3a", "#0a0a0b") + grid();
      s += '<rect x="110" y="8" width="100" height="184" rx="16" fill="#0c0d10" stroke="#3a3f48" stroke-width="2"/><rect x="146" y="14" width="28" height="5" rx="2.5" fill="#2a2d33"/>';
      s += M(true, "qz1", {}, 140, 24, 40);
      s += '<rect x="120" y="70" width="80" height="4" rx="2" fill="#2a2d33"/><rect x="120" y="70" width="44" height="4" rx="2" fill="#7df9ff"/>';
      s += lines(122, 82, 70, 2, 9, .35);
      ["#3aa0e8", "#2a2d33", "#2a2d33", "#2a2d33"].forEach(function (c, i) { s += '<rect x="120" y="' + (106 + i * 20) + '" width="80" height="15" rx="6" fill="' + c + '" fill-opacity="' + (i ? .9 : .9) + '" stroke="#3a3f48"/>' + '<rect x="127" y="' + (111 + i * 20) + '" width="' + (46 - i * 6) + '" height="5" rx="2.5" fill="#fff" fill-opacity=".5"/>'; });
      s += ic("quiz", 32, 70, 52, "#7df9ff") + ic("sparkle", 244, 56, 40, "#ffd24a") + ic("trophy", 246, 120, 40, "#ff9bec");
      return s;
    },
    raid: function () {
      var s = bg("g4", "#101418", "#07080a");
      for (var i = 0; i < 3; i++) {
        var y = 10 + i * 62, x = 20 + i * 8;
        s += '<rect x="' + x + '" y="' + y + '" width="270" height="54" rx="12" fill="#16191e" stroke="#262a31"/>';
        s += '<circle cx="' + (x + 22) + '" cy="' + (y + 22) + '" r="13" fill="#4aa3de"/>' + M(i === 2, "rd" + i, {}, x + 9, y + 9, 26);
        s += '<rect x="' + (x + 44) + '" y="' + (y + 12) + '" width="64" height="6" rx="3" fill="#fff" fill-opacity=".75"/><rect x="' + (x + 112) + '" y="' + (y + 12) + '" width="40" height="6" rx="3" fill="#fff" fill-opacity=".25"/>';
        s += lines(x + 44, y + 24, 200, 2, 9, .22);
        s += ic("heart", x + 200, y + 38, 12, "#ff6b8b") + '<rect x="' + (x + 216) + '" y="' + (y + 42) + '" width="' + (18 + i * 8) + '" height="5" rx="2.5" fill="#ff6b8b" fill-opacity=".7"/>';
        s += ic("loop", x + 150, y + 38, 12, "#7ff0ac");
      }
      s += ic("x", 290, 8, 22, "#fff");
      return s;
    },
    prints: function () {
      var s = '<defs><linearGradient id="g5" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2420"/><stop offset="1" stop-color="#15120f"/></linearGradient></defs><rect width="320" height="200" fill="url(#g5)"/><rect y="160" width="320" height="40" fill="#0d0b09"/>';
      [[30, 40, 80, false, { father: true }], [120, 26, 86, true, {}], [216, 44, 76, false, {}]].forEach(function (f, i) {
        s += '<rect x="' + (f[0] - 8) + '" y="' + (f[1] - 8) + '" width="' + (f[2] + 16) + '" height="' + (f[2] + 30) + '" fill="#c9a66b"/><rect x="' + (f[0] - 3) + '" y="' + (f[1] - 3) + '" width="' + (f[2] + 6) + '" height="' + (f[2] + 20) + '" fill="#f4efe6"/>';
        s += M(f[3], "pr" + i, f[4], f[0], f[1], f[2]);
        s += '<rect x="' + f[0] + '" y="' + (f[1] + f[2] + 5) + '" width="' + (f[2] * .6) + '" height="4" rx="2" fill="#8a7d6a"/>';
      });
      s += ic("heart", 286, 166, 22, "#ff6b8b");
      return s;
    },

    /* ---------- Open tasks ---------- */
    t_translate: function () { var s = bg("t1", "#1d2b1f", "#0a0b0a") + grid(); s += '<rect x="40" y="30" width="110" height="140" rx="10" fill="#f4f4f4"/><rect x="170" y="30" width="110" height="140" rx="10" fill="#f4f4f4"/>' + lines(54, 50, 82, 8, 13, 1).replace(/fill="#fff"/g, 'fill="#b9c0c8"') + lines(184, 50, 82, 8, 13, 1).replace(/fill="#fff"/g, 'fill="#b9c0c8"'); s += '<circle cx="160" cy="100" r="22" fill="#3aa0e8"/>' + ic("translate", 148, 88, 24, "#fff") + txt(95, 26, 14, "EN", "#7ff0ac", 0, "middle") + txt(225, 26, 14, "FR · ES · TR", "#7ff0ac", 0, "middle"); return s; },
    t_poses: function () { return A.stickers(); },
    t_glitches: function () { var s = bg("t3", "#0f2433", "#07080a"); for (var y = 0; y < 5; y++) for (var x = 0; x < 9; x++) { var odd = (x === 6 && y === 1) || (x === 2 && y === 3) || (x === 8 && y === 4); s += '<rect x="' + (22 + x * 32) + '" y="' + (22 + y * 32) + '" width="26" height="26" rx="5" fill="' + (odd ? "#7df9ff" : "#3aa0e8") + '" fill-opacity="' + (odd ? .95 : .25) + '"/>'; } s += ic("glitch", 230, 54, 30, "#ffd24a") + ic("glitch", 86, 118, 30, "#ffd24a"); return s; },
    t_bot: function () { var s = bg("t4", "#17212b", "#0b0f14"); s += '<rect x="60" y="14" width="200" height="172" rx="16" fill="#0e1621"/>'; s += M(true, "bt1", {}, 72, 26, 30) + '<rect x="108" y="30" width="124" height="34" rx="12" fill="#2b5278"/>' + lines(118, 38, 100, 2, 10, .55); s += '<rect x="112" y="76" width="132" height="34" rx="12" fill="#182533"/>' + lines(122, 84, 106, 2, 10, .35); s += M(true, "bt2", {}, 72, 122, 30) + '<rect x="108" y="124" width="124" height="44" rx="12" fill="#2b5278"/>' + ic("flame", 118, 132, 18, "#ffb938") + '<rect x="142" y="138" width="70" height="7" rx="3.5" fill="#fff" fill-opacity=".6"/>'; s += ic("telegram", 276, 14, 28, "#2aabee"); return s; },
    t_challenges: function () { var s = bg("t5", "#2b1d10", "#0b0a09") + grid(); for (var i = 0; i < 5; i++) { s += '<rect x="60" y="' + (22 + i * 32) + '" width="200" height="24" rx="8" fill="#fff" fill-opacity=".06" stroke="#ffb938" stroke-opacity=".35"/>'; s += (i < 3 ? ic("check", 68, 26 + i * 32, 16, "#7ff0ac") : '<rect x="70" y="' + (28 + i * 32) + '" width="12" height="12" rx="3" fill="none" stroke="#9aa3ad"/>') + '<rect x="94" y="' + (32 + i * 32) + '" width="' + (140 - i * 14) + '" height="5" rx="2.5" fill="#fff" fill-opacity=".4"/>'; } s += ic("loop", 270, 80, 36, "#ffb938"); return s; },
    t_backend: function () { var s = bg("t6", "#1a1630", "#09080f") + grid(); s += '<rect x="22" y="70" width="70" height="60" rx="10" fill="#16191e" stroke="#3aa0e8"/>' + ic("user", 45, 82, 24, "#7df9ff") + txt(57, 122, 11, "SITE", "#9aa3ad", 0, "middle"); s += '<rect x="126" y="56" width="70" height="88" rx="10" fill="#16191e" stroke="#b66dff"/>' + ic("shield", 149, 68, 24, "#b66dff") + txt(161, 108, 11, "MODERATION", "#9aa3ad", 0, "middle") + txt(161, 124, 11, "QUEUE", "#9aa3ad", 0, "middle"); s += '<ellipse cx="262" cy="74" rx="34" ry="10" fill="#16191e" stroke="#7ff0ac"/><path d="M228 74v52c0 5.5 15 10 34 10s34-4.5 34-10V74" fill="#16191e" stroke="#7ff0ac"/><path d="M228 100c0 5.5 15 10 34 10s34-4.5 34-10" fill="none" stroke="#7ff0ac" stroke-opacity=".6"/>'; s += '<path d="M92 100h30M196 100h28" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-dasharray="4 4"/>' + ic("arrow", 104, 92, 16, "#fff") + ic("arrow", 202, 92, 16, "#fff"); return s; },
    t_card: function () { var s = bg("t7", "#2a1636", "#0b090f"); var c = window.NPCME_CARDS && window.NPCME_CARDS.cards[1]; [0, 1, 2, 3].forEach(function (t) { var x = 14 + t * 68; s += '<g transform="translate(' + x + ' 32) scale(.3)">' + (window.npcmeCardSVG ? window.npcmeCardSVG(c, t + 1, { static: true, uid: "il" + t }).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "") : "") + "</g>"; }); s += ic("pen", 280, 160, 26, "#ff9bec"); return s; },
    t_research: function () { var s = bg("t8", "#13202a", "#07090b") + wave(20, 100, 280, 70, "#3aa0e8", 46, 2.2); s += '<circle cx="196" cy="92" r="40" fill="#0a0a0b" fill-opacity=".55" stroke="#ffd24a" stroke-width="5"/><path d="M224 120l30 30" stroke="#ffd24a" stroke-width="9" stroke-linecap="round"/>' + wave(166, 92, 60, 40, "#ffd24a", 10, 4.1); s += ic("doc", 30, 20, 32, "#9aa3ad"); return s; },
    t_secrets: function () { var s = A.t_translate(); return s.replace(">FR · ES · TR<", ">+ 1 LANGUAGE<"); },

    /* ---------- Hidden-message cases ---------- */
    vinyl: function (seed) {
      var hue = [210, 30, 340, 280, 120, 50][seed % 6], s = bg("cv" + seed, "hsl(" + hue + " 50% 16%)", "#08090b");
      s += '<circle cx="108" cy="100" r="82" fill="#0b0b0c"/>';
      for (var r = 30; r < 80; r += 5) s += '<circle cx="108" cy="100" r="' + r + '" fill="none" stroke="#fff" stroke-opacity=".05"/>';
      s += '<circle cx="108" cy="100" r="26" fill="hsl(' + hue + ' 80% 55%)"/><circle cx="108" cy="100" r="3.5" fill="#0b0b0c"/>';
      s += '<path d="M108 18 a82 82 0 0 1 58 24" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="3"/>';
      s += '<g transform="translate(108 100)"><path d="M-12 -6 L-20 0 L-12 6 M-2 -6 L-10 0 L-2 6" fill="none" stroke="#0b0b0c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>';
      s += wave(206, 100, 100, 70, "hsl(" + hue + " 90% 65%)", 18, seed) + txt(256, 178, 12, "REVERSED", "hsl(" + hue + " 90% 72%)", 0, "middle");
      return s;
    },
    tv: function (seed) {
      var s = bg("tv" + seed, "#2a0f12", "#08090b");
      s += '<rect x="56" y="26" width="208" height="140" rx="22" fill="#1c1c1f" stroke="#3a3a40" stroke-width="3"/><rect x="72" y="40" width="150" height="112" rx="14" fill="#5a1015"/>';
      s += '<g opacity=".9"><path d="M72 40h150v112H72z" fill="none"/>' + (function () { var o = ""; for (var i = 0; i < 8; i++) o += '<path d="M' + (72 + i * 19) + " 40 l-10 112" + '" stroke="#ff6b6b" stroke-opacity=".25" stroke-width="7"/>'; return o; })() + "</g>";
      s += M(true, "tvm" + seed, {}, 112, 58, 72);
      s += '<path d="M86 180l20-14M234 180l-20-14" stroke="#3a3a40" stroke-width="5" stroke-linecap="round"/><circle cx="242" cy="66" r="8" fill="#3a3a40"/><circle cx="242" cy="94" r="8" fill="#3a3a40"/>';
      return s;
    },
    court: function () {
      var s = bg("ct", "#2a1530", "#09080b") + grid();
      s += ic("scale", 40, 30, 120, "#e7a6ff");
      s += '<rect x="186" y="36" width="104" height="132" rx="8" fill="#f2f2f2"/>' + lines(198, 52, 80, 7, 13, 1).replace(/fill="#fff"/g, 'fill="#c3c3c8"');
      s += '<g transform="rotate(-14 238 140)"><rect x="200" y="124" width="76" height="30" rx="4" fill="none" stroke="#c0392b" stroke-width="3"/>' + txt(238, 145, 15, "DISMISSED", "#c0392b", 0, "middle") + "</g>";
      return s;
    },
    science: function () {
      var s = bg("sc", "#0f2433", "#07080a") + grid(.05);
      s += ic("brain", 28, 40, 110, "#8fd6ff");
      s += '<rect x="172" y="30" width="128" height="140" rx="12" fill="#fff" fill-opacity=".05" stroke="#8fd6ff" stroke-opacity=".4"/>';
      [62, 28, 18, 12].forEach(function (h, i) { s += '<rect x="' + (186 + i * 28) + '" y="' + (150 - h * 1.6) + '" width="18" height="' + h * 1.6 + '" rx="4" fill="#3aa0e8" fill-opacity="' + (1 - i * .2) + '"/>'; });
      s += '<path d="M180 150h112" stroke="#fff" stroke-opacity=".4"/>' + txt(236, 48, 11, "DETECTED IN TESTS", "#9aa3ad", 0, "middle");
      return s;
    },
    law: function () { var s = A.court(); return s.replace(">DISMISSED<", ">VETOED<"); },

    /* ---------- Exploring reality ---------- */
    cave: function () {
      var s = '<defs><radialGradient id="fire" cx="72%" cy="80%" r="60%"><stop offset="0" stop-color="#ffb938" stop-opacity=".7"/><stop offset="1" stop-color="#1a120a" stop-opacity="0"/></radialGradient></defs><rect width="320" height="200" fill="#120d09"/><rect width="320" height="200" fill="url(#fire)"/>';
      s += '<path d="M0 0h320v40c-40 10-60-10-100 4S140 30 100 46 30 30 0 44z" fill="#070504"/><path d="M0 200V160c40-8 80 6 120-2s100 10 200-6v48z" fill="#070504"/>';
      s += '<rect x="18" y="50" width="150" height="104" fill="#2a1d12" opacity=".85"/>';
      s += '<g fill="#000" opacity=".75"><ellipse cx="60" cy="96" rx="18" ry="22"/><ellipse cx="114" cy="92" rx="16" ry="24"/><path d="M40 150c4-24 36-24 40 0zM96 150c4-26 34-26 38 0z"/></g>';
      s += '<path d="M236 168c-10-18 8-30 4-48 14 10 22 22 18 36 6-6 6-14 4-20 12 12 10 28-2 34z" fill="#ffb938"/><path d="M244 170c-4-10 4-16 2-26 8 6 10 14 8 20z" fill="#fff3b0"/>';
      for (var i = 0; i < 3; i++) s += M(false, "cv" + i, { father: true }, 186 + i * 22, 132, 30);
      return s;
    },
    sim: function () {
      var s = bg("sm", "#081b14", "#050807");
      s += '<g fill="none" stroke="#7ff0ac" stroke-opacity=".55"><circle cx="160" cy="100" r="74"/><ellipse cx="160" cy="100" rx="74" ry="26"/><ellipse cx="160" cy="100" rx="74" ry="56"/><ellipse cx="160" cy="100" rx="26" ry="74"/><ellipse cx="160" cy="100" rx="54" ry="74"/><path d="M86 100h148M160 26v148"/></g>';
      s += M(false, "smm", {}, 136, 76, 48);
      for (var i = 0; i < 18; i++) s += '<rect x="' + (14 + (i * 53) % 290) + '" y="' + (12 + (i * 37) % 170) + '" width="6" height="6" fill="#7ff0ac" fill-opacity="' + (.2 + (i % 4) * .15) + '"/>';
      return s;
    },
    matrix: function () {
      var s = '<rect width="320" height="200" fill="#030806"/>';
      var ch = "NPC01アイウ$#";
      for (var c = 0; c < 22; c++) for (var r = 0; r < 12; r++) { var op = Math.max(0, 1 - ((r + c * 3) % 12) / 9); if (op <= .05) continue; s += '<text x="' + (8 + c * 14.4) + '" y="' + (16 + r * 16) + '" font-family="monospace" font-size="13" fill="#39ff88" fill-opacity="' + op.toFixed(2) + '">' + ch.charAt((c * 7 + r * 3) % ch.length) + "</text>"; }
      s += '<circle cx="160" cy="100" r="46" fill="#030806" fill-opacity=".7"/>' + M(true, "mxm", {}, 120, 60, 80);
      return s;
    },
    butterfly: function () {
      var s = bg("bf", "#1b1636", "#08080f");
      for (var i = 0; i < 30; i++) s += '<circle cx="' + ((i * 71) % 320) + '" cy="' + ((i * 43) % 200) + '" r="' + (i % 3 ? 1 : 1.6) + '" fill="#fff" fill-opacity=".6"/>';
      s += '<g transform="translate(160 96)"><path d="M0 0C-30-60-90-50-80-10-74 14-30 18 0 0z" fill="#b66dff" fill-opacity=".85"/><path d="M0 0C30-60 90-50 80-10 74 14 30 18 0 0z" fill="#3aa0e8" fill-opacity=".85"/><path d="M0 0C-24 18-60 40-46 60-34 74-10 40 0 0z" fill="#ff4fd8" fill-opacity=".8"/><path d="M0 0C24 18 60 40 46 60 34 74 10 40 0 0z" fill="#7df9ff" fill-opacity=".8"/><rect x="-3" y="-30" width="6" height="70" rx="3" fill="#111"/></g>';
      s += M(false, "bfm", {}, 136, 36, 48);
      return s;
    },
    pareidolia: function () {
      var s = bg("pd", "#3a6ea5", "#9cc3e6");
      s += '<g fill="#fff" fill-opacity=".92"><ellipse cx="160" cy="100" rx="110" ry="58"/><ellipse cx="80" cy="84" rx="50" ry="36"/><ellipse cx="236" cy="86" rx="54" ry="38"/><ellipse cx="150" cy="58" rx="60" ry="34"/></g>';
      s += '<g fill="#7a8aa0" fill-opacity=".8"><ellipse cx="128" cy="92" rx="10" ry="8"/><ellipse cx="192" cy="92" rx="10" ry="8"/><path d="M144 126 Q160 136 176 126" stroke="#7a8aa0" stroke-width="6" fill="none" stroke-linecap="round"/></g>';
      return s;
    }
  };
  function wrap(inner) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="640" height="400">' + inner + "</svg>"; }
  window.NPCME_ART = function (kind, seed, label, col) {
    var f = A[kind]; if (!f) return "";
    var inner = f(seed || 0);
    if (label) inner += badge(label, col || "#7df9ff");
    return wrap(inner);
  };
  window.NPCME_ART_URL = function (kind, seed, label, col) { return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(window.NPCME_ART(kind, seed, label, col)); };
})();
