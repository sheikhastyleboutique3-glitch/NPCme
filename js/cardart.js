/* Vector art for NPC cards. The same card looks different at each tier (transformation). No image files. */
window.npcmeCardSVG = function (card, tier, opts) {
  opts = opts || {};
  var anim = !opts.static;
  var R = window.NPCME_CARDS.rarity[card.rarity];
  var h = card.hue, t = Math.max(1, tier || 1), id = "ca" + card.id + t + (opts.uid || "");
  var mythic = card.rarity === "mythic";
  var frame = mythic ? "url(#" + id + "rb)" : (t === 4 ? "#ffd24a" : R.c);
  var s = [];
  s.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 440" role="img" aria-label="' + card.name.en + '">');
  s.push("<defs>" +
    '<linearGradient id="' + id + 'bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(' + h + ',60%,' + (14 + t * 4) + '%)"/><stop offset="1" stop-color="#08090b"/></linearGradient>' +
    '<linearGradient id="' + id + 'rb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff4fd8"/><stop offset=".33" stop-color="#ffd24a"/><stop offset=".66" stop-color="#4fffd8"/><stop offset="1" stop-color="#4f8bff"/></linearGradient>' +
    '<radialGradient id="' + id + 'gl"><stop offset="0" stop-color="hsl(' + h + ',90%,65%)" stop-opacity="' + (0.25 + t * 0.15) + '"/><stop offset="1" stop-color="hsl(' + h + ',90%,65%)" stop-opacity="0"/></radialGradient>' +
    "</defs>");
  s.push('<rect x="6" y="6" width="308" height="428" rx="22" fill="url(#' + id + 'bg)" stroke="' + frame + '" stroke-width="' + (t === 4 ? 6 : 4) + '"/>');
  // tier decorations (grow with tier)
  s.push('<circle cx="160" cy="190" r="' + (90 + t * 8) + '" fill="url(#' + id + 'gl)"/>');
  if (t >= 1) s.push('<circle cx="160" cy="190" r="104" fill="none" stroke="hsl(' + h + ',70%,60%)" stroke-opacity=".35" stroke-width="1.5" stroke-dasharray="4 8"' + (anim ? "" : "") + ">" + (anim ? '<animateTransform attributeName="transform" type="rotate" from="0 160 190" to="360 160 190" dur="40s" repeatCount="indefinite"/>' : "") + "</circle>");
  if (t >= 2) {
    var rays = "";
    for (var i = 0; i < 12; i++) { var a = i * 30 * Math.PI / 180; rays += '<line x1="' + (160 + Math.cos(a) * 112).toFixed(1) + '" y1="' + (190 + Math.sin(a) * 112).toFixed(1) + '" x2="' + (160 + Math.cos(a) * 134).toFixed(1) + '" y2="' + (190 + Math.sin(a) * 134).toFixed(1) + '"/>'; }
    s.push('<g stroke="hsl(' + h + ',90%,70%)" stroke-opacity=".6" stroke-width="2" stroke-linecap="round">' + rays + (anim ? '<animate attributeName="stroke-opacity" values=".25;.8;.25" dur="3s" repeatCount="indefinite"/>' : "") + "</g>");
  }
  if (t >= 3) {
    var orb = "";
    for (var k = 0; k < 6; k++) { var b = k * 60 * Math.PI / 180; orb += '<circle cx="' + (160 + Math.cos(b) * 122).toFixed(1) + '" cy="' + (190 + Math.sin(b) * 122).toFixed(1) + '" r="4" fill="hsl(' + ((h + k * 40) % 360) + ',95%,70%)"/>'; }
    s.push("<g>" + orb + (anim ? '<animateTransform attributeName="transform" type="rotate" from="0 160 190" to="-360 160 190" dur="14s" repeatCount="indefinite"/>' : "") + "</g>");
  }
  if (t >= 4) {
    s.push('<circle cx="160" cy="190" r="140" fill="none" stroke="#ffd24a" stroke-width="3" stroke-opacity=".9">' + (anim ? '<animate attributeName="r" values="136;144;136" dur="2.4s" repeatCount="indefinite"/>' : "") + "</circle>");
    s.push('<path d="M160 36 L166 52 L184 54 L170 65 L175 82 L160 72 L145 82 L150 65 L136 54 L154 52Z" fill="#ffd24a">' + (anim ? '<animateTransform attributeName="transform" type="scale" additive="sum" values="1;1.08;1" dur="2s" repeatCount="indefinite"/>' : "") + "</path>");
  }
  // accessory behind mascot
  s.push(accessory(card, t, h, anim));
  // mascot
  var awake = card.id === "child" || t >= 2;
  var m = window.npcmeMascot(awake, id, false).replace("<svg ", '<svg x="80" y="110" width="160" height="160" ');
  s.push(m);
  // glyph + tier stars + name strip
  var ic = window.NPCME_ICON_RAW ? window.NPCME_ICON_RAW(card.icon || card.id) : { body: "", fill: false }, icc = "hsl(" + h + ",90%,72%)";
  s.push('<circle cx="160" cy="304" r="20" fill="#000" fill-opacity=".35" stroke="' + icc + '" stroke-opacity=".5"/>');
  s.push('<g transform="translate(146 290) scale(1.1667)" ' + (ic.fill ? 'fill="' + icc + '"' : 'fill="none" stroke="' + icc + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"') + ">" + ic.body.replace(/currentColor/g, icc) + "</g>");
  var stars = ""; for (var q = 0; q < 4; q++) stars += '<circle cx="' + (130 + q * 20) + '" cy="342" r="5" fill="' + (q < t ? "#ffd24a" : "#2a2d33") + '"/>';
  s.push(stars);
  s.push('<rect x="20" y="360" width="280" height="54" rx="12" fill="#000" fill-opacity=".45"/>');
  s.push('<text x="160" y="384" text-anchor="middle" font-size="19" font-weight="700" fill="#fff" font-family="Impact,Arial Narrow,sans-serif" letter-spacing="1">' + card.name.en.toUpperCase().replace(/&/g, "&amp;") + "</text>");
  s.push('<text x="160" y="404" text-anchor="middle" font-size="12" fill="' + (mythic ? "#ff9bec" : R.c) + '" font-family="Arial,sans-serif" letter-spacing="2">' + R.en.toUpperCase() + " · TIER " + t + "</text>");
  s.push("</svg>");
  return s.join("");
};

function accessory(card, t, h, anim) {
  var c = "hsl(" + h + ",90%,65%)", o = "";
  switch (card.id) {
    case "glitch":
      o = '<g fill="' + c + '" opacity=".75"><rect x="70" y="150" width="60" height="6"/><rect x="200" y="196" width="50" height="6"/><rect x="90" y="236" width="80" height="5"/>' +
        (anim ? '<animateTransform attributeName="transform" type="translate" values="0 0;6 0;-4 0;0 0" dur="1.6s" repeatCount="indefinite"/>' : "") + "</g>"; break;
    case "loop":
      o = '<path d="M60 190a100 100 0 0 1 180-60" fill="none" stroke="' + c + '" stroke-width="4"/><path d="M262 190a100 100 0 0 1-180 60" fill="none" stroke="' + c + '" stroke-width="4"/><path d="M236 118l10 14-17 3z M84 262l-10-14 17-3z" fill="' + c + '"/>' + (anim ? '<animateTransform attributeName="transform" type="rotate" from="0 160 190" to="360 160 190" dur="12s" repeatCount="indefinite"/>' : ""); o = "<g>" + o + "</g>"; break;
    case "signal":
      o = '<g fill="none" stroke="' + c + '" stroke-width="3" stroke-linecap="round" opacity=".8"><path d="M232 130a60 60 0 0 1 0 120"/><path d="M250 112a85 85 0 0 1 0 156"/><path d="M88 130a60 60 0 0 0 0 120"/><path d="M70 112a85 85 0 0 0 0 156"/>' + (anim ? '<animate attributeName="opacity" values=".35;1;.35" dur="2s" repeatCount="indefinite"/>' : "") + "</g>"; break;
    case "backmask":
      o = '<g fill="' + c + '" opacity=".8" font-family="Impact,Arial,sans-serif" font-size="22"><text x="40" y="150">NPC</text><text x="280" y="150" text-anchor="end" transform="scale(1,1)">ƆԀN</text></g><path d="M60 280h200M60 280l12-8M60 280l12 8M260 280l-12-8M260 280l-12 8" stroke="' + c + '" stroke-width="3" fill="none"/>'; break;
    case "echo":
      o = '<g opacity=".35" transform="translate(30 20) scale(.9)">' + window.npcmeMascot(false, "ech" + t, false, { father: true }).replace("<svg ", '<svg x="40" y="90" width="150" height="150" ') + "</g>"; break;
    case "dreamer":
      o = '<path d="M250 70a34 34 0 1 0 22 56 28 28 0 0 1-22-56z" fill="' + c + '" opacity=".9"/><g fill="#fff" opacity=".8"><circle cx="60" cy="90" r="2"/><circle cx="90" cy="60" r="1.5"/><circle cx="40" cy="150" r="1.5"/><circle cx="270" cy="230" r="2"/></g>'; break;
    case "architect":
      o = '<g stroke="' + c + '" stroke-opacity=".5" stroke-width="1"><path d="M40 120h240M40 160h240M40 200h240M40 240h240M80 90v200M120 90v200M160 90v200M200 90v200M240 90v200"/></g>'; break;
    case "child":
      o = '<path d="M110 118l12-26 20 20 18-28 18 28 20-20 12 26z" fill="#ffd24a" stroke="#fff3b0" stroke-width="2"/>'; break;
    default: o = "";
  }
  return o;
}
