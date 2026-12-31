/* NPCme mascot, drawn in the classic NPC meme style: grey face, black outline, dot eyes, flat brows,
   the angular line nose and a flat mouth. Three versions of the SAME character:
     father  — $NPC, the original adult NPC (always asleep)
     child   — NPCme: same face, child proportions (bigger head, bigger eyes, short neck)
     awake   — the child after awakening: open eyes with a cyan signal ring, raised brows, a small smile
   npcmeMascot(awake, uid, ring, opts)  opts: { father: true } | { faceOnly: true } */
(function () {
  var INK = "#141414", SKIN = "#a8a8a8", SKIN_D = "#8f8f8f";

  function head(o) {
    // o: {x, y, s, awake, child, glow}
    var a = o.awake, c = o.child, g = [];
    var sw = 3.2;
    var sx = o.s * (o.wide || 1), tx = o.x === undefined ? 100 - 100 * sx : o.x;
    g.push('<g transform="translate(' + tx + " " + o.y + ") scale(" + sx + " " + o.s + ')" stroke="' + INK + '" stroke-linecap="round" stroke-linejoin="round">');
    if (!o.faceOnly) {
      // neck + shoulders
      var nk = c ? 12 : 20;
      g.push('<path d="M84 152 L82 ' + (152 + nk) + ' C58 ' + (156 + nk) + ' 36 ' + (166 + nk) + ' 26 210 L174 210 C164 ' + (166 + nk) + ' 142 ' + (156 + nk) + ' 118 ' + (152 + nk) + ' L116 152Z" fill="' + SKIN_D + '" stroke-width="' + sw + '"/>');
      if (o.agent) g.push('<path d="M26 210 C36 ' + (170 + nk) + ' 58 ' + (160 + nk) + ' 80 ' + (156 + nk) + ' L100 190 L120 ' + (156 + nk) + ' C142 ' + (160 + nk) + ' 164 ' + (170 + nk) + ' 174 210Z" fill="#15161a" stroke-width="' + sw + '"/><path d="M92 ' + (160 + nk) + ' L100 ' + (176 + nk) + ' L108 ' + (160 + nk) + 'Z" fill="#fff" stroke-width="2"/><path d="M100 ' + (166 + nk) + ' L96 200 L100 206 L104 200Z" fill="#8a1020" stroke-width="2"/>');
      g.push('<path d="M82 ' + (152 + nk) + ' C92 ' + (158 + nk) + ' 108 ' + (158 + nk) + ' 118 ' + (152 + nk) + '" fill="none" stroke-width="2.2" opacity=".55"/>');
      // ears (behind head)
      g.push('<path d="M60 92 C49 86 44 101 49 110 C53 117 59 118 63 115Z" fill="' + SKIN + '" stroke-width="' + sw + '"/>');
      g.push('<path d="M140 92 C151 86 156 101 151 110 C147 117 141 118 137 115Z" fill="' + SKIN + '" stroke-width="' + sw + '"/>');
      g.push('<path d="M53 99 C55 104 57 107 60 108M147 99 C145 104 143 107 140 108" fill="none" stroke-width="2" opacity=".6"/>');
      // skull: big rounded cranium, narrowing jaw, soft chin (child = rounder, shorter face)
      g.push(c
        ? '<path d="M58 96 C55 52 76 26 101 26 C127 26 147 52 143 94 C141 116 135 132 125 143 C117 152 109 156 100 156 C91 156 83 152 75 143 C65 132 59 116 58 96Z" fill="' + SKIN + '" stroke-width="' + sw + '"/>'
        : '<path d="M59 92 C56 50 78 28 102 28 C128 28 147 50 143 90 C142 112 137 130 127 143 C119 154 110 160 100 160 C90 160 81 154 73 143 C64 130 60 112 59 92Z" fill="' + SKIN + '" stroke-width="' + sw + '"/>');
    }
    if (o.agent) {
      g.push('<path d="M72 82 L94 88M108 88 L130 82" fill="none" stroke-width="4"/>');
      g.push('<path d="M70 92 H96 Q97 106 88 107 H78 Q70 106 70 92Z M106 92 H132 Q132 106 124 107 H114 Q105 106 106 92Z" fill="#0b0b0d" stroke-width="2.6"/><path d="M96 95 H106" fill="none" stroke-width="2.6"/>');
      g.push('<path d="M75 96 L81 96M111 96 L117 96" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>');
      g.push('<path d="M144 104 C152 108 152 120 146 128" fill="none" stroke-width="2.2"/><circle cx="146" cy="104" r="3" fill="#0b0b0d" stroke-width="1.6"/>');
      g.push('<path d="M102 94 L94 125 L104 128" fill="none" stroke-width="3"/><path d="M88 143 C95 139 107 139 114 142" fill="none" stroke-width="3.4"/>');
      g.push("</g>"); return g.join("");
    }
    // brows
    if (a) g.push('<path d="M72 ' + (c ? 84 : 86) + ' C78 79 86 78 93 81M109 81 C116 78 124 79 130 ' + (c ? 84 : 86) + '" fill="none" stroke-width="3.6"/>');
    else g.push('<path d="M73 ' + (c ? 88 : 88) + ' L92 ' + (c ? 87 : 87) + 'M110 87 L129 88" fill="none" stroke-width="3.6"/>');
    // eyes
    var ey = c ? 99 : 98;
    if (a) {
      g.push('<circle cx="83" cy="' + ey + '" r="8.5" fill="#fff" stroke-width="2.4"/><circle cx="119" cy="' + ey + '" r="8.5" fill="#fff" stroke-width="2.4"/>');
      g.push('<circle cx="84.5" cy="' + (ey + .5) + '" r="4.3" fill="' + INK + '" stroke="none"/><circle cx="120.5" cy="' + (ey + .5) + '" r="4.3" fill="' + INK + '" stroke="none"/>');
      g.push('<circle cx="82.6" cy="' + (ey - 1.6) + '" r="1.5" fill="#fff" stroke="none"/><circle cx="118.6" cy="' + (ey - 1.6) + '" r="1.5" fill="#fff" stroke="none"/>');
      g.push('<g fill="none" stroke="#7df9ff" stroke-width="1.8" opacity=".95"><circle cx="83" cy="' + ey + '" r="12.5"/><circle cx="119" cy="' + ey + '" r="12.5"/></g>');
    } else {
      var er = c ? 4.4 : 3.3;
      g.push('<circle cx="83" cy="' + ey + '" r="' + er + '" fill="' + INK + '" stroke="none"/><circle cx="119" cy="' + ey + '" r="' + er + '" fill="' + INK + '" stroke="none"/>');
    }
    // the NPC nose: one long line from between the brows down-left to a sharp tip, then a short hook back right
    g.push(c
      ? '<path d="M102 94 L95 121 L104 123.5" fill="none" stroke-width="3"/><path d="M99 119.5 C100.5 117.5 102.5 117.5 104 119" fill="none" stroke-width="2" opacity=".6"/>'
      : '<path d="M102 93 L94 125 L104 128" fill="none" stroke-width="3"/><path d="M98.5 123 C100 121 102.5 121 104 123" fill="none" stroke-width="2" opacity=".6"/>');
    // mouth
    var my = c ? 136 : 141;
    g.push(a
      ? '<path d="M88 ' + my + ' C95 ' + (my + 6) + ' 107 ' + (my + 6) + ' 114 ' + (my - 1) + '" fill="none" stroke-width="3.4"/>'
      : '<path d="M89 ' + my + ' L114 ' + (my - 1) + '" fill="none" stroke-width="3.4"/>');
    g.push("</g>");
    return g.join("");
  }

  window.npcmeHead = head;

  window.npcmeMascot = function (awake, uid, ring, opts) {
    opts = opts || {};
    uid = uid || "m" + Math.floor(Math.random() * 1e6);
    var father = !!opts.father, agent = !!opts.agent, child = !father && !agent;
    if (opts.faceOnly) {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">' + head({ x: 0, y: 0, s: 1, awake: awake, child: child, faceOnly: true }) + "</svg>";
    }
    var bg = agent ? "url(#bgx" + uid + ")" : awake ? "url(#bga" + uid + ")" : "#4aa3de";
    var out = [];
    out.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (ring ? "-30 -30 260 260" : "0 0 200 200") + '" role="img" aria-label="' + (agent ? "Agent of the script" : father ? "NPC father" : awake ? "NPCme awakened child" : "NPCme child") + '">');
    out.push('<defs><clipPath id="c' + uid + '"><circle cx="100" cy="100" r="94"/></clipPath>' +
      '<radialGradient id="bga' + uid + '" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#6fd0ff"/><stop offset=".65" stop-color="#3aa0e8"/><stop offset="1" stop-color="#1e5fb8"/></radialGradient>' +
      '<radialGradient id="bgx' + uid + '" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#ff5a5a"/><stop offset=".6" stop-color="#a3141f"/><stop offset="1" stop-color="#3a0509"/></radialGradient>' +
      '<radialGradient id="au' + uid + '"><stop offset="0" stop-color="#7df9ff" stop-opacity=".55"/><stop offset="1" stop-color="#7df9ff" stop-opacity="0"/></radialGradient>' +
      '<path id="r' + uid + '" d="M 100,100 m -112,0 a 112,112 0 1,1 224,0 a 112,112 0 1,1 -224,0"/></defs>');
    if (ring) {
      out.push('<circle cx="100" cy="100" r="128" fill="#fff"/>');
      out.push('<text font-family="Impact,Arial Narrow,sans-serif" font-size="19" letter-spacing="2" fill="#111"><textPath href="#r' + uid + '">I SUPPORT THE CURRENT COIN · I SUPPORT THE CURRENT COIN ·</textPath></text>');
    }
    out.push('<circle cx="100" cy="100" r="96" fill="' + bg + '"/>');
    out.push('<g clip-path="url(#c' + uid + ')">');
    if (awake) out.push('<circle cx="100" cy="92" r="78" fill="url(#au' + uid + ')"/>');
    // child: head a bit bigger and higher; father: classic framing
    // NPC proportions: wide egg-shaped skull filling the badge (wide = horizontal stretch of the drawing)
    out.push(agent ? head({ y: -3, s: 1.06, wide: 1.12, agent: true }) : child ? head({ y: -6, s: 1.1, wide: 1.13, awake: awake, child: true }) : head({ y: -3, s: 1.06, wide: 1.12, awake: false, child: false }));
    if (awake) out.push('<g fill="#7df9ff"><path d="M150 46l2.2 6 6 2.2-6 2.2-2.2 6-2.2-6-6-2.2 6-2.2z"/><rect x="34" y="128" width="20" height="3.2" rx="1" fill="#ff4fd8" opacity=".85"/><rect x="146" y="76" width="16" height="2.6" rx="1" opacity=".85"/></g>');
    out.push("</g></svg>");
    return out.join("");
  };
})();
