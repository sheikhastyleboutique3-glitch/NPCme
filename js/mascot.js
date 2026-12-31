/* Generated vector mascot: grey sleeping NPC vs. awakened child. No external images. */
window.npcmeMascot = function (awake, uid, ring) {
  uid = uid || "m" + Math.floor(Math.random() * 1e6);
  var skin = awake ? "#ffd7ad" : "#9b9b9b";
  var shade = awake ? "#eab78a" : "#7b7b7b";
  var bg = awake ? "#3fb6ff" : "#4aa3de";
  var eyes = awake
    ? '<circle cx="82" cy="96" r="9" fill="#fff"/><circle cx="118" cy="96" r="9" fill="#fff"/>' +
      '<circle cx="84" cy="97" r="4.5" fill="#101010"/><circle cx="120" cy="97" r="4.5" fill="#101010"/>' +
      '<circle cx="82" cy="95" r="1.6" fill="#fff"/><circle cx="118" cy="95" r="1.6" fill="#fff"/>' +
      '<circle cx="82" cy="96" r="13" fill="none" stroke="#7df9ff" stroke-width="1.5" opacity=".8"/>' +
      '<circle cx="118" cy="96" r="13" fill="none" stroke="#7df9ff" stroke-width="1.5" opacity=".8"/>'
    : '<circle cx="82" cy="96" r="3.2" fill="#161616"/><circle cx="118" cy="96" r="3.2" fill="#161616"/>';
  var brows = awake
    ? '<path d="M68 80 Q82 72 96 79" stroke="#3a2a1a" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<path d="M104 79 Q118 72 132 80" stroke="#3a2a1a" stroke-width="3" fill="none" stroke-linecap="round"/>'
    : '<path d="M70 82 L96 82" stroke="#444" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M104 82 L130 82" stroke="#444" stroke-width="3" stroke-linecap="round"/>';
  var mouth = awake
    ? '<path d="M82 144 Q100 158 118 144" stroke="#5a2d1a" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
    : '<path d="M86 148 L114 148" stroke="#444" stroke-width="3" stroke-linecap="round"/>';
  var inner =
    '<defs><clipPath id="c' + uid + '"><circle cx="100" cy="100" r="92"/></clipPath>' +
    '<path id="r' + uid + '" d="M 100,100 m -112,0 a 112,112 0 1,1 224,0 a 112,112 0 1,1 -224,0"/></defs>' +
    (ring ? '<circle cx="100" cy="100" r="128" fill="#fff"/>' +
      '<text font-family="Impact,Arial Narrow,sans-serif" font-size="19" letter-spacing="2" fill="#111">' +
      '<textPath href="#r' + uid + '" startOffset="0">I SUPPORT THE CURRENT COIN · I SUPPORT THE CURRENT COIN ·</textPath></text>' : "") +
    '<circle cx="100" cy="100" r="96" fill="' + bg + '"/>' +
    '<g clip-path="url(#c' + uid + ')">' +
    '<path d="M20 210 Q30 158 100 158 Q170 158 180 210Z" fill="' + shade + '"/>' +
    '<ellipse cx="48" cy="106" rx="8" ry="15" fill="' + shade + '"/><ellipse cx="152" cy="106" rx="8" ry="15" fill="' + shade + '"/>' +
    '<ellipse cx="100" cy="102" rx="52" ry="62" fill="' + skin + '"/>' +
    '<path d="M62 62 Q100 38 138 62" stroke="' + shade + '" stroke-width="2" fill="none" opacity=".6"/>' +
    brows + eyes +
    '<path d="M100 100 L95 126 Q100 130 106 126" stroke="' + shade + '" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    mouth + '</g>';
  var vb = ring ? "-30 -30 260 260" : "0 0 200 200";
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '" role="img" aria-label="NPCme mascot">' + inner + "</svg>";
};
