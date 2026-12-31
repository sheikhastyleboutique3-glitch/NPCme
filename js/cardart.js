/* NPCme trading-card renderer (630×880, standard 2.5:3.5 card ratio). Pure SVG, generated per card + tier.
   npcmeCardSVG(card, tier, opts)  opts: { static, uid, stats (override), agent }
   npcmeCardBack(uid)              NPCME_CARD_STATS(id, tier) -> { hp, moves, type, ... } scaled by tier
   Original design; not affiliated with any trading-card brand. */
(function () {
  var FONT = "Space Grotesk, Segoe UI, Arial, sans-serif";
  var FRAMES = {
    common: ["#f1f3f6", "#9aa1ab", "#5d636c"], rare: ["#bfe6ff", "#3a8fd8", "#173f73"], epic: ["#efd9ff", "#9256e0", "#3b1675"],
    legendary: ["#fff6c4", "#e0a723", "#7a4b00"], mythic: null, agent: ["#ffb3b3", "#c0202e", "#4a0610"]
  };
  var RSYM = { common: "circle", rare: "diamond", epic: "diamond2", legendary: "star", mythic: "star2", agent: "x" };

  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function wrap(t, n) { var w = String(t).split(/\s+/), out = [], l = ""; w.forEach(function (x) { if ((l + " " + x).trim().length > n) { if (l) out.push(l); l = x; } else l = (l + " " + x).trim(); }); if (l) out.push(l); return out; }
  function T() { return window.NPCME_BATTLE || { types: {}, stats: {} }; }

  window.NPCME_CARD_STATS = function (id, tier, base) {
    var b = base || T().stats[id]; if (!b) return null; var t = Math.max(1, tier || 1);
    return { no: b.no, type: b.type, retreat: b.retreat, flavor: b.flavor, hp: b.hp + (t - 1) * 20,
      moves: b.moves.map(function (m) { return { cost: m.cost, dmg: m.dmg ? m.dmg + (t - 1) * 10 : 0, fx: m.fx, en: m.en, ar: m.ar, t: m.t }; }) };
  };

  function energy(type, cx, cy, r) {
    var ty = T().types[type] || { c: "#999", icon: "star" }, ic = window.NPCME_ICON_RAW ? window.NPCME_ICON_RAW(ty.icon) : { body: "", fill: false };
    var sc = (r * 1.25) / 24, ink = "#101114";
    return '<g><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + ty.c + '" stroke="#0b0b0d" stroke-opacity=".55" stroke-width="2"/>' +
      '<circle cx="' + (cx - r * .3) + '" cy="' + (cy - r * .35) + '" r="' + r * .35 + '" fill="#fff" fill-opacity=".35"/>' +
      '<g transform="translate(' + (cx - 12 * sc) + " " + (cy - 12 * sc) + ") scale(" + sc + ')" ' + (ic.fill ? 'fill="' + ink + '"' : 'fill="none" stroke="' + ink + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"') + ">" + ic.body.replace(/currentColor/g, ink) + "</g></g>";
  }
  function rsym(kind, x, y, col) {
    switch (kind) {
      case "circle": return '<circle cx="' + x + '" cy="' + y + '" r="7" fill="' + col + '"/>';
      case "diamond": return '<path d="M' + x + " " + (y - 9) + "l8 9-8 9-8-9z" + '" fill="' + col + '"/>';
      case "diamond2": return '<path d="M' + (x - 8) + " " + (y - 9) + "l8 9-8 9-8-9zM" + (x + 8) + " " + (y - 9) + "l8 9-8 9-8-9z" + '" fill="' + col + '"/>';
      case "star": return '<path d="M' + x + " " + (y - 10) + "l3 6.5 7 .8-5.2 4.8 1.4 7L" + x + " " + (y + 5.6) + "l-6.2 3.5 1.4-7-5.2-4.8 7-.8z" + '" fill="' + col + '"/>';
      case "star2": return rsym("star", x - 11, y, col) + rsym("star", x + 11, y, col);
      default: return '<path d="M' + (x - 7) + " " + (y - 7) + "l14 14M" + (x + 7) + " " + (y - 7) + 'l-14 14" stroke="' + col + '" stroke-width="4" stroke-linecap="round"/>';
    }
  }

  function scene(card, tier, h, id, anim, agent) {
    var o = [], cx = 315, cy = 300, ty = T().types[(card.stats || {}).type] || {};
    o.push('<rect x="46" y="114" width="538" height="360" fill="url(#' + id + 'sky)"/>');
    // perspective floor grid
    var g = ""; for (var i = -8; i <= 8; i++) g += "M" + (cx + i * 18) + " 380L" + (cx + i * 90) + " 480";
    for (var j = 0; j < 5; j++) { var y = 384 + j * j * 5 + j * 8; g += "M46 " + y + "H584"; }
    o.push('<path d="' + g + '" stroke="' + (ty.c || "#fff") + '" stroke-opacity=".22" stroke-width="1.5" fill="none"/>');
    o.push('<circle cx="' + cx + '" cy="' + (cy - 10) + '" r="' + (120 + tier * 16) + '" fill="url(#' + id + 'gl)"/>');
    if (tier >= 1) o.push('<circle cx="' + cx + '" cy="' + (cy - 10) + '" r="150" fill="none" stroke="' + (ty.c || "#fff") + '" stroke-opacity=".35" stroke-width="2" stroke-dasharray="6 12">' + (anim ? '<animateTransform attributeName="transform" type="rotate" from="0 315 290" to="360 315 290" dur="40s" repeatCount="indefinite"/>' : "") + "</circle>");
    if (tier >= 2) { var r = ""; for (var k = 0; k < 16; k++) { var a = k * 22.5 * Math.PI / 180; r += "M" + (cx + Math.cos(a) * 168).toFixed(1) + " " + (cy - 10 + Math.sin(a) * 168).toFixed(1) + "L" + (cx + Math.cos(a) * 240).toFixed(1) + " " + (cy - 10 + Math.sin(a) * 240).toFixed(1); } o.push('<path d="' + r + '" stroke="' + (ty.c || "#fff") + '" stroke-opacity=".45" stroke-width="3" stroke-linecap="round">' + (anim ? '<animate attributeName="stroke-opacity" values=".2;.65;.2" dur="3s" repeatCount="indefinite"/>' : "") + "</path>"); }
    if (tier >= 3) { var orb = ""; for (var q = 0; q < 8; q++) { var b = q * 45 * Math.PI / 180; orb += '<circle cx="' + (cx + Math.cos(b) * 182).toFixed(1) + '" cy="' + (cy - 10 + Math.sin(b) * 120).toFixed(1) + '" r="6" fill="hsl(' + ((h + q * 40) % 360) + ',95%,72%)"/>'; } o.push("<g>" + orb + (anim ? '<animateTransform attributeName="transform" type="rotate" from="0 315 290" to="-360 315 290" dur="16s" repeatCount="indefinite"/>' : "") + "</g>"); }
    if (tier >= 4) o.push('<circle cx="' + cx + '" cy="' + (cy - 10) + '" r="200" fill="none" stroke="#ffd24a" stroke-width="4" stroke-opacity=".9">' + (anim ? '<animate attributeName="r" values="194;206;194" dur="2.4s" repeatCount="indefinite"/>' : "") + "</circle>");
    o.push('<g transform="translate(155 52) scale(1.0)">' + (window.npcmeCardAccessory ? window.npcmeCardAccessory(card, tier, h, anim) : "") + "</g>");
    // character
    var awake = card.id === "child" || tier >= 2, father = card.id === "echo";
    var head = window.npcmeHead ? window.npcmeHead(agent ? { y: 0, s: 1, wide: 1.1, agent: true } : { y: 0, s: 1, wide: 1.1, awake: father ? false : awake, child: !father }) : "";
    if (card.id === "child" && window.npcmeHead) head = '<path d="M64 34l12-24 18 18 16-26 16 26 18-18 12 24z" fill="#ffd24a" stroke="#141414" stroke-width="3" stroke-linejoin="round"/>' + head;
    o.push('<g transform="translate(165 140) scale(1.5)">' + head + "</g>");
    return o.join("");
  }

  window.npcmeCardSVG = function (card, tier, opts) {
    opts = opts || {};
    var anim = !opts.static, t = Math.max(1, tier || 1), id = "cd" + card.id + t + (opts.uid || "");
    var st = opts.stats ? window.NPCME_CARD_STATS(null, t, opts.stats) : window.NPCME_CARD_STATS(card.id, t);
    st = st || { type: "origin", hp: 50, moves: [], retreat: 1, no: 0, flavor: { en: "" } };
    card = Object.assign({}, card, { stats: st });
    var types = T().types, ty = types[st.type] || { c: "#aaa", c2: "#333", en: "?" };
    var rar = opts.agent ? "agent" : card.rarity, R = (window.NPCME_CARDS && window.NPCME_CARDS.rarity[rar]) || { c: "#ff6b6b", en: "Agent" };
    var fr = FRAMES[rar], h = card.hue || 210;
    var s = [];
    s.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 630 880" font-family="' + FONT + '" role="img" aria-label="' + esc(card.name.en) + '">');
    s.push("<defs>" +
      '<linearGradient id="' + id + 'fr" x1="0" y1="0" x2="1" y2="1">' + (fr ? '<stop offset="0" stop-color="' + fr[0] + '"/><stop offset=".45" stop-color="' + fr[1] + '"/><stop offset=".55" stop-color="' + fr[0] + '"/><stop offset="1" stop-color="' + fr[2] + '"/>' : '<stop offset="0" stop-color="#ff7ae0"/><stop offset=".25" stop-color="#ffe37a"/><stop offset=".5" stop-color="#7affd9"/><stop offset=".75" stop-color="#7aa8ff"/><stop offset="1" stop-color="#d27aff"/>') + "</linearGradient>" +
      '<linearGradient id="' + id + 'face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + ty.c + '" stop-opacity=".95"/><stop offset=".55" stop-color="' + ty.c2 + '"/><stop offset="1" stop-color="#0c0d10"/></linearGradient>' +
      '<radialGradient id="' + id + 'sky" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="' + ty.c + '" stop-opacity=".55"/><stop offset=".7" stop-color="' + ty.c2 + '"/><stop offset="1" stop-color="#07080a"/></radialGradient>' +
      '<radialGradient id="' + id + 'gl"><stop offset="0" stop-color="' + ty.c + '" stop-opacity="' + (0.3 + t * 0.12) + '"/><stop offset="1" stop-color="' + ty.c + '" stop-opacity="0"/></radialGradient>' +
      '<pattern id="' + id + 'pt" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V14" stroke="#fff" stroke-opacity=".06" stroke-width="6"/></pattern>' +
      '<clipPath id="' + id + 'art"><rect x="46" y="114" width="538" height="360" rx="8"/></clipPath>' +
      "</defs>");
    // frame + face
    s.push('<rect x="0" y="0" width="630" height="880" rx="34" fill="url(#' + id + 'fr)"/>');
    s.push('<rect x="20" y="20" width="590" height="840" rx="20" fill="url(#' + id + 'face)"/><rect x="20" y="20" width="590" height="840" rx="20" fill="url(#' + id + 'pt)"/>');
    // header
    var tn = (window.NPCME_CARDS ? window.NPCME_CARDS.tierNames.en[t - 1] : "Tier " + t).toUpperCase();
    s.push('<rect x="40" y="34" width="' + (opts.agent ? 118 : 30 + tn.length * 11) + '" height="26" rx="13" fill="#0b0b0d" fill-opacity=".55"/><text x="54" y="52" font-size="15" font-weight="700" letter-spacing="2" fill="#fff">' + (opts.agent ? "AGENT" : "T" + t + " · " + esc(tn)) + "</text>");
    var nm = esc(card.name.en), nfs = nm.length > 16 ? 34 : 42;
    s.push('<text x="44" y="100" font-size="' + nfs + '" font-weight="700" fill="#fff" stroke="#000" stroke-opacity=".35" stroke-width="1.5" paint-order="stroke">' + nm + "</text>");
    s.push('<text x="' + (540 - String(st.hp).length * 27 - 8) + '" y="98" font-size="17" font-weight="700" fill="#fff" fill-opacity=".85" text-anchor="end">AWR</text><text x="540" y="100" font-size="44" font-weight="700" fill="#fff" text-anchor="end" stroke="#000" stroke-opacity=".35" stroke-width="1.5" paint-order="stroke">' + st.hp + "</text>");
    s.push(energy(st.type, 572, 84, 22));
    // art window
    s.push('<rect x="40" y="108" width="550" height="372" rx="12" fill="' + (fr ? fr[1] : "#ffe37a") + '"/><rect x="43" y="111" width="544" height="366" rx="10" fill="#0b0b0d"/>');
    s.push('<g clip-path="url(#' + id + 'art)">' + scene(card, t, h, id, anim, opts.agent) + "</g>");
    s.push('<rect x="46" y="114" width="538" height="360" rx="8" fill="none" stroke="#fff" stroke-opacity=".25"/>');
    // info banner
    s.push('<path d="M80 488H550L536 516H94Z" fill="#0b0b0d" fill-opacity=".6"/><text x="315" y="508" font-size="15" font-style="italic" fill="#e9ecf1" text-anchor="middle" letter-spacing="1">' + (opts.agent ? "Agent of the Script · " : "NPC No. " + ("00" + st.no).slice(-3) + " · ") + esc(ty.en) + " type · " + esc(R.en) + "</text>");
    // moves
    var y = 560;
    st.moves.forEach(function (m) {
      var cx = 64;
      for (var c = 0; c < m.cost; c++) { s.push(energy(st.type, cx, y - 10, 15)); cx += 33; }
      if (!m.cost) { s.push('<circle cx="64" cy="' + (y - 10) + '" r="15" fill="#fff" fill-opacity=".25"/>'); cx = 97; }
      s.push('<text x="' + (cx + 6) + '" y="' + y + '" font-size="27" font-weight="700" fill="#fff">' + esc(m.en) + "</text>");
      if (m.dmg) s.push('<text x="572" y="' + (y + 2) + '" font-size="36" font-weight="700" fill="#fff" text-anchor="end">' + m.dmg + "</text>");
      y += 8;
      if (m.t) { wrap(m.t.en, 52).slice(0, 2).forEach(function (ln) { y += 22; s.push('<text x="64" y="' + y + '" font-size="17" fill="#e9ecf1" fill-opacity=".9">' + esc(ln) + "</text>"); }); }
      y += 22; s.push('<path d="M60 ' + y + 'H570" stroke="#fff" stroke-opacity=".18"/>'); y += 44;
    });
    // weakness / resistance / retreat
    var weak = null, res = null; Object.keys(types).forEach(function (k) { if (types[k].beats === st.type) weak = k; }); res = ty.beats;
    var by = 744;
    s.push('<rect x="40" y="' + (by - 28) + '" width="550" height="44" rx="10" fill="#0b0b0d" fill-opacity=".4"/>');
    s.push('<text x="58" y="' + (by - 2) + '" font-size="13" font-weight="700" letter-spacing="1.5" fill="#fff" fill-opacity=".7">WEAKNESS</text>' + (weak ? energy(weak, 160, by - 7, 12) + '<text x="178" y="' + (by - 1) + '" font-size="18" font-weight="700" fill="#fff">×' + (T().weakMult || 2) + '</text>' : '<text x="152" y="' + (by - 1) + '" font-size="18" fill="#fff">—</text>'));
    s.push('<text x="232" y="' + (by - 2) + '" font-size="13" font-weight="700" letter-spacing="1.5" fill="#fff" fill-opacity=".7">RESISTANCE</text>' + (res ? energy(res, 348, by - 7, 12) + '<text x="366" y="' + (by - 1) + '" font-size="18" font-weight="700" fill="#fff">−' + (T().resist || 20) + '</text>' : '<text x="342" y="' + (by - 1) + '" font-size="18" fill="#fff">—</text>'));
    s.push('<text x="430" y="' + (by - 2) + '" font-size="13" font-weight="700" letter-spacing="1.5" fill="#fff" fill-opacity=".7">RETREAT</text>');
    for (var rr = 0; rr < (st.retreat || 0); rr++) s.push('<circle cx="' + (522 + rr * 22) + '" cy="' + (by - 7) + '" r="9" fill="#fff" fill-opacity=".85"/>');
    // flavor
    s.push('<rect x="40" y="772" width="550" height="56" rx="10" fill="none" stroke="' + (fr ? fr[0] : "#ffe37a") + '" stroke-opacity=".55"/>');
    var fl = wrap(st.flavor && st.flavor.en || "", 66).slice(0, 2);
    fl.forEach(function (ln, i) { s.push('<text x="315" y="' + (796 + i * 21) + '" font-size="15" font-style="italic" fill="#e9ecf1" text-anchor="middle">' + esc(ln) + "</text>"); });
    // footer
    s.push('<text x="44" y="851" font-size="13" fill="#fff" fill-opacity=".7" letter-spacing="1">NPCme · Awakening Set</text>');
    s.push(rsym(RSYM[rar], 315, 846, fr ? fr[0] : "#ffe37a"));
    s.push('<text x="586" y="851" font-size="13" fill="#fff" fill-opacity=".7" text-anchor="end" letter-spacing="1">' + (opts.agent ? "AGENT" : ("00" + st.no).slice(-3) + "/009") + "</text>");
    s.push("</svg>");
    return s.join("");
  };

  window.npcmeCardBack = function (uid) {
    var id = "cb" + (uid || ""), logo = window.NPCME_LOGO ? window.NPCME_LOGO(260).replace('<svg class="logo-mark" width="260" height="260"', '<svg x="185" y="250" width="260" height="260"') : "";
    var rays = ""; for (var i = 0; i < 24; i++) { var a = i * 15 * Math.PI / 180; rays += "M315 380L" + (315 + Math.cos(a) * 520).toFixed(0) + " " + (380 + Math.sin(a) * 520).toFixed(0); }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 630 880" font-family="' + FONT + '"><defs>' +
      '<linearGradient id="' + id + 'f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#cfd6e0"/><stop offset=".5" stop-color="#6b7480"/><stop offset="1" stop-color="#2c3138"/></linearGradient>' +
      '<radialGradient id="' + id + 'b" cx="50%" cy="43%" r="70%"><stop offset="0" stop-color="#2a8fe0"/><stop offset=".55" stop-color="#16306b"/><stop offset="1" stop-color="#090a14"/></radialGradient></defs>' +
      '<rect width="630" height="880" rx="34" fill="url(#' + id + 'f)"/><rect x="20" y="20" width="590" height="840" rx="22" fill="url(#' + id + 'b)"/>' +
      '<path d="' + rays + '" stroke="#7df9ff" stroke-opacity=".08" stroke-width="18"/>' +
      '<circle cx="315" cy="380" r="190" fill="none" stroke="#7df9ff" stroke-opacity=".35" stroke-width="3" stroke-dasharray="4 14"/><circle cx="315" cy="380" r="226" fill="none" stroke="#ff4fd8" stroke-opacity=".25" stroke-width="2"/>' +
      logo + '<text x="315" y="660" font-size="64" font-weight="700" fill="#fff" text-anchor="middle" letter-spacing="4">NPCme</text>' +
      '<text x="315" y="700" font-size="18" fill="#7df9ff" text-anchor="middle" letter-spacing="8">WAKE UP · COLLECT · BATTLE</text>' +
      '<rect x="40" y="40" width="550" height="800" rx="16" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="2"/></svg>';
  };

  /* Card-specific accessory drawn behind the character (kept from v1, now on the new scene). */
  window.npcmeCardAccessory = function (card, t, h, anim) {
    var c = "hsl(" + h + ",90%,68%)", o = "";
    switch (card.id) {
      case "glitch": o = '<g fill="' + c + '" opacity=".75"><rect x="10" y="100" width="90" height="8"/><rect x="230" y="160" width="80" height="8"/><rect x="40" y="230" width="110" height="6"/>' + (anim ? '<animateTransform attributeName="transform" type="translate" values="0 0;8 0;-6 0;0 0" dur="1.6s" repeatCount="indefinite"/>' : "") + "</g>"; break;
      case "loop": o = '<g fill="none" stroke="' + c + '" stroke-width="6"><path d="M20 190a140 140 0 0 1 250-80"/><path d="M300 190a140 140 0 0 1-250 80"/>' + (anim ? '<animateTransform attributeName="transform" type="rotate" from="0 160 190" to="360 160 190" dur="12s" repeatCount="indefinite"/>' : "") + "</g>"; break;
      case "signal": o = '<g fill="none" stroke="' + c + '" stroke-width="5" stroke-linecap="round" opacity=".85"><path d="M262 110a90 90 0 0 1 0 170"/><path d="M290 84a125 125 0 0 1 0 222"/><path d="M58 110a90 90 0 0 0 0 170"/><path d="M30 84a125 125 0 0 0 0 222"/>' + (anim ? '<animate attributeName="opacity" values=".35;1;.35" dur="2s" repeatCount="indefinite"/>' : "") + "</g>"; break;
      case "backmask": var bars = ""; for (var i = 0; i < 26; i++) { var v = Math.abs(Math.sin(i * 1.3) * 60) + 8; bars += '<rect x="' + (-10 + i * 13) + '" y="' + (40 - v / 2) + '" width="7" height="' + v + '" rx="3"/>'; } o = '<g fill="' + c + '" opacity=".7">' + bars + "</g>"; break;
      case "echo": o = '<g opacity=".35" transform="translate(190 40) scale(.6)">' + (window.npcmeHead ? window.npcmeHead({ y: 0, s: 1, wide: 1.1, awake: false, child: true }) : "") + "</g>"; break;
      case "dreamer": o = '<path d="M268 30a46 46 0 1 0 30 76 38 38 0 0 1-30-76z" fill="' + c + '"/><g fill="#fff" opacity=".85"><circle cx="20" cy="60" r="3"/><circle cx="60" cy="20" r="2"/><circle cx="10" cy="150" r="2"/><circle cx="300" cy="200" r="3"/></g>'; break;
      case "architect": o = '<g stroke="' + c + '" stroke-opacity=".45" stroke-width="1.5"><path d="M-60 80h440M-60 130h440M-60 180h440M-60 230h440M0 20v300M60 20v300M120 20v300M180 20v300M240 20v300M300 20v300"/></g>'; break;
      default: o = "";
    }
    return o;
  };
})();
