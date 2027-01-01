/* NPC Power Clash — 2D anime-style fighting game (canvas). Original characters: fictional world-leader
   archetypes with NPC faces from fictional nations. No real people, no real countries, no third-party IP.
   Controls: A/D move · W jump · S block · J punch · K energy blast · U (hold) charge · I power beam · O awaken · Shift dash
   Touch: on-screen pad. Rewards XP to the equipped NPC card (daily cap). */
(function () {
  "use strict";
  var NP = window.NPCME, $ = NP.$, $$ = NP.$$, t = NP.t, SFX = window.NPCME_SFX || { play: function () {} };
  var W = 960, H = 540, GROUND = 452;

  /* ---------------- roster (all fictional) ---------------- */
  var ROSTER = [
    { id: "child", sig: { en: "Awakening Shockwave", ar: "موجة الصحوة الصادمة" }, face: { awake: true, child: true }, suit: "#1f6fd1", trim: "#7df9ff", aura: "#7df9ff", aura2: "#ffffff", hp: 100, spd: 1.05, pow: 1, acc: "none",
      name: { en: "NPCme", ar: "NPCme" }, land: { en: "The Crowd", ar: "الحشد" }, sp: { en: "Awakening Wave", ar: "موجة الصحوة" }, flag: ["#1f6fd1", "#7df9ff", "#ffffff"] },
    { id: "president", sig: { en: "Veto Shield", ar: "درع الفيتو" }, face: { awake: false, child: false }, suit: "#1d2a4a", trim: "#d0d5df", tie: "#c8102e", aura: "#ffd24a", aura2: "#fff3b0", hp: 105, spd: 0.95, pow: 1.1, acc: "pin",
      name: { en: "The President", ar: "الرئيس" }, land: { en: "Republic of Defaultia", ar: "جمهورية الافتراضية" }, sp: { en: "Executive Order Beam", ar: "شعاع الأمر التنفيذي" }, flag: ["#c8102e", "#ffffff", "#1d2a4a"] },
    { id: "general", sig: { en: "Airstrike", ar: "ضربة جوية" }, face: { awake: false, child: false }, suit: "#4b5a2e", trim: "#d4b04a", aura: "#46d17a", aura2: "#c9ffd9", hp: 120, spd: 0.85, pow: 1.15, acc: "cap",
      name: { en: "The General", ar: "الجنرال" }, land: { en: "Loopistan", ar: "لوبستان" }, sp: { en: "Parade Cannon", ar: "مدفع الاستعراض" }, flag: ["#4b5a2e", "#d4b04a", "#1a1a1a"] },
    { id: "tycoon", sig: { en: "Coin Rain", ar: "مطر العملات" }, face: { agent: true }, suit: "#f2efe6", trim: "#ffb938", tie: "#ffb938", aura: "#b66dff", aura2: "#f1dcff", hp: 95, spd: 1.1, pow: 1.05, acc: "chain",
      name: { en: "The Tycoon", ar: "الملياردير" }, land: { en: "Glitchland", ar: "بلاد الخلل" }, sp: { en: "Market Crash", ar: "انهيار السوق" }, flag: ["#b66dff", "#ffb938", "#0b0b0d"] },
    { id: "smuggler", sig: { en: "Smoke Bomb Ambush", ar: "كمين القنبلة الدخانية" }, face: { awake: false, child: false }, suit: "#17181c", trim: "#ff4d5e", aura: "#ff4d5e", aura2: "#ffd0d5", hp: 88, spd: 1.25, pow: 0.95, acc: "hood",
      name: { en: "The Smuggler", ar: "المهرّب" }, land: { en: "Free Port Nullzone", ar: "الميناء الحر نلزون" }, sp: { en: "Contraband Barrage", ar: "وابل التهريب" }, flag: ["#17181c", "#ff4d5e", "#5c626c"] },
    { id: "overseer", sig: { en: "Surveillance Drones", ar: "طائرات المراقبة" }, face: { agent: true }, suit: "#15161a", trim: "#8a1020", tie: "#8a1020", aura: "#ff2a3c", aura2: "#ffb3b3", hp: 130, spd: 1, pow: 1.2, acc: "earpiece", boss: true,
      name: { en: "The Overseer", ar: "المراقب الأعلى" }, land: { en: "The Script", ar: "النص" }, sp: { en: "System Override", ar: "تجاوز النظام" }, flag: ["#15161a", "#ff2a3c", "#5a0a10"] },
    { id: "moondog", faction: "rival", animal: "moondog", sig: { en: "To the Moon", ar: "إلى القمر" }, face: {}, suit: "#f08a24", trim: "#ffffff", aura: "#ffb938", aura2: "#fff3b0", hp: 100, spd: 1.1, pow: 1.05, acc: "none", logo: "M",
      name: { en: "Moon Dog", ar: "كلب القمر" }, land: { en: "Moon Base", ar: "قاعدة القمر" }, sp: { en: "Lunar Landing", ar: "الهبوط القمري" }, flag: ["#f08a24", "#ffffff", "#2a2d33"] },
    { id: "frog", faction: "rival", animal: "frog", sig: { en: "Tongue Pull", ar: "سحب اللسان" }, face: {}, suit: "#2f8f4e", trim: "#c9ffd9", aura: "#8dff6a", aura2: "#e6ffd9", hp: 110, spd: 0.95, pow: 1.05, acc: "none", logo: "F",
      name: { en: "Swamp Frog", ar: "ضفدع المستنقع" }, land: { en: "The Swamp", ar: "المستنقع" }, sp: { en: "Swamp Tsunami", ar: "تسونامي المستنقع" }, flag: ["#2f8f4e", "#8dff6a", "#0f2a18"] },
    { id: "lasercat", faction: "rival", animal: "lasercat", sig: { en: "Laser Eyes", ar: "عيون الليزر" }, face: {}, suit: "#3a3f4a", trim: "#ff4d5e", aura: "#ff4d5e", aura2: "#ffd0d5", hp: 92, spd: 1.2, pow: 1.0, acc: "none", logo: "C",
      name: { en: "Laser Cat", ar: "قط الليزر" }, land: { en: "Cat Cloud", ar: "سحابة القطط" }, sp: { en: "Nine Lives Nova", ar: "نوفا الأرواح التسع" }, flag: ["#3a3f4a", "#ff4d5e", "#d0d5df"] },
    { id: "hatdog", faction: "rival", animal: "hatdog", sig: { en: "Hat Trick", ar: "خدعة القبعة" }, face: {}, suit: "#4a6fd1", trim: "#ff7aa8", aura: "#7aa8ff", aura2: "#e0eaff", hp: 98, spd: 1.05, pow: 1.05, acc: "beanie", logo: "H",
      name: { en: "Hat Dog", ar: "كلب القبعة" }, land: { en: "Beanie Bay", ar: "خليج القبعة" }, sp: { en: "Hat Storm", ar: "عاصفة القبعات" }, flag: ["#4a6fd1", "#ff7aa8", "#ffffff"] }
  ];
  var ARENAS = [
    { id: "summit", name: { en: "Summit Hall", ar: "قاعة القمة" }, sky: ["#0b1430", "#1d2f5e", "#3b2a5e"], ground: "#1b1d24", line: "#3a4a7a" },
    { id: "border", name: { en: "The Border", ar: "الحدود" }, sky: ["#2a0f12", "#5e2a1d", "#c46a2a"], ground: "#2a1f17", line: "#7a4a2a" },
    { id: "matrix", name: { en: "The Script Core", ar: "قلب النص" }, sky: ["#020806", "#04140d", "#0a2a1a"], ground: "#06110b", line: "#1f6b3d" }
  ];

  /* ---------- original meme-animal heads (same line-art style as the NPC). Not any real coin's logo or mascot. ---------- */
  function animalHead(kind, awake) {
    var I = "#141414", o = [], sw = 'stroke="' + I + '" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"';
    function eyes(cx1, cx2, y, r, sleepy) {
      if (awake) return '<circle cx="' + cx1 + '" cy="' + y + '" r="' + (r + 3) + '" fill="#fff" ' + sw + '/><circle cx="' + cx2 + '" cy="' + y + '" r="' + (r + 3) + '" fill="#fff" ' + sw + '/><circle cx="' + (cx1 + 1) + '" cy="' + y + '" r="' + r * .6 + '" fill="' + I + '"/><circle cx="' + (cx2 + 1) + '" cy="' + y + '" r="' + r * .6 + '" fill="' + I + '"/><g fill="none" stroke="#7df9ff" stroke-width="1.8"><circle cx="' + cx1 + '" cy="' + y + '" r="' + (r + 7) + '"/><circle cx="' + cx2 + '" cy="' + y + '" r="' + (r + 7) + '"/></g>';
      if (sleepy) return '<path d="M' + (cx1 - r) + " " + y + " q" + r + " " + (-r * .8) + " " + 2 * r + ' 0M' + (cx2 - r) + " " + y + " q" + r + " " + (-r * .8) + " " + 2 * r + ' 0" fill="none" ' + sw + '/>';
      return '<circle cx="' + cx1 + '" cy="' + y + '" r="' + r * .55 + '" fill="' + I + '"/><circle cx="' + cx2 + '" cy="' + y + '" r="' + r * .55 + '" fill="' + I + '"/>';
    }
    if (kind === "moondog") {
      o.push('<path d="M58 70 L66 22 L92 52Z M142 70 L134 22 L108 52Z" fill="#e0a35a" ' + sw + '/><path d="M66 34 L70 58 M134 34 L130 58" stroke="#f6e3c4" stroke-width="6" stroke-linecap="round"/>');
      o.push('<path d="M54 92 C52 54 74 40 100 40 C126 40 148 54 146 92 C145 124 126 146 100 146 C74 146 55 124 54 92Z" fill="#e0a35a" ' + sw + '/>');
      o.push('<path d="M62 102 C70 132 88 142 100 142 C112 142 130 132 138 102 C126 112 112 110 100 104 C88 110 74 112 62 102Z" fill="#f6e3c4"/>');
      o.push('<path d="M70 84 q8-8 18-2M112 82 q10-6 18 2" fill="none" ' + sw + '/>' + eyes(80, 120, 92, 7, true));
      o.push('<path d="M92 110 q8-6 16 0 q-8 9-16 0Z" fill="' + I + '"/><path d="M100 116 v6 M88 124 q12 8 24 0" fill="none" ' + sw + '/>');
    } else if (kind === "frog") {
      o.push('<path d="M46 104 C44 70 70 60 100 60 C130 60 156 70 154 104 C152 136 128 150 100 150 C72 150 48 136 46 104Z" fill="#6fd36a" ' + sw + '/>');
      o.push('<circle cx="74" cy="62" r="22" fill="#6fd36a" ' + sw + '/><circle cx="126" cy="62" r="22" fill="#6fd36a" ' + sw + '/>');
      o.push(awake ? eyes(74, 126, 62, 11, false) : '<circle cx="74" cy="62" r="13" fill="#fff" ' + sw + '/><circle cx="126" cy="62" r="13" fill="#fff" ' + sw + '/><circle cx="76" cy="64" r="6" fill="' + I + '"/><circle cx="128" cy="64" r="6" fill="' + I + '"/>');
      o.push('<path d="M62 110 C82 128 118 128 138 110" fill="none" ' + sw + '/><circle cx="62" cy="122" r="7" fill="#ff9bb5" opacity=".7"/><circle cx="138" cy="122" r="7" fill="#ff9bb5" opacity=".7"/><path d="M94 92 l2 3 M106 92 l-2 3" ' + sw + '/>');
    } else if (kind === "lasercat") {
      o.push('<path d="M54 74 L60 24 L94 54Z M146 74 L140 24 L106 54Z" fill="#8d939c" ' + sw + '/><path d="M64 36 L68 58 L84 52Z M136 36 L132 58 L116 52Z" fill="#ff9bb5"/>');
      o.push('<path d="M52 96 C50 58 74 44 100 44 C126 44 150 58 148 96 C147 128 126 148 100 148 C74 148 53 128 52 96Z" fill="#8d939c" ' + sw + '/>');
      o.push('<path d="M72 98 l18-6 v12z M128 98 l-18-6 v12z" fill="' + (awake ? "#7df9ff" : "#ff2a3c") + '" ' + sw + '/>');
      o.push('<path d="M94 112 h12 l-6 7z" fill="#ff9bb5" ' + sw + '/><path d="M100 119 q-8 10-16 4 M100 119 q8 10 16 4" fill="none" ' + sw + '/>');
      o.push('<path d="M40 110 l34 4 M40 122 l34 0 M160 110 l-34 4 M160 122 l-34 0" stroke="' + I + '" stroke-width="2"/>');
    } else if (kind === "hatdog") {
      o.push('<path d="M58 70 C34 74 34 120 50 128 C60 120 64 96 66 80Z M142 70 C166 74 166 120 150 128 C140 120 136 96 134 80Z" fill="#a0683a" ' + sw + '/>');
      o.push('<path d="M58 96 C56 62 76 50 100 50 C124 50 144 62 142 96 C141 128 124 148 100 148 C76 148 59 128 58 96Z" fill="#f2efe6" ' + sw + '/>');
      o.push('<path d="M114 60 C134 64 140 84 136 100 C124 96 116 84 114 60Z" fill="#a0683a"/>' + eyes(84, 118, 94, 7, false));
      o.push('<path d="M92 112 q8-6 16 0 q-8 9-16 0Z" fill="' + I + '"/><path d="M100 118 v6 M90 126 q10 6 20 0" fill="none" ' + sw + '/><path d="M98 128 q2 12 8 10 q4-2 2-10" fill="#ff7aa8" ' + sw + '/>');
    }
    return o.join("");
  }

  /* ---------------- head sprites from the NPC drawing ---------------- */
  var heads = {};
  function headImg(def, awake) {
    var key = def.id + (awake ? "A" : "");
    if (heads[key]) return heads[key];
    var f = Object.assign({ y: 0, s: 1, wide: 1.1 }, def.face); if (awake && !f.agent) { f.awake = true; }
    var inner = def.animal ? animalHead(def.animal, awake) : window.npcmeHead(f);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (def.animal ? "30 14 140 150" : "38 18 124 148") + '" width="248" height="296">' + inner + "</svg>";
    var img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); heads[key] = img; return img;
  }

  /* ---------------- input ---------------- */
  var keys = {}, pressed = {};
  var MAP = { KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right", KeyW: "up", ArrowUp: "up", KeyS: "block", ArrowDown: "block", KeyJ: "punch", KeyK: "blast", KeyU: "charge", KeyI: "beam", KeyO: "awaken", KeyL: "kick", KeyE: "special", KeyQ: "teleport", KeyG: "grab", ShiftLeft: "dash", ShiftRight: "dash", Escape: "pause", KeyP: "pause" };
  function kd(e) { var a = MAP[e.code]; if (!a || !running) return; if (!keys[a]) pressed[a] = true; keys[a] = true; e.preventDefault(); }
  function ku(e) { var a = MAP[e.code]; if (!a) return; keys[a] = false; }

  /* ---------------- fighter ---------------- */
  function Fighter(def, x, face, ai) {
    return { def: def, x: x, y: GROUND, vx: 0, vy: 0, face: face, hp: def.hp, max: def.hp, ki: 30, pw: 0, st: "idle", tm: 0, cd: 0, combo: 0, comboT: 0,
      guard: 100, awake: 0, ai: ai, aiT: 0, hitT: 0, block: false, beam: null, dashT: 0, after: [], wins: 0, stun: 0,
      blockStart: -99, inv: 0, sigCd: 0, shield: 0, invis: 0, ambush: false, hits: 0, hitsT: 0, tele: 0 };
  }

  /* ---------------- game state ---------------- */
  var cv, cx, scale = 1, running = false, raf = 0, last = 0, acc = 0;
  var P, E, arena, round = 1, phase = "intro", phaseT = 0, timer = 99, timerAcc = 0;
  var shots = [], parts = [], shakeT = 0, shakeA = 0, hitStop = 0, slowmo = 0, flash = 0, banner = null, crowd = [];
  var onEnd = null, paused = false, frameNo = 0, diff = "normal", strikes = [], drones = [], cut = null, perfect = false;

  function resetRound() {
    var pd = P.def, ed = E.def, pw = P.wins, ew = E.wins;
    P = Fighter(pd, 250, 1, false); E = Fighter(ed, 710, -1, true); P.wins = pw; E.wins = ew;
    shots = []; parts = []; strikes = []; drones = []; cracks = []; cut = null; timer = 99; cam = { x: W / 2, z: 1, kick: 0 }; phase = "intro"; phaseT = 0; banner = { txt: t("cl.round") + " " + round, sub: "", t: 0 };
    SFX.play("whoosh");
  }

  /* ---------------- effects ---------------- */
  function spark(x, y, col, n, spd, life, size, grav) {
    for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, s = (0.3 + Math.random()) * (spd || 6); parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (grav ? 2 : 0), life: life || 30, max: life || 30, col: col, size: size || 3, g: grav || 0, kind: "spark" }); }
  }
  function ring(x, y, col, r) { parts.push({ x: x, y: y, r: 4, rmax: r || 80, life: 22, max: 22, col: col, kind: "ring" }); }
  var cam = { x: W / 2, z: 1, kick: 0 }, cracks = [], impactF = 0;
  /* heavy impact: dust, ground cracks, flying debris, camera punch, anime impact frame */
  function impact(x, power) {
    power = power || 1; shake(8 * power, 10 + 8 * power); cam.kick = Math.max(cam.kick, 0.08 * power);
    for (var i = 0; i < 10 + 10 * power; i++) parts.push({ kind: "dust", x: x + (Math.random() - .5) * 50, y: GROUND - 4, vx: (Math.random() - .5) * 7 * power, vy: -Math.random() * 2.5, life: 40, max: 40, r: 8 + Math.random() * 16 * power });
    for (var k = 0; k < 6 * power; k++) parts.push({ kind: "rock", x: x, y: GROUND - 4, vx: (Math.random() - .5) * 12, vy: -4 - Math.random() * 9 * power, life: 70, max: 70, size: 3 + Math.random() * 5, g: 0.5, rot: Math.random() * 6 });
    if (power >= 1) { cracks.push({ x: x, life: 240, seed: Math.random() * 1000, w: 60 + 50 * power }); if (power >= 1.4) impactF = 3; }
    SFX.play(power >= 1 ? "bigHit" : "hit");
  }
  function shake(a, tm) { shakeA = Math.max(shakeA, a); shakeT = Math.max(shakeT, tm); }

  /* ---------------- combat ---------------- */
  function mult(f) { return f.def.pow * (f.awake > 0 ? 1.5 : 1); }
  function floatTxt(x, y, txt, col, size) { parts.push({ kind: "txt", x: x, y: y, txt: txt, col: col || "#fff", size: size || 22, life: 50, max: 50 }); }
  function damage(att, def, dmg, kx, heavy, unblockable) {
    if (def.hp <= 0 || def.inv > 0) return;
    var blocked = false;
    // parry: block pressed within 8 frames of the hit -> no damage, attacker stunned
    if (!unblockable && def.block && frameNo - def.blockStart <= 8 && Math.sign(att.x - def.x) === def.face) {
      att.stun = 36; att.st = "hit"; att.tm = 30; att.vx = -att.face * 6; def.ki = Math.min(100, def.ki + 15);
      ring(def.x + def.face * 24, def.y - 90, "#ffffff", 110); spark(def.x + def.face * 24, def.y - 90, "#9bd8ff", 24, 8, 24, 3);
      floatTxt(def.x, def.y - 190, t("cl.parry"), "#9bd8ff", 30); SFX.play("coin"); hitStop = 10; return;
    }
    if (att.ambush) { dmg *= 2; att.ambush = false; floatTxt(def.x, def.y - 200, t("cl.ambush"), "#ff4d5e", 26); }
    if (att.hitsT > 0) { att.hits++; } else att.hits = 1;
    att.hitsT = 70; dmg *= Math.max(0.5, 1 - (att.hits - 1) * 0.07);
    if (!unblockable && def.block && Math.sign(att.x - def.x) === def.face) { dmg *= 0.2; def.ki = Math.max(0, def.ki - 4); def.guard -= dmg * 9 + 6; spark(def.x + def.face * 20, def.y - 80, "#9bd8ff", 8, 4, 16, 2); SFX.play("toggle"); blocked = true; }
    def.hp = Math.max(0, def.hp - dmg);
    att.pw = Math.min(100, att.pw + dmg * 0.9); def.pw = Math.min(100, def.pw + dmg * 0.6);
    if (!blocked) {
      def.st = "hit"; def.tm = heavy ? 26 : 14; def.vx = kx; if (heavy && def.vy > -7) def.vy = -7; def.beam = null; def.hitsT = 0;
      spark(def.x, def.y - 90, "#fff6c4", heavy ? 26 : 12, heavy ? 9 : 6, heavy ? 30 : 18, heavy ? 4 : 3); ring(def.x, def.y - 90, att.def.aura, heavy ? 120 : 60);
      SFX.play(heavy ? "bigHit" : "hit"); shake(heavy ? 12 : 5, heavy ? 16 : 8); hitStop = heavy ? 7 : 3;
      if (heavy) { cam.kick = Math.max(cam.kick, 0.07); for (var ls = 0; ls < 8; ls++) { var an = Math.random() * 6.28; parts.push({ kind: "streak", x: def.x, y: def.y - 90, vx: Math.cos(an) * 14, vy: Math.sin(an) * 14, life: 12, max: 12, col: "#fff6c4" }); } if (dmg >= 14) impactF = 2; }
    }
    if (def.hp <= 0) ko(att, def);
  }
  function guardBreak(f) { f.guard = 60; f.stun = 55; f.st = "hit"; f.tm = 50; f.block = false; floatTxt(f.x, f.y - 190, t("cl.guardbreak"), "#ff4d5e", 28); ring(f.x, f.y - 90, "#ff4d5e", 130); spark(f.x, f.y - 90, "#9bd8ff", 30, 9, 30, 3); shake(10, 16); SFX.play("tear"); }
  function ko(w, l) {
    if (phase === "ko" || phase === "over") return;
    phase = "ko"; phaseT = 0; slowmo = 70; flash = 1; shake(18, 30); SFX.play("bigHit"); l.st = "ko"; l.vy = -10; l.vx = -l.face * 7;
    spark(l.x, l.y - 90, w.def.aura, 60, 12, 50, 5); ring(l.x, l.y - 90, "#ffffff", 220);
    impactF = 4; cam.kick = 0.15;
    w.wins++; perfect = w.hp >= w.max; banner = { txt: perfect ? t("cl.perfect") : "K.O.", sub: NP.pick(w.def.name), t: 0 };
  }
  var BUSY = { punch: 1, kick: 1, dive: 1, upper: 1, throw: 1, blast: 1, beam: 1, hit: 1, awaken: 1, special: 1, ult: 1, grabbed: 1 };
  function act(f, o, a) {
    if (f.hp <= 0 || phase !== "fight") return;
    var busy = BUSY[f.st] || f.stun > 0, air = f.y < GROUND - 2, ctl = f.ai ? f.aiIn || {} : keys;
    if (a === "punch" && !busy && !air && ctl.block) a = "upper";
    if ((a === "punch" || a === "kick") && !busy && air) a = "dive";
    if (a === "awaken" && f.awake > 0 && f.ki >= 80 && !busy) a = "ult";
    if (a === "punch" && !busy) {
      f.combo = f.comboT > 0 ? (f.combo % 3) + 1 : 1; f.comboT = 30; f.st = "punch"; f.tm = f.combo === 3 ? 20 : 14; f.hitDone = false; SFX.play("whoosh");
    } else if (a === "kick" && !busy) {
      f.st = "kick"; f.tm = 20; f.hitDone = false; SFX.play("whoosh");
    } else if (a === "upper") {
      f.st = "upper"; f.tm = 24; f.hitDone = false; f.vy = -6; SFX.play("whoosh");
    } else if (a === "dive") {
      f.st = "dive"; f.tm = 40; f.hitDone = false; f.vy = 12; f.vx = f.face * 11; SFX.play("whoosh");
    } else if (a === "grab" && !busy && !air) {
      if (Math.abs(o.x - f.x) < 74 && o.y >= GROUND - 4 && o.hp > 0 && o.inv <= 0) {
        f.st = "throw"; f.tm = 34; o.st = "grabbed"; o.tm = 34; o.vx = 0; o.beam = null; f.grabbing = o; SFX.play("energy");
      } else { f.st = "throw"; f.tm = 16; f.grabbing = null; }
    } else if (a === "teleport" && !busy && f.ki >= 20 && f.tele <= 0) {
      f.ki -= 20; f.tele = 40; spark(f.x, f.y - 90, f.def.aura, 18, 6, 18, 3); ring(f.x, f.y - 90, f.def.aura2, 90);
      f.x = Math.max(40, Math.min(W - 40, o.x - o.face * 74)); f.y = Math.min(f.y, GROUND); f.face = o.x > f.x ? 1 : -1; f.inv = 14;
      spark(f.x, f.y - 90, f.def.aura, 18, 6, 18, 3); ring(f.x, f.y - 90, "#ffffff", 70); SFX.play("glitch");
    } else if (a === "special" && !busy && f.ki >= 35 && f.sigCd <= 0) {
      f.ki -= 35; f.sigCd = 150; f.st = "special"; f.tm = 30; signature(f, o);
    } else if (a === "ult") {
      f.ki -= 80; f.st = "ult"; f.tm = 120; cut = { f: f, o: o, t: 0 }; phase = "cut"; SFX.play("legendary"); shake(6, 20);
    } else if (a === "blast" && !busy && f.cd <= 0 && f.ki >= 12) {
      f.ki -= 12; f.cd = 22; f.st = "blast"; f.tm = 16;
      shots.push({ kind: "ball", x: f.x + f.face * 58, y: f.y - 104, vx: f.face * (9 + f.def.spd * 2), vy: 0, owner: f, r: 13 + (f.awake > 0 ? 5 : 0), col: f.def.aura, col2: f.def.aura2, dmg: 8 * mult(f), life: 120 });
      SFX.play("energy"); spark(f.x + f.face * 50, f.y - 96, f.def.aura, 8, 4, 14, 3);
    } else if (a === "beam" && !busy && f.ki >= 55 && !air) {
      f.ki -= 55; f.st = "beam"; f.tm = 95; f.beam = { t: 0 }; SFX.play("shake");
    } else if (a === "awaken" && f.pw >= 100 && f.awake <= 0 && !busy) {
      f.pw = 0; f.awake = 60 * 9; f.st = "awaken"; f.tm = 50; f.ki = 100; flash = 0.7; shake(10, 40); SFX.play("legendary");
      ring(f.x, f.y - 90, f.def.aura, 260); spark(f.x, f.y - 90, f.def.aura, 50, 10, 40, 4);
      banner = { txt: t("cl.awakened"), sub: NP.pick(f.def.name), t: 0, small: true };
    } else if (a === "dash" && !busy && f.dashT <= 0 && f.ki >= 6) {
      f.ki -= 6; f.dashT = 14; var dd = f.ai ? f.face : ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) || f.face; f.vx = dd * 18; SFX.play("whoosh");
    } else if (a === "up" && !air && !busy) { f.vy = -15; SFX.play("hover"); }
  }
  /* one signature special per fighter */
  function signature(f, o) {
    var id = f.def.id, m = mult(f);
    floatTxt(f.x, f.y - 210, NP.pick(f.def.sig).toUpperCase(), f.def.aura, 22);
    if (id === "child") { shots.push({ kind: "wave", x: f.x + f.face * 40, y: GROUND - 30, vx: f.face * 8, vy: 0, owner: f, r: 40, col: f.def.aura, col2: f.def.aura2, dmg: 14 * m, life: 90, launch: true }); SFX.play("bigHit"); shake(8, 20); }
    else if (id === "president") { f.shield = 110; SFX.play("tierup"); ring(f.x + f.face * 40, f.y - 100, "#ffd24a", 120); }
    else if (id === "general") { for (var i = 0; i < 6; i++) strikes.push({ at: frameNo + 24 + i * 11, x: o.x + (i - 2.5) * 46, owner: f, dmg: 5 * m }); SFX.play("energy"); }
    else if (id === "tycoon") { for (var k = 0; k < 9; k++) shots.push({ kind: "coin", x: f.x + f.face * 30, y: f.y - 130, vx: f.face * (4 + k * 0.9), vy: -9 - (k % 3) * 2, owner: f, r: 9, col: "#ffd24a", col2: "#fff6c4", dmg: 3.5 * m, life: 120, g: 0.45 }); SFX.play("coin"); }
    else if (id === "smuggler") { for (var q = 0; q < 26; q++) parts.push({ kind: "smoke", x: f.x + (Math.random() - .5) * 90, y: f.y - Math.random() * 150, vx: (Math.random() - .5) * 2, vy: -Math.random(), life: 70, max: 70, r: 20 + Math.random() * 26 }); f.x = Math.max(40, Math.min(W - 40, o.x - o.face * 70)); f.face = o.x > f.x ? 1 : -1; f.invis = 70; f.ambush = true; f.inv = 12; SFX.play("tear"); }
    else if (id === "moondog") { f.vy = -28; f.moon = { t: 0 }; f.st = "special"; f.tm = 24; SFX.play("whoosh"); for (var q2 = 0; q2 < 14; q2++) parts.push({ kind: "dust", x: f.x + (Math.random() - .5) * 60, y: GROUND, vx: (Math.random() - .5) * 4, vy: -Math.random() * 2, life: 40, max: 40, r: 10 + Math.random() * 14 }); }
    else if (id === "frog") { f.tongue = { t: 0, o: o }; f.st = "special"; f.tm = 34; SFX.play("whoosh"); }
    else if (id === "lasercat") { [0, 1].forEach(function (k) { shots.push({ kind: "laser", x: f.x + f.face * 30, y: f.y - 150 + k * 6, vx: f.face * 28, vy: 0, owner: f, r: 6, col: "#ff2a3c", col2: "#ffd0d5", dmg: 6 * m, life: 50 }); }); SFX.play("glitch"); }
    else if (id === "hatdog") { shots.push({ kind: "hat", x: f.x + f.face * 40, y: f.y - 130, vx: f.face * 15, vy: 0, owner: f, r: 16, col: "#ff7aa8", col2: "#ffffff", dmg: 6 * m, life: 150, dir: f.face, back: false, hitOut: false, hitBack: false }); SFX.play("whoosh"); }
    else if (id === "overseer") { for (var d = 0; d < 3; d++) drones.push({ owner: f, ang: d * 2.1, born: frameNo, fired: 0, dmg: 4 * m }); SFX.play("glitch"); }
  }


  function updateFighter(f, o) {
    var spd = 4.6 * f.def.spd * (f.awake > 0 ? 1.3 : 1);
    if (f.moon) { f.moon.t++; if (f.moon.t === 26) { f.x = Math.max(40, Math.min(W - 40, o.x)); f.y = -220; f.vy = 26; f.vx = 0; f.st = "dive"; f.tm = 60; f.hitDone = false; f.meteor = true; f.moon = null; SFX.play("shake"); } }
    if (f.meteor && f.y >= GROUND - 2 && f.vy >= 0 && f.st === "dive") { f.meteor = false; f.hitDone = true; impact(f.x, 1.6); if (Math.abs(o.x - f.x) < 110 && o.y > GROUND - 140) { damage(f, o, 16 * mult(f), Math.sign(o.x - f.x || 1) * 12, true); if (o.hp > 0) o.vy = -12; } }
    if (f.guard <= 0) guardBreak(f); else if (f.st !== "block" && f.guard < 100) f.guard = Math.min(100, f.guard + 0.18);
    if (f.stun > 0) f.stun--; if (f.inv > 0) f.inv--; if (f.sigCd > 0) f.sigCd--; if (f.shield > 0) f.shield--; if (f.invis > 0) f.invis--; if (f.tele > 0) f.tele--; if (f.hitsT > 0) f.hitsT--;
    if (f.comboT > 0) f.comboT--;
    if (f.cd > 0) f.cd--;
    if (f.dashT > 0) { f.dashT--; f.after.push({ x: f.x, y: f.y, a: 0.5 }); }
    if (f.awake > 0) { f.awake--; if (f.awake % 4 === 0) spark(f.x + (Math.random() - .5) * 60, f.y - 40 - Math.random() * 120, f.def.aura, 1, 2, 30, 3, -0.15); if (f.awake % 40 === 0 && Math.random() < .6) bolts(f); }
    f.after.forEach(function (a) { a.a -= 0.05; }); f.after = f.after.filter(function (a) { return a.a > 0; });
    var ctl = f.ai ? f.aiIn || {} : keys;
    f.block = false;
    if (f.hp > 0 && phase === "fight" && f.st !== "hit" && f.st !== "ko") {
      if (f.st === "idle" || f.st === "walk" || f.st === "charge" || f.st === "block") {
        if (ctl.charge && f.y >= GROUND) { f.st = "charge"; f.ki = Math.min(100, f.ki + 0.55); f.vx *= 0.6; if (Math.random() < .5) spark(f.x + (Math.random() - .5) * 70, f.y - Math.random() * 30, f.def.aura, 1, 3, 26, 3, -0.25); if (!f.chargeSnd || f.chargeSnd-- <= 0) { SFX.play("energy"); f.chargeSnd = 14; } }
        else if (ctl.block && f.y >= GROUND) { if (f.st !== "block") f.blockStart = frameNo; f.st = "block"; f.block = true; f.vx *= 0.5; }
        else {
          var dir = (ctl.right ? 1 : 0) - (ctl.left ? 1 : 0);
          if (f.dashT <= 0) f.vx = dir * spd;
          f.st = dir ? "walk" : "idle";
        }
      }
    }
    // timers / states
    if (f.tm > 0) {
      f.tm--;
      if (f.st === "punch" && !f.hitDone && f.tm < (f.combo === 3 ? 12 : 8)) {
        f.hitDone = true; var reach = f.combo === 3 ? 92 : 76;
        if (Math.abs(o.x - f.x) < reach && Math.abs(o.y - f.y) < 90 && Math.sign(o.x - f.x) === f.face) damage(f, o, (f.combo === 3 ? 10 : 5) * mult(f), f.face * (f.combo === 3 ? 12 : 4), f.combo === 3);
      }
      if (f.tongue) { var tg2 = f.tongue; tg2.t++; if (tg2.t === 12) { var dd2 = Math.abs(o.x - f.x); if (dd2 < 460 && Math.abs(o.y - f.y) < 140 && o.inv <= 0) { o.x = f.x + f.face * 64; o.stun = 34; o.st = "hit"; o.tm = 30; damage(f, o, 6 * mult(f), 0, false, true); SFX.play("hit"); } } if (tg2.t > 22) f.tongue = null; }
      if (f.st === "kick" && !f.hitDone && f.tm < 11) { f.hitDone = true; if (Math.abs(o.x - f.x) < 100 && Math.abs(o.y - f.y) < 80 && Math.sign(o.x - f.x) === f.face) damage(f, o, 8 * mult(f), f.face * 13, true); }
      if (f.st === "upper" && !f.hitDone && f.tm < 16) { f.hitDone = true; if (Math.abs(o.x - f.x) < 80 && Math.abs(o.y - f.y) < 110 && Math.sign(o.x - f.x) === f.face) { damage(f, o, 9 * mult(f), f.face * 3, true); if (o.hp > 0) o.vy = -16; spark(o.x, o.y - 60, f.def.aura, 14, 7, 20, 3); } }
      if (f.st === "dive" && !f.hitDone && Math.abs(o.x - f.x) < 70 && Math.abs((o.y - 80) - (f.y - 40)) < 90) { f.hitDone = true; damage(f, o, 9 * mult(f), f.face * 10, true); f.vy = -8; f.vx = -f.face * 4; }
      if (f.st === "dive" && f.y >= GROUND && f.tm > 4 && !f.meteor) { f.tm = 4; impact(f.x, 0.5); }
      if (f.st === "throw" && f.grabbing) { var g = f.grabbing; g.x = f.x + f.face * (52 - (34 - f.tm) * 0.5); g.y = GROUND - Math.sin((34 - f.tm) / 34 * Math.PI) * 90; g.vy = 0;
        if (f.tm === 1) { g.x = f.x - f.face * 70; g.y = GROUND - 20; g.st = "hit"; g.tm = 30; g.vx = -f.face * 8; g.vy = -6; f.grabbing = null; damage(f, g, 12 * mult(f), -f.face * 8, true, true); spark(g.x, GROUND, "#c9ccd2", 22, 7, 22, 3); shake(12, 14); } }
      if (f.st === "beam" && f.beam) {
        f.beam.t++;
        if (f.beam.t === 32) { SFX.play("bigHit"); shake(8, 60); }
        if (f.beam.t > 32 && f.beam.t < 88) {
          if (f.beam.t % 3 === 0) spark(f.x + f.face * 60, f.y - 100, f.def.aura2, 3, 5, 14, 3);
          var ob = o.beam && o.beam.t > 32 && o.beam.t < 88 && o.st === "beam";
          if (ob) { f.beam.clash = true; if (f.beam.t % 4 === 0) { var mx = (f.x + o.x) / 2; spark(mx, f.y - 100, "#ffffff", 6, 9, 20, 4); shake(6, 6); } if (f.beam.t === 87) { var w = f.ki + f.pw >= o.ki + o.pw ? f : o, l = w === f ? o : f; damage(w, l, 22 * mult(w), w.face * 10, true); } }
          else if (Math.sign(o.x - f.x) === f.face && Math.abs(o.y - (f.y - 0)) < 140 && f.beam.t % 4 === 0) { if (o.shield > 0 && o.face === -f.face) { spark(o.x + o.face * 40, o.y - 100, "#ffd24a", 4, 6, 14, 3); } else damage(f, o, 2.6 * mult(f), f.face * 2, f.beam.t === 84); }
        }
      }
      if (f.tm === 0 && f.st !== "ko") { f.st = "idle"; f.beam = null; }
    }
    // physics
    if (f.st !== "grabbed") { f.vy += 0.8; f.x += f.vx; f.y += f.vy; }
    if (f.st === "ko" && f.y >= GROUND && !f.landed) { f.landed = true; impact(f.x - f.face * 30, 1.2); }
    if (f.st === "hit" && f.vy > 6 && f.y + f.vy >= GROUND && f.y < GROUND - 30) { impact(f.x, 0.7); }
    if (f.dashT === 13) parts.push({ kind: "dust", x: f.x, y: GROUND - 4, vx: -f.face * 2, vy: -1, life: 30, max: 30, r: 14 });
    if (f.st === "grabbed") { f.vy = 0; }
    else if (f.y >= GROUND) { f.y = GROUND; f.vy = 0; if (f.st === "hit" || f.dashT > 0 || f.st === "dive") f.vx *= 0.82; }
    if (f.st === "hit" && f.y >= GROUND) f.vx *= 0.85;
    f.x = Math.max(40, Math.min(W - 40, f.x));
    if (f.st === "grabbed" && f.tm === 0) f.st = "idle";
    if (f.hp > 0 && f.st !== "beam" && f.st !== "hit" && f.st !== "dive" && f.st !== "grabbed" && f.st !== "throw") f.face = o.x > f.x ? 1 : -1;
  }
  function bolts(f) { parts.push({ kind: "bolt", x: f.x + (Math.random() - .5) * 80, y: f.y - 170, len: 120, life: 8, max: 8, col: f.def.aura2 }); }

  /* ---------------- AI ---------------- */
  function think(f, o) {
    var d = Math.abs(o.x - f.x), lvl = f.lvl || 1, inp = {};
    f.aiT--;
    if (f.aiT > 0 && f.aiPlan) { inp = f.aiPlan; f.aiIn = inp; return; }
    f.aiT = 10 + Math.floor(Math.random() * (24 - lvl * 4));
    var incoming = shots.some(function (s) { return s.owner !== f && Math.sign(f.x - s.x) === Math.sign(s.vx) && Math.abs(f.x - s.x) < 220; });
    var oBeam = o.st === "beam" && o.beam && o.beam.t > 18;
    if (diff === "training") { f.aiIn = {}; f.aiPlan = {}; return; }
    if (f.pw >= 100 && Math.random() < .6) { act(f, o, "awaken"); }
    if (f.awake > 0 && f.ki >= 80 && Math.random() < .25 + lvl * .1) { act(f, o, "awaken"); f.aiPlan = {}; f.aiIn = {}; return; }
    if (f.ki >= 35 && f.sigCd <= 0 && Math.random() < .12 + lvl * .05) { act(f, o, "special"); }
    if (oBeam) { if (f.ki >= 55 && Math.random() < .5) act(f, o, "beam"); else if (Math.random() < .55) { act(f, o, "up"); } else inp.block = true; }
    else if (incoming && Math.random() < 0.35 + lvl * 0.12) { if (Math.random() < .5) act(f, o, "up"); else inp.block = true; }
    else if ((o.st === "punch" || o.st === "kick") && d < 110 && Math.random() < 0.25 + lvl * 0.1) inp.block = true;
    else if (o.st === "block" && d < 74 && Math.random() < .45) act(f, o, "grab");
    else if (d > 220 && f.ki >= 20 && Math.random() < .08 + lvl * .04) act(f, o, "teleport");
    else if (f.ki >= 55 && d > 160 && Math.random() < 0.22 + lvl * 0.05) act(f, o, "beam");
    else if (d > 260) { if (f.ki < 40 && Math.random() < .5) inp.charge = true; else if (f.ki >= 12 && Math.random() < .55) act(f, o, "blast"); else inp[o.x > f.x ? "right" : "left"] = true; }
    else if (d > 80) { if (Math.random() < .25 && f.ki >= 12) act(f, o, "blast"); else if (Math.random() < .2) act(f, o, "dash"); else inp[o.x > f.x ? "right" : "left"] = true; }
    else { var r = Math.random(); if (r < 0.4) act(f, o, "punch"); else if (r < 0.58) act(f, o, "kick"); else if (r < 0.68) { inp.block = true; f.aiIn = inp; act(f, o, "punch"); } else if (r < 0.78) act(f, o, "grab"); else if (r < 0.86) { act(f, o, "up"); } else inp[o.x > f.x ? "left" : "right"] = true; }
    if (f.y < GROUND - 60 && Math.random() < .5) act(f, o, "kick");
    f.aiPlan = inp; f.aiIn = inp;
  }

  var music = { id: 0, step: 0 };
  var BASS = [55, 55, 65.4, 55, 73.4, 55, 82.4, 65.4];
  function musicStart() {
    musicStop(); var SF = window.NPCME_SFX; if (!SF || !SF.note) return;
    music.id = setInterval(function () {
      if (!running || paused || !SF.on || document.hidden) return;
      var k = music.step++, hot = P && E && (P.awake > 0 || E.awake > 0 || P.hp < P.max * .3 || E.hp < E.max * .3);
      if (k % 4 === 0) SF.note(120, .18, "sine", .5, 40);
      if (k % 8 === 4) SF.note(1800, .08, "square", .05, 500);
      if (k % 2 === 0) SF.note(BASS[(k >> 3) % 8] * (k % 4 ? 2 : 1), .16, "sawtooth", .1);
      if (hot && k % 2 === 1) SF.note(BASS[(k >> 3) % 8] * [8, 12, 10, 16][(k >> 1) % 4], .09, "square", .035);
    }, 125);
  }
  function musicStop() { clearInterval(music.id); music.id = 0; }

  /* ---------------- loop ---------------- */
  function step() {
    if (paused) return;
    if (hitStop > 0) { hitStop--; return; }
    if (slowmo > 0) { slowmo--; if (slowmo % 3 !== 0) return; }
    phaseT++; frameNo++;
    if (banner) banner.t++;
    if (phase === "cut") { stepCut(); return; }
    if (phase === "intro") { if (phaseT === 70) { banner = { txt: t("cl.fight"), t: 0 }; SFX.play("tierup"); } if (phaseT > 110) { phase = "fight"; banner = null; } }
    if (phase === "fight") {
      timerAcc++; if (timerAcc >= 60) { timerAcc = 0; timer--; if (timer <= 0) { var w = P.hp >= E.hp ? P : E; ko(w, w === P ? E : P); banner.txt = t("cl.time"); } }
      // player discrete actions
      if (diff === "training") { P.ki = 100; P.pw = Math.max(P.pw, 60); E.hp = Math.max(E.hp, 1); if (E.hp < E.max * .3) E.hp = E.max; timer = 99; }
      ["punch", "kick", "blast", "beam", "awaken", "dash", "up", "special", "teleport", "grab"].forEach(function (a) { if (pressed[a]) act(P, E, a); });
      think(E, P); if (P.ai) think(P, E); /* demo / attract mode */
    }
    pressed = {};
    updateFighter(P, E); updateFighter(E, P);
    // bodies push apart (no overlapping)
    var gap = Math.abs(P.x - E.x); if (gap < 52 && Math.abs(P.y - E.y) < 80 && P.hp > 0 && E.hp > 0) { var push = (52 - gap) / 2, sgn = P.x <= E.x ? -1 : 1; P.x = Math.max(40, Math.min(W - 40, P.x + sgn * push)); E.x = Math.max(40, Math.min(W - 40, E.x - sgn * push)); }
    // shots
    // airstrikes (General) and drones (Overseer)
    strikes = strikes.filter(function (st) {
      if (frameNo === st.at - 20) parts.push({ kind: "marker", x: st.x, y: GROUND, life: 20, max: 20, col: "#ff4d5e" });
      if (frameNo < st.at) return true;
      shots.push({ kind: "bomb", x: st.x, y: -20, vx: 0, vy: 16, owner: st.owner, r: 12, col: "#ffb938", col2: "#fff3b0", dmg: st.dmg, life: 60 }); return false;
    });
    drones = drones.filter(function (d) {
      var age = frameNo - d.born, o = d.owner === P ? E : P; d.ang += 0.06; d.x = d.owner.x + Math.cos(d.ang) * 70; d.y = d.owner.y - 190 + Math.sin(d.ang * 2) * 14;
      if (age > 40 && age % 45 === 0 && d.fired < 3) { d.fired++; d.laser = { x2: o.x, y2: o.y - 90, t: 10 }; SFX.play("glitch"); if (o.inv <= 0 && !(o.shield > 0)) damage(d.owner, o, d.dmg, Math.sign(o.x - d.x) * 3, false); }
      if (d.laser) { d.laser.t--; if (d.laser.t <= 0) d.laser = null; }
      return d.fired < 3 || d.laser || age < 200 && d.fired < 3;
    });
    shots.forEach(function (s) {
      if (s.g) { s.vy += s.g; } s.y += s.vy || 0;
      if (s.kind === "bomb" && s.y >= GROUND - 10) { s.life = 0; ring(s.x, GROUND - 10, "#ffb938", 90); spark(s.x, GROUND - 10, "#ffb938", 22, 8, 26, 4, 0.2); shake(7, 10); SFX.play("hit"); var tg = s.owner === P ? E : P; if (Math.abs(tg.x - s.x) < 60 && tg.y > GROUND - 120) damage(s.owner, tg, s.dmg, Math.sign(tg.x - s.x) * 6, true); return; }
      if (s.kind === "coin" && s.y >= GROUND - 6) { s.y = GROUND - 6; s.vy *= -0.45; s.vx *= 0.7; if (Math.abs(s.vy) < 2) s.life = Math.min(s.life, 8); }
      if (s.kind === "wave") s.r = Math.min(70, s.r + 0.6);
      if (s.kind === "hat") { s.vx -= s.dir * 0.42; s.spin = (s.spin || 0) + 0.5; if (!s.back && Math.sign(s.vx) !== s.dir) s.back = true; if (s.back && Math.abs(s.x - s.owner.x) < 30) { s.life = 0; return; } }
      var tgS = s.owner === P ? E : P;
      if (s.kind !== "bomb" && tgS.shield > 0 && Math.sign(s.x - tgS.x) === tgS.face && Math.abs(tgS.x - s.x) < 70 && s.y > tgS.y - 190) { s.owner = tgS; s.vx = -s.vx * 1.15; s.col = "#ffd24a"; ring(s.x, s.y, "#ffd24a", 50); SFX.play("coin"); }
      s.x += s.vx; s.life--; if (s.life % 2 === 0) parts.push({ kind: "spark", x: s.x - s.vx, y: s.y + (Math.random() - .5) * 8, vx: -s.vx * .1, vy: 0, life: 14, max: 14, col: s.col, size: s.r * .5, g: 0 });
      var tgt = s.owner === P ? E : P;
      if (s.kind === "hat") { if (tgt.hp > 0 && Math.abs(tgt.x - s.x) < 40 && s.y > tgt.y - 170 && s.y < tgt.y && !(s.back ? s.hitBack : s.hitOut)) { if (s.back) s.hitBack = true; else s.hitOut = true; damage(s.owner, tgt, s.dmg, Math.sign(s.vx) * 5, false); ring(s.x, s.y, s.col, 50); } return; }
      if (s.kind !== "bomb" && tgt.hp > 0 && Math.abs(tgt.x - s.x) < 34 + (s.kind === "wave" ? 20 : 0) && s.y > tgt.y - 170 && s.y < tgt.y + 10) { damage(s.owner, tgt, s.dmg, Math.sign(s.vx) * 6, !!s.launch); if (s.launch && tgt.hp > 0 && !tgt.block) tgt.vy = -13; s.life = 0; ring(s.x, s.y, s.col, 70); }
    });
    for (var i = 0; i < shots.length; i++) for (var j = i + 1; j < shots.length; j++) { var a = shots[i], b = shots[j]; if (a.owner !== b.owner && a.kind === "ball" && b.kind === "ball" && Math.abs(a.x - b.x) < a.r + b.r && Math.abs(a.y - b.y) < 30) { a.life = b.life = 0; spark((a.x + b.x) / 2, a.y, "#ffffff", 18, 7, 22, 3); SFX.play("hit"); } }
    shots = shots.filter(function (s) { return s.life > 0 && s.x > -40 && s.x < W + 40; });
    parts.forEach(function (p) { p.life--; if (p.kind === "txt") p.y -= 0.9; if (p.kind === "smoke") { p.x += p.vx; p.y += p.vy; p.r += 0.4; } if (p.kind === "dust") { p.x += p.vx; p.y += p.vy; p.vx *= .92; p.r += 0.35; } if (p.kind === "streak") { p.x += p.vx; p.y += p.vy; } if (p.kind === "rock") { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.rot += 0.2; if (p.y > GROUND) { p.y = GROUND; p.vy *= -0.35; p.vx *= 0.7; } } if (p.kind === "spark") { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= .96; p.vy *= .96; } if (p.kind === "ring") p.r += (p.rmax - p.r) * .25; });
    parts = parts.filter(function (p) { return p.life > 0; });
    if (parts.length > 700) parts.splice(0, parts.length - 700);
    if (shakeT > 0) shakeT--; else shakeA *= .8;
    cracks.forEach(function (c) { c.life--; }); cracks = cracks.filter(function (c) { return c.life > 0; });
    // camera follows the fight: zoom in when close, punch-in on big hits
    var mid = (P.x + E.x) / 2, dist = Math.abs(P.x - E.x), tz = Math.max(1, Math.min(1.32, 760 / (dist + 420))) + cam.kick;
    cam.z += (tz - cam.z) * 0.08; cam.kick *= 0.88; var half = W / 2 / cam.z; cam.x += (Math.max(half, Math.min(W - half, mid)) - cam.x) * 0.1;
    if (flash > 0) flash -= 0.04;
    if (phase === "ko" && phaseT > 150) {
      if (P.wins >= 2 || E.wins >= 2) { phase = "over"; finish(P.wins >= 2); }
      else { round++; resetRound(); }
    }
  }

  /* ultimate cut-in: freeze, portrait slides in, then a giant blast */
  function stepCut() {
    var c = cut; c.t++;
    if (c.t === 1) { flash = 0.4; }
    if (c.t === 70) { SFX.play("bigHit"); flash = 1; shake(22, 40); hitStop = 6;
      var o = c.o, f = c.f; ring(o.x, o.y - 90, f.def.aura, 300); ring(o.x, o.y - 90, "#ffffff", 200); spark(o.x, o.y - 90, f.def.aura, 80, 14, 50, 5); spark(o.x, o.y - 90, "#ffffff", 30, 10, 40, 4);
      var dmg = 30 * mult(f) * (o.block ? 0.35 : 1); f.awake = 0; f.hitsT = 0; damage(f, o, dmg, f.face * 14, true, false); }
    if (c.t >= 100) { cut = null; if (phase === "cut") phase = "fight"; c.f.st = "idle"; c.f.tm = 0; }
  }
  function drawCut() {
    if (!cut) return; var c = cut, f = c.f, k = Math.min(1, c.t / 14);
    cx.fillStyle = "rgba(0,0,0," + (0.55 * k) + ")"; cx.fillRect(0, 0, W, H);
    if (c.t < 70) {
      cx.save(); cx.translate((1 - k) * (f.face > 0 ? -W : W), 0);
      var g = cx.createLinearGradient(0, 160, 0, 380); g.addColorStop(0, f.def.aura); g.addColorStop(1, shade(f.def.suit, -10));
      cx.fillStyle = g; cx.beginPath(); cx.moveTo(0, 190); cx.lineTo(W, 150); cx.lineTo(W, 350); cx.lineTo(0, 390); cx.closePath(); cx.fill();
      for (var i = 0; i < 30; i++) { cx.fillStyle = "rgba(255,255,255," + (0.08 + (i % 3) * .05) + ")"; cx.fillRect((i * 97 + c.t * 40) % W, 160 + (i * 37) % 220, 60 + (i % 4) * 30, 2); }
      var hi = headImg(f.def, true); if (hi.complete && hi.naturalWidth) cx.drawImage(hi, f.face > 0 ? 80 : W - 340, 120, 250, 298);
      cx.font = "900 46px Orbitron, Space Grotesk, sans-serif"; cx.textAlign = f.face > 0 ? "left" : "right"; cx.lineWidth = 8; cx.strokeStyle = "#000";
      var tx = f.face > 0 ? 360 : W - 360, nm = NP.pick(f.def.sp).toUpperCase(); cx.strokeText(nm, tx, 280); cx.fillStyle = "#fff"; cx.fillText(nm, tx, 280);
      cx.font = "700 18px JetBrains Mono, monospace"; cx.fillStyle = "#ffd24a"; cx.fillText(t("cl.ultimate"), tx, 312);
      cx.restore();
    } else {
      var o = c.o, r = (c.t - 70) * 14, fy = GROUND - 120, ox = (o.x - cam.x) * cam.z + W / 2, oy = (o.y - 90 - fy) * cam.z + fy;
      cx.save(); cx.globalCompositeOperation = "lighter"; var gg = cx.createRadialGradient(ox, oy, 4, ox, oy, 60 + r); gg.addColorStop(0, "#fff"); gg.addColorStop(.3, f.def.aura2); gg.addColorStop(.7, f.def.aura); gg.addColorStop(1, "rgba(0,0,0,0)"); cx.fillStyle = gg; cx.beginPath(); cx.arc(ox, oy, 60 + r, 0, 7); cx.fill(); cx.restore();
    }
  }

  /* ---------------- render ---------------- */
  /* Arenas are painted once into off-screen layers, then scrolled with parallax behind the camera. */
  var layers = {}, weather = [];
  function seeded(n) { return function () { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; }; }
  function layer(w, h, paint) { var c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h); return c; }
  function paintArena(a) {
    if (layers[a.id]) return layers[a.id];
    var L = {}, W2 = W + 320, hz = GROUND - 16, warm = a.id === "border", code = a.id === "matrix";
    var lit = code ? ["#39ff88", "#1f9d57"] : warm ? ["#ffcf7a", "#ff8a3c"] : ["#ffe7a8", "#9bd8ff"];
    L.sky = layer(W2, H, function (x) {
      var g = x.createLinearGradient(0, 0, 0, hz); a.sky.forEach(function (c, i) { g.addColorStop(i / (a.sky.length - 1), c); }); x.fillStyle = g; x.fillRect(0, 0, W2, H);
      var r = seeded(11); for (var i = 0; i < 170; i++) { x.fillStyle = "rgba(255,255,255," + (r() * .6) + ")"; x.fillRect(r() * W2, r() * hz * .6, r() < .08 ? 2 : 1, 1); }
      var mx = W2 * .72, my = 112, halo = x.createRadialGradient(mx, my, 20, mx, my, 190); halo.addColorStop(0, warm ? "rgba(255,190,110,.55)" : code ? "rgba(57,255,136,.4)" : "rgba(170,205,255,.45)"); halo.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = halo; x.fillRect(mx - 190, my - 190, 380, 380);
      x.fillStyle = warm ? "#ffd9a0" : code ? "#b9ffd5" : "#e8f0ff"; x.beginPath(); x.arc(mx, my, warm ? 44 : 30, 0, 7); x.fill();
      if (!warm && !code) { x.fillStyle = "rgba(20,35,70,.18)"; [[-8, -6, 7], [9, 5, 5], [-3, 11, 4]].forEach(function (k) { x.beginPath(); x.arc(mx + k[0], my + k[1], k[2], 0, 7); x.fill(); }); }
      for (var c = 0; c < 14; c++) { var cx0 = r() * W2, cy0 = 40 + r() * 190, cw = 90 + r() * 170, cg = x.createRadialGradient(cx0, cy0, 4, cx0, cy0, cw); cg.addColorStop(0, "rgba(255,255,255," + (.035 + r() * .045) + ")"); cg.addColorStop(1, "rgba(255,255,255,0)"); x.save(); x.translate(cx0, cy0); x.scale(1, .28); x.translate(-cx0, -cy0); x.fillStyle = cg; x.beginPath(); x.arc(cx0, cy0, cw, 0, 7); x.fill(); x.restore(); }
    });
    function city(seed, base, minH, maxH, win, haze) {
      return layer(W2, H, function (x) {
        var r = seeded(seed), px = -10;
        while (px < W2) {
          var bw = 36 + r() * 66, bh = minH + r() * (maxH - minH), top = hz - bh, g = x.createLinearGradient(px, 0, px + bw, 0); g.addColorStop(0, base[0]); g.addColorStop(1, base[1]); x.fillStyle = g; x.fillRect(px, top, bw, bh);
          if (r() < .35) { x.fillRect(px + bw * .3, top - 16, bw * .4, 16); x.fillRect(px + bw * .5 - 1, top - 40, 2, 28); }
          for (var wy = top + 8; wy < hz - 8; wy += 11) for (var wx = px + 6; wx < px + bw - 8; wx += 10) if (r() < win) { x.fillStyle = lit[r() < .75 ? 0 : 1]; x.globalAlpha = .25 + r() * .6; x.fillRect(wx, wy, 4, 5); x.globalAlpha = 1; }
          px += bw + r() * 8;
        }
        var f = x.createLinearGradient(0, hz - 130, 0, hz); f.addColorStop(0, "rgba(0,0,0,0)"); f.addColorStop(1, haze); x.fillStyle = f; x.fillRect(0, hz - 130, W2, 130);
      });
    }
    var haze = warm ? "rgba(255,140,70,.35)" : code ? "rgba(57,255,136,.22)" : "rgba(110,150,255,.28)";
    L.far = city(23, warm ? ["#6a3a30", "#4a2622"] : code ? ["#0b2418", "#071a11"] : ["#243464", "#1a2650"], 90, 230, .06, haze);
    L.mid = city(41, warm ? ["#3b1f1b", "#241210"] : code ? ["#071710", "#040e09"] : ["#141d3c", "#0c1228"], 60, 175, .12, haze);
    L.near = city(77, ["#0a0b12", "#050609"], 20, 74, .08, "rgba(0,0,0,.25)");
    L.floor = layer(W2, H - hz, function (x, w, h) {
      var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, warm ? "#3a2618" : code ? "#08150e" : "#252b3a"); g.addColorStop(1, "#07080b"); x.fillStyle = g; x.fillRect(0, 0, w, h);
      var r = seeded(5); for (var i = 0; i < 2600; i++) { x.fillStyle = r() < .5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.18)"; x.fillRect(r() * w, r() * h, 1 + r() * 3, 1); }
      x.strokeStyle = a.line; x.globalAlpha = .45; x.lineWidth = 1.5;
      for (var k = -12; k <= 12; k++) { x.beginPath(); x.moveTo(w / 2 + k * 46, 12); x.lineTo(w / 2 + k * 170, h); x.stroke(); }
      for (var q = 0; q < 6; q++) { var yy = 12 + q * q * 3 + q * 6; x.beginPath(); x.moveTo(0, yy); x.lineTo(w, yy); x.stroke(); }
      x.globalAlpha = 1; x.fillStyle = "rgba(255,255,255,.22)"; x.fillRect(0, 0, w, 1.5);
    });
    weather = []; for (var n = 0; n < (code ? 60 : 90); n++) weather.push({ x: Math.random() * W, y: Math.random() * H, s: .5 + Math.random() });
    layers[a.id] = L; return L;
  }
  function drawBg() {
    var L = paintArena(arena), tt = performance.now() / 1000, pan = cam.x - W / 2, hz = GROUND - 16;
    function put(img, depth, y) { cx.drawImage(img, -160 + pan * depth, y || 0); }
    put(L.sky, .85);
    cx.save(); cx.globalCompositeOperation = "lighter";       // sweeping searchlights
    for (var i = 0; i < 2; i++) { var bx = 180 + i * 600 + pan * .6, an = Math.sin(tt * .35 + i * 2.4) * .45, g = cx.createLinearGradient(bx, hz, bx + Math.sin(an) * 420, hz - 420); g.addColorStop(0, "rgba(180,210,255,.14)"); g.addColorStop(1, "rgba(180,210,255,0)"); cx.fillStyle = g; cx.beginPath(); cx.moveTo(bx - 6, hz); cx.lineTo(bx + Math.sin(an - .09) * 480, hz - 480); cx.lineTo(bx + Math.sin(an + .09) * 480, hz - 480); cx.lineTo(bx + 6, hz); cx.fill(); }
    cx.restore();
    put(L.far, .6); put(L.mid, .38);
    if (arena.id === "matrix") { cx.font = "14px JetBrains Mono, monospace"; for (var c = 0; c < 48; c++) { var y = ((tt * 70 + c * 97) % 500); cx.fillStyle = "rgba(57,255,136," + (0.12 + (c % 5) * .05) + ")"; cx.fillText("NPC01$#".charAt(c % 7), c * 20 + pan * .3, y); cx.fillStyle = "rgba(57,255,136,.08)"; cx.fillText("10N$PC#".charAt(c % 7), c * 20 + pan * .3, y - 18); } }
    put(L.near, .2);
    [[P, 120], [E, W - 120]].forEach(function (pf) { var fl = pf[0].def.flag, x = pf[1]; cx.fillStyle = "#8b8f99"; cx.fillRect(x, GROUND - 230, 4, 215); for (var k = 0; k < 3; k++) for (var s = 0; s < 10; s++) { var wv = Math.sin(tt * 4 - s * .6) * s * .7; cx.fillStyle = fl[k]; cx.fillRect(x + 4 + s * 6, GROUND - 230 + k * 14 + wv, 7, 14); cx.fillStyle = "rgba(0,0,0," + Math.max(0, Math.cos(tt * 4 - s * .6) * .25) + ")"; cx.fillRect(x + 4 + s * 6, GROUND - 230 + k * 14 + wv, 7, 14); } });
    crowd.forEach(function (n, i) { var by = Math.sin(tt * (phase === "ko" ? 11 : 3) + n.p) * (phase === "ko" ? 6 : 2), row = i % 2, sc = row ? .82 : 1, yy = GROUND - 22 - row * 9 + by; cx.fillStyle = row ? "#3a3f4c" : n.c; cx.beginPath(); cx.ellipse(n.x + pan * .06, yy, 7 * sc, 9 * sc, 0, 0, 7); cx.fill(); cx.fillRect(n.x - 9 * sc + pan * .06, yy + 8 * sc, 18 * sc, 16); if (phase === "ko" && i % 3 === 0) cx.fillRect(n.x + 6 + pan * .06, yy - 6, 3, 14); });
    cx.drawImage(L.floor, -160, hz);
  }
  /* coloured light pools on the floor from auras, blasts and beams, then blurred wet-floor reflections */
  function drawLights() {
    function pool(x, col, r, a) { var g = cx.createRadialGradient(x, GROUND + 16, 2, x, GROUND + 16, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); cx.save(); cx.globalAlpha = a; cx.globalCompositeOperation = "lighter"; cx.translate(x, GROUND + 16); cx.scale(1, .22); cx.translate(-x, -GROUND - 16); cx.fillStyle = g; cx.beginPath(); cx.arc(x, GROUND + 16, r, 0, 7); cx.fill(); cx.restore(); }
    [P, E].forEach(function (f) { if (f.awake > 0 || f.st === "charge" || f.st === "beam") pool(f.x, f.def.aura, f.st === "beam" ? 260 : 150, .6); });
    shots.forEach(function (s) { if (s.kind === "ball" || s.kind === "wave" || s.kind === "laser") pool(s.x, s.col, 90, .5); });
    [P, E].forEach(function (f) {
      if (f.invis > 0) return;
      cx.save(); cx.globalAlpha = .16; cx.translate(0, GROUND * 2 + 8); cx.scale(1, -1); drawBody(f, f.x, f.y, true); cx.restore();
    });
  }
  function drawWeather() {
    var kind = arena.id;
    cx.save();
    weather.forEach(function (d) {
      if (kind === "summit") { d.y += 13 * d.s; d.x -= 3 * d.s; cx.strokeStyle = "rgba(170,200,255," + (.12 + d.s * .1) + ")"; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(d.x, d.y); cx.lineTo(d.x + 4, d.y - 16 * d.s); cx.stroke(); if (d.y > GROUND + d.s * 40) { cx.strokeStyle = "rgba(170,200,255,.25)"; cx.beginPath(); cx.ellipse(d.x, d.y, 4, 1.2, 0, 0, 7); cx.stroke(); d.y = -10; d.x = Math.random() * (W + 120); } }
      else { d.y -= 0.8 * d.s; d.x += Math.sin(d.y / 30) * .6; cx.fillStyle = kind === "border" ? "rgba(255,150,60," + (.25 + d.s * .25) + ")" : "rgba(80,255,150,.4)"; cx.fillRect(d.x, d.y, 2 * d.s, 2 * d.s); }
      if (d.y < -10) { d.y = GROUND + 40; d.x = Math.random() * W; }
      if (d.x < -20) d.x = W + 10;
    });
    cx.restore();
  }
  /* cheap bloom: shrink the frame, multiply it by itself so only bright parts survive, add it back */
  var glow = null, slow = 0;
  function bloom() {
    if (NP.reduce || slow > 90) return;
    if (!glow) { glow = document.createElement("canvas"); glow.width = 240; glow.height = 135; }
    var g = glow.getContext("2d"); g.globalCompositeOperation = "source-over"; g.drawImage(cv, 0, 0, 240, 135);
    g.globalCompositeOperation = "multiply"; g.drawImage(glow, 0, 0); g.drawImage(glow, 0, 0);
    cx.save(); cx.globalCompositeOperation = "lighter"; cx.globalAlpha = .55; cx.imageSmoothingEnabled = true; cx.drawImage(glow, 0, 0, W, H); cx.restore();
  }
  function drawCracks() {
    cracks.forEach(function (c) { var a = Math.min(1, c.life / 60), r = c.seed; cx.save(); cx.globalAlpha = a * .9; cx.strokeStyle = "#050506"; cx.lineWidth = 2.5;
      for (var i = 0; i < 6; i++) { var ang = (i / 6) * Math.PI + Math.sin(r + i) * .3, len = c.w * (0.5 + ((r * (i + 3)) % 1) * .6); cx.beginPath(); cx.moveTo(c.x, GROUND + 2); var px = c.x, py = GROUND + 2; for (var k = 1; k <= 4; k++) { px = c.x + Math.cos(ang) * len * k / 4 + Math.sin(r * k + i) * 6; py = GROUND + 2 + Math.abs(Math.sin(ang)) * len * k / 16 + 2; cx.lineTo(px, py); } cx.stroke(); }
      cx.fillStyle = "rgba(0,0,0,.35)"; cx.beginPath(); cx.ellipse(c.x, GROUND + 4, c.w * .5, 6, 0, 0, 7); cx.fill(); cx.restore(); });
  }
  function aura(f, big) {
    var tt = performance.now() / 90, col = f.def.aura, h = big ? 230 : 190, w = big ? 120 : 92;
    cx.save(); cx.globalCompositeOperation = "lighter";
    for (var i = 0; i < 3; i++) {
      cx.globalAlpha = 0.18 - i * 0.04; cx.fillStyle = i === 0 ? f.def.aura2 : col;
      cx.beginPath(); cx.moveTo(f.x - w * (1 + i * .25) / 2, f.y + 6);
      for (var k = 0; k <= 10; k++) { var px = f.x - w / 2 + k * w / 10, fl = Math.sin(tt + k * 1.7 + i) * 18; cx.quadraticCurveTo(px + (k % 2 ? 8 : -8), f.y - h * (0.65 + (k % 3) * .12) - fl - i * 20, px + w / 20, f.y - h * (0.4 + (k % 2) * .1)); }
      cx.lineTo(f.x + w * (1 + i * .25) / 2, f.y + 6); cx.closePath(); cx.fill();
    }
    cx.restore();
  }
  function drawFighter(f) {
    var d = f.def, s = f.st, tt = performance.now() / 1000;
    f.after.forEach(function (a) { cx.save(); cx.globalAlpha = a.a * .5; drawBody(f, a.x, a.y, true); cx.restore(); });
    if (s === "charge" || f.awake > 0 || s === "awaken") aura(f, f.awake > 0 || s === "awaken");
    if (f.meteor) { cx.save(); cx.globalCompositeOperation = "lighter"; var mg = cx.createLinearGradient(f.x, f.y - 300, f.x, f.y - 60); mg.addColorStop(0, "rgba(255,185,56,0)"); mg.addColorStop(1, "rgba(255,185,56,.9)"); cx.fillStyle = mg; cx.beginPath(); cx.moveTo(f.x - 30, f.y - 320); cx.lineTo(f.x + 30, f.y - 320); cx.lineTo(f.x + 44, f.y - 60); cx.lineTo(f.x - 44, f.y - 60); cx.fill(); cx.restore(); spark(f.x, f.y - 80, "#ffb938", 2, 4, 18, 4); }
    // shadow
    cx.fillStyle = "rgba(0,0,0,.45)"; cx.beginPath(); cx.ellipse(f.x, GROUND + 4, 42 * (1 - Math.min(.6, (GROUND - f.y) / 300)), 8, 0, 0, 7); cx.fill();
    if (f.invis > 0) { cx.save(); cx.globalAlpha = f === P ? 0.35 : 0.12; drawBody(f, f.x, f.y, true); cx.restore(); } else drawBody(f, f.x, f.y, false);
    if (f.shield > 0) { var sx = f.x + f.face * 44, tt2 = performance.now() / 200; cx.save(); cx.globalCompositeOperation = "lighter"; cx.globalAlpha = .55 + Math.sin(tt2 * 3) * .15; cx.strokeStyle = "#ffd24a"; cx.lineWidth = 4; cx.beginPath();
      for (var hx = 0; hx < 6; hx++) { var an = hx / 6 * Math.PI * 2 + tt2 * .3; cx.lineTo(sx + Math.cos(an) * 26 * 0.6, f.y - 100 + Math.sin(an) * 80); } cx.closePath(); cx.stroke(); cx.fillStyle = "rgba(255,210,74,.15)"; cx.fill(); cx.restore(); }
    // beam
    if (s === "beam" && f.beam) drawBeam(f);
    if (f.block) { cx.save(); cx.globalAlpha = .45; cx.strokeStyle = "#9bd8ff"; cx.lineWidth = 3; cx.beginPath(); cx.arc(f.x + f.face * 18, f.y - 90, 70, -1.2, 1.2); if (f.face < 0) { cx.beginPath(); cx.arc(f.x + f.face * 18, f.y - 90, 70, Math.PI - 1.2, Math.PI + 1.2); } cx.stroke(); cx.restore(); }
  }
  function limb(x1, y1, x2, y2, w, col) { cx.strokeStyle = col; cx.lineWidth = w; cx.lineCap = "round"; cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.stroke(); }
  /* ---------- skeletal animation: poses are joint angles, blended every frame ----------
     angle 0 = limb points down, +PI/2 = forward (toward the opponent), PI = up. Elbow/knee are relative. */
  var POSE0 = { lean: 0, tilt: 0, sb: 0.4, eb: 1.4, sf: 0.9, ef: 0.9, hb: -0.3, kb: 0.25, hf: 0.35, kf: -0.35 };
  function poseFor(f) {
    var s = f.st, tt = performance.now() / 1000, air = f.y < GROUND - 4, p = Object.assign({}, POSE0);
    if (s === "idle") { var br = Math.sin(tt * 3.4) * 0.05; p.sf += br; p.sb -= br; p.lean = 0.06 + br * .4; }
    if (s === "walk") { var w = Math.sin(tt * 11); p.hf = 0.1 + w * 0.6; p.kf = -0.2 - Math.max(0, -w) * 0.7; p.hb = 0.1 - w * 0.6; p.kb = -0.2 - Math.max(0, w) * 0.7; p.lean = 0.12; }
    if (s === "punch") { var e1 = f.tm > (f.combo === 3 ? 12 : 8); if (e1) { p.sf = 0.5; p.ef = 1.9; p.lean = -0.05; } else { p.sf = f.combo === 2 ? 1.75 : 1.57; p.ef = f.combo === 3 ? 0.35 : 0; p.lean = 0.2; p.sb = 0.1; p.eb = 1.8; p.hf = 0.7; p.kf = -0.5; } }
    if (s === "kick") { var e2 = f.tm > 11; p.hf = e2 ? 1.1 : 1.6; p.kf = e2 ? -1.6 : 0; p.hb = -0.15; p.kb = 0.1; p.lean = e2 ? -0.1 : -0.32; p.sf = 0.5; p.ef = 1.6; p.sb = -0.6; p.eb = 1.1; }
    if (s === "upper") { if (f.tm > 16) { p.hf = 0.8; p.kf = -1.4; p.hb = -0.4; p.kb = 1.2; p.sf = 0.4; p.ef = 2.2; p.lean = 0.25; } else { p.sf = 2.9; p.ef = 0.15; p.lean = -0.15; p.hf = 0.2; p.kf = -0.1; p.hb = -0.3; p.kb = 0.1; } }
    if (s === "dive") { p.lean = 0.55; p.hf = 0.95; p.kf = 0; p.hb = -0.4; p.kb = 1.3; p.sf = -0.6; p.ef = 0.8; p.sb = -0.9; p.eb = 0.6; }
    if (s === "block") { p.sf = 1.25; p.ef = 2.1; p.sb = 1.05; p.eb = 2.2; p.lean = -0.08; p.hf = 0.5; p.kf = -0.7; p.hb = -0.4; p.kb = 0.6; }
    if (s === "charge") { p.sf = -0.35; p.ef = 1.7; p.sb = -0.45; p.eb = 1.7; p.hf = 0.7; p.kf = -1.1; p.hb = -0.7; p.kb = 1.1; p.lean = 0.0; p.tilt = -0.15; }
    if (s === "blast" || s === "special") { p.sf = 1.57; p.ef = 0; p.sb = 1.35; p.eb = 0.25; p.lean = 0.12; p.hf = 0.6; p.kf = -0.5; p.hb = -0.5; p.kb = 0.4; }
    if (s === "beam") { var ch = f.beam && f.beam.t < 32; p.sf = ch ? -0.6 : 1.55; p.ef = ch ? 1.9 : 0; p.sb = ch ? -0.7 : 1.45; p.eb = ch ? 1.9 : 0.05; p.lean = ch ? -0.2 : 0.18; p.hf = 0.8; p.kf = -0.8; p.hb = -0.8; p.kb = 0.8; }
    if (s === "throw") { p.sf = 1.4; p.ef = 0.3; p.sb = 1.2; p.eb = 0.4; p.lean = f.tm < 18 ? -0.5 : 0.25; }
    if (s === "awaken" || s === "ult") { p.sf = 2.5; p.ef = 0.3; p.sb = -2.5; p.eb = -0.3; p.tilt = -0.25; p.hf = 0.6; p.kf = -0.8; p.hb = -0.6; p.kb = 0.8; }
    if (s === "hit" || s === "grabbed") { p.lean = -0.45; p.tilt = 0.3; p.sf = -0.4 + Math.sin(tt * 30) * 0.2; p.ef = 0.6; p.sb = -1.0; p.eb = 0.4; p.hf = 0.4; p.kf = -0.2; p.hb = -0.2; p.kb = 0.5; }
    if (air && s !== "dive" && s !== "hit" && s !== "grabbed" && s !== "kick" && s !== "punch") { p.hf = 1.0; p.kf = -1.6; p.hb = 0.4; p.kb = -1.2; }
    return p;
  }
  function blend(f, still) { if (still && f.pose) return f.pose; var tg = poseFor(f); if (!f.pose) f.pose = Object.assign({}, tg); var k = f.st === "punch" || f.st === "kick" || f.st === "upper" ? 0.55 : 0.28; for (var j in tg) f.pose[j] += (tg[j] - f.pose[j]) * k; return f.pose; }
  var UA = 27, FA = 25, TH = 32, SH = 32, TORSO = 56;
  function seg(x, y, a, len) { return [x + Math.sin(a) * len, y + Math.cos(a) * len]; }
  function drawLimb(x, y, a1, a2, l1, l2, wd, col, ink, end) {
    var j = seg(x, y, a1, l1), e = seg(j[0], j[1], a1 + a2, l2);
    cx.lineCap = "round"; cx.lineJoin = "round";
    cx.strokeStyle = ink; cx.lineWidth = wd + 5; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(j[0], j[1]); cx.lineTo(e[0], e[1]); cx.stroke();
    cx.strokeStyle = col; cx.lineWidth = wd; cx.stroke();
    cx.strokeStyle = "rgba(255,255,255,.18)"; cx.lineWidth = wd * .3; cx.beginPath(); cx.moveTo(x - 2, y); cx.lineTo(j[0] - 2, j[1]); cx.stroke();
    if (end === "fist") { cx.fillStyle = SKIN_C; cx.strokeStyle = ink; cx.lineWidth = 2.5; cx.beginPath(); cx.arc(e[0], e[1], 7.5, 0, 7); cx.fill(); cx.stroke(); }
    if (end === "shoe") { cx.save(); cx.translate(e[0], e[1]); cx.rotate(-(a1 + a2) + 0.0); cx.fillStyle = "#0b0b0d"; cx.beginPath(); cx.ellipse(6, 3, 13, 6, 0, 0, 7); cx.fill(); cx.restore(); }
    return e;
  }
  var SKIN_C = "#a8a8a8";
  function drawBody(f, x, y, ghost) {
    var d = f.def, s = f.st, tt = performance.now() / 1000, ink = "#141414", p = blend(f, ghost);
    cx.save(); cx.translate(x, y); cx.scale(f.face, 1);
    if (s === "ko" && f.y >= GROUND) { cx.translate(-6, -16); cx.rotate(-1.42); }
    if (s === "grabbed") cx.rotate(Math.sin(tt * 16) * 0.6);
    // foot planting: hip height = lowest foot
    var fb = seg(0, 0, p.hb, TH), fb2 = seg(fb[0], fb[1], p.hb + p.kb, SH), ff = seg(0, 0, p.hf, TH), ff2 = seg(ff[0], ff[1], p.hf + p.kf, SH);
    var hipY = -Math.max(fb2[1], ff2[1]) - 6, hip = [0, hipY];
    var sh = [Math.sin(p.lean) * TORSO, hipY - Math.cos(p.lean) * TORSO];
    var legCol = shade(d.suit, -18), suitDark = shade(d.suit, -28);
    // back limbs
    drawLimb(hip[0] - 5, hip[1], p.hb, p.kb, TH, SH, 12, suitDark, ink, "shoe");
    drawLimb(sh[0] - 9, sh[1] + 6, p.sb, p.eb, UA, FA, 10, suitDark, ink, "fist");
    // torso with shading
    cx.save(); cx.translate(hip[0], hip[1]); cx.rotate(p.lean);
    var tg = cx.createLinearGradient(-26, -TORSO, 26, 0); tg.addColorStop(0, shade(d.suit, 26)); tg.addColorStop(.55, d.suit); tg.addColorStop(1, shade(d.suit, -24));
    cx.fillStyle = tg; cx.strokeStyle = ink; cx.lineWidth = 3;
    cx.beginPath(); cx.moveTo(-17, 6); cx.lineTo(-25, -TORSO + 10); cx.quadraticCurveTo(-26, -TORSO - 4, -12, -TORSO - 4); cx.lineTo(12, -TORSO - 4); cx.quadraticCurveTo(26, -TORSO - 4, 25, -TORSO + 10); cx.lineTo(17, 6); cx.closePath(); cx.fill(); cx.stroke();
    if (f.awake > 0 || s === "charge") { cx.strokeStyle = d.aura; cx.globalAlpha = .7; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(-25, -TORSO + 10); cx.lineTo(-17, 6); cx.stroke(); cx.globalAlpha = 1; }
    var tY = -TORSO - 2;
    if (d.acc === "hood") { cx.fillStyle = shade(d.suit, 14); cx.beginPath(); cx.ellipse(0, tY - 2, 30, 14, 0, Math.PI, 0); cx.fill(); }
    if (!d.animal || d.tie) { cx.fillStyle = d.id === "general" ? shade(d.suit, 10) : "#f2f2f2"; cx.beginPath(); cx.moveTo(-9, tY + 2); cx.lineTo(0, tY + 24); cx.lineTo(9, tY + 2); cx.fill(); }
    if (d.tie) { cx.fillStyle = d.tie; cx.beginPath(); cx.moveTo(-4, tY + 6); cx.lineTo(4, tY + 6); cx.lineTo(6, tY + 38); cx.lineTo(0, tY + 46); cx.lineTo(-6, tY + 38); cx.fill(); }
    if (d.acc === "pin") { cx.fillStyle = d.flag[0]; cx.fillRect(12, tY + 14, 9, 6); cx.fillStyle = d.flag[2]; cx.fillRect(12, tY + 14, 4, 3); }
    if (d.acc === "chain") { cx.strokeStyle = d.trim; cx.lineWidth = 3; cx.beginPath(); cx.arc(0, tY + 6, 16, .3, Math.PI - .3); cx.stroke(); cx.fillStyle = d.trim; cx.beginPath(); cx.arc(0, tY + 24, 5, 0, 7); cx.fill(); }
    if (d.id === "general") { cx.fillStyle = d.trim; for (var m = 0; m < 3; m++) cx.fillRect(-20 + m * 7, tY + 16, 5, 8); cx.fillRect(-26, tY, 14, 4); cx.fillRect(12, tY, 14, 4); }
    if (d.logo) { cx.fillStyle = d.trim; cx.beginPath(); cx.arc(0, tY + 26, 10, 0, 7); cx.fill(); cx.fillStyle = "#141414"; cx.font = "900 12px Orbitron, sans-serif"; cx.textAlign = "center"; cx.fillText(d.logo, 0, tY + 30); }
    cx.strokeStyle = "rgba(0,0,0,.35)"; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(-18, -8); cx.lineTo(18, -8); cx.stroke();
    cx.restore();
    // head (tilted with the body)
    var hi = headImg(d, f.awake > 0), hs = 64;
    cx.save(); cx.translate(sh[0] + 2, sh[1] + 4); cx.rotate(p.lean * 0.6 + p.tilt);
    if (hi.complete && hi.naturalWidth) cx.drawImage(hi, -hs / 2, -hs * 1.12, hs, hs * 1.19);
    if (f.awake > 0 && !ghost) { cx.save(); cx.globalCompositeOperation = "lighter"; cx.fillStyle = d.aura; cx.globalAlpha = .55 + Math.sin(tt * 12) * .25; cx.beginPath(); cx.arc(-9, -hs * .66, 6, 0, 7); cx.arc(10, -hs * .66, 6, 0, 7); cx.fill(); cx.restore(); }
    if (d.acc === "cap") { cx.fillStyle = d.suit; cx.strokeStyle = ink; cx.lineWidth = 3; cx.beginPath(); cx.ellipse(0, -hs * 1.0, 30, 12, 0, Math.PI, 0); cx.fill(); cx.stroke(); cx.fillRect(2, -hs * 1.02, 34, 6); cx.fillStyle = d.trim; cx.beginPath(); cx.arc(0, -hs * 1.07, 5, 0, 7); cx.fill(); }
    if (d.acc === "hood") { cx.strokeStyle = shade(d.suit, 14); cx.lineWidth = 9; cx.beginPath(); cx.arc(0, -hs * .55, 34, Math.PI * .95, Math.PI * 2.05); cx.stroke(); cx.fillStyle = d.trim; cx.fillRect(-22, -hs * .44, 44, 9); }
    if (d.acc === "beanie") { cx.fillStyle = d.trim; cx.strokeStyle = ink; cx.lineWidth = 3; cx.beginPath(); cx.ellipse(0, -hs * .95, 27, 18, 0, Math.PI, 0); cx.fill(); cx.stroke(); cx.fillStyle = shade(d.trim, -30); cx.fillRect(-28, -hs * .98, 56, 9); cx.fillStyle = "#fff"; cx.beginPath(); cx.arc(0, -hs * 1.26, 6, 0, 7); cx.fill(); }
    if (d.boss) { cx.save(); cx.strokeStyle = "#ff2a3c"; cx.globalAlpha = .6; cx.lineWidth = 2; cx.beginPath(); cx.arc(0, -hs * .55, 42 + Math.sin(tt * 6) * 3, 0, 7); cx.stroke(); cx.restore(); }
    cx.restore();
    // front limbs
    drawLimb(hip[0] + 5, hip[1], p.hf, p.kf, TH, SH, 12, legCol, ink, "shoe");
    var hand = drawLimb(sh[0] + 9, sh[1] + 6, p.sf, p.ef, UA, FA, 10, d.suit, ink, "fist");
    if ((s === "blast" || s === "beam" || s === "charge" || s === "special" || s === "ult" || (s === "upper" && f.tm <= 16)) && !ghost) {
      var hx = s === "charge" ? 0 : hand[0], hy = s === "charge" ? hipY - 6 : hand[1], rad = s === "beam" ? 34 : 22;
      cx.save(); cx.globalCompositeOperation = "lighter"; var gr = cx.createRadialGradient(hx, hy, 1, hx, hy, rad); gr.addColorStop(0, "#fff"); gr.addColorStop(.4, d.aura); gr.addColorStop(1, "rgba(0,0,0,0)"); cx.fillStyle = gr; cx.beginPath(); cx.arc(hx, hy, rad, 0, 7); cx.fill(); cx.restore();
    }
    if ((s === "punch" && f.tm <= 8 || s === "kick" && f.tm <= 11) && !ghost) { cx.save(); cx.strokeStyle = "rgba(255,255,255,.5)"; cx.lineWidth = 2; for (var q = 0; q < 3; q++) { cx.beginPath(); cx.moveTo(10, hipY - 40 + q * 14 + (s === "kick" ? 20 : -10)); cx.lineTo(70, hipY - 44 + q * 14 + (s === "kick" ? 20 : -10)); cx.stroke(); } cx.restore(); }
    if (!ghost) { f.handX = x + f.face * hand[0]; f.handY = y + hand[1]; }
    cx.restore();
  }
  function drawBeam(f) {
    var b = f.beam, d = f.def, sx = f.handX || f.x + f.face * 62, sy = f.handY || f.y - 112, tt = performance.now() / 50;
    cx.save(); cx.globalCompositeOperation = "lighter";
    if (b.t < 32) { var r = 6 + b.t * .9; var g = cx.createRadialGradient(sx, sy, 1, sx, sy, r * 2); g.addColorStop(0, "#fff"); g.addColorStop(.35, d.aura2); g.addColorStop(.7, d.aura); g.addColorStop(1, "rgba(0,0,0,0)"); cx.fillStyle = g; cx.beginPath(); cx.arc(sx, sy, r * 2, 0, 7); cx.fill(); if (b.t % 2 === 0) spark(sx + (Math.random() - .5) * 160, sy + (Math.random() - .5) * 160, d.aura, 1, 0.1, 18, 2); }
    else if (b.t < 88) {
      var o = f === P ? E : P, endX = f.face > 0 ? W + 20 : -20;
      if (b.clash) endX = (f.x + o.x) / 2;
      var thick = 34 + Math.sin(tt) * 6 + (f.awake > 0 ? 14 : 0), fade = b.t > 80 ? (88 - b.t) / 8 : 1;
      [[thick * 1.9, d.aura, .25], [thick * 1.2, d.aura, .55], [thick * .7, d.aura2, .8], [thick * .32, "#ffffff", 1]].forEach(function (L) {
        cx.globalAlpha = L[2] * fade; cx.fillStyle = L[1]; cx.beginPath();
        var hw = L[0] / 2; cx.moveTo(sx, sy - hw * .6);
        for (var k = 0; k <= 12; k++) { var px = sx + (endX - sx) * k / 12; cx.lineTo(px, sy - hw + Math.sin(tt + k) * 3); }
        for (var k2 = 12; k2 >= 0; k2--) { var px2 = sx + (endX - sx) * k2 / 12; cx.lineTo(px2, sy + hw + Math.cos(tt + k2) * 3); }
        cx.lineTo(sx, sy + hw * .6); cx.closePath(); cx.fill();
        cx.beginPath(); cx.arc(sx, sy, hw * 1.05, 0, 7); cx.fill();
      });
      if (b.clash) { var cg = cx.createRadialGradient(endX, sy, 2, endX, sy, 70); cg.addColorStop(0, "#fff"); cg.addColorStop(1, "rgba(255,255,255,0)"); cx.globalAlpha = 1; cx.fillStyle = cg; cx.beginPath(); cx.arc(endX, sy, 70 + Math.sin(tt * 2) * 10, 0, 7); cx.fill(); }
    }
    cx.restore();
  }
  function rr(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
  function shade(hex, amt) { var n = parseInt(hex.slice(1), 16), r = Math.max(0, Math.min(255, (n >> 16) + amt)), g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt)), b = Math.max(0, Math.min(255, (n & 255) + amt)); return "rgb(" + r + "," + g + "," + b + ")"; }
  function drawShots() {
    cx.save(); cx.globalCompositeOperation = "lighter";
    // smoke + markers first (normal blending)
    cx.globalCompositeOperation = "source-over";
    parts.forEach(function (p) { var a = p.life / p.max;
      if (p.kind === "smoke") { cx.globalAlpha = a * .55; cx.fillStyle = "#6c7078"; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.fill(); }
      if (p.kind === "dust") { cx.globalAlpha = a * .5; cx.fillStyle = "#8f8a80"; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.fill(); }
      if (p.kind === "rock") { cx.globalAlpha = Math.min(1, a * 2); cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillStyle = "#3a3d44"; cx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * .8); cx.restore(); }
      if (p.kind === "marker") { cx.globalAlpha = .4 + .6 * (Math.floor(p.life / 3) % 2); cx.strokeStyle = p.col; cx.lineWidth = 3; cx.beginPath(); cx.ellipse(p.x, p.y, 34, 8, 0, 0, 7); cx.stroke(); cx.beginPath(); cx.moveTo(p.x, p.y - 30); cx.lineTo(p.x, p.y - 8); cx.stroke(); } });
    shots.forEach(function (s) {
      if (s.kind === "bomb") { cx.globalAlpha = 1; cx.fillStyle = "#2a2d33"; cx.beginPath(); cx.ellipse(s.x, s.y, 8, 14, 0, 0, 7); cx.fill(); cx.fillStyle = "#ff4d5e"; cx.fillRect(s.x - 8, s.y - 20, 16, 4); }
      if (s.kind === "coin") { cx.globalAlpha = 1; cx.fillStyle = "#e0a723"; cx.beginPath(); cx.ellipse(s.x, s.y, s.r * Math.abs(Math.cos(s.life / 4)) + 2, s.r, 0, 0, 7); cx.fill(); cx.fillStyle = "#fff3b0"; cx.font = "700 11px JetBrains Mono, monospace"; cx.textAlign = "center"; cx.fillText("$", s.x, s.y + 4); }
    });
    drones.forEach(function (d) { cx.globalAlpha = 1; cx.fillStyle = "#15161a"; cx.strokeStyle = "#ff2a3c"; cx.lineWidth = 2; cx.beginPath(); cx.arc(d.x, d.y, 11, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = "#ff2a3c"; cx.beginPath(); cx.arc(d.x, d.y, 4, 0, 7); cx.fill(); cx.strokeStyle = "#8a909a"; cx.beginPath(); cx.moveTo(d.x - 18, d.y - 10); cx.lineTo(d.x + 18, d.y - 10); cx.stroke(); });
    cx.globalAlpha = 1; cx.globalCompositeOperation = "lighter";
    drones.forEach(function (d) { if (!d.laser) return; cx.strokeStyle = "#ff2a3c"; cx.lineWidth = 6 * d.laser.t / 10; cx.beginPath(); cx.moveTo(d.x, d.y); cx.lineTo(d.laser.x2, d.laser.y2); cx.stroke(); cx.strokeStyle = "#fff"; cx.lineWidth = 2; cx.stroke(); });
    shots.forEach(function (s) {
      if (s.kind === "laser") { cx.strokeStyle = s.col; cx.lineWidth = 7; cx.beginPath(); cx.moveTo(s.x - s.vx * 3, s.y); cx.lineTo(s.x, s.y); cx.stroke(); cx.strokeStyle = "#fff"; cx.lineWidth = 2; cx.stroke(); }
      if (s.kind === "hat") { cx.save(); cx.globalCompositeOperation = "source-over"; cx.translate(s.x, s.y); cx.rotate(s.spin || 0); cx.fillStyle = s.col; cx.strokeStyle = "#141414"; cx.lineWidth = 3; cx.beginPath(); cx.ellipse(0, 0, 20, 12, 0, Math.PI, 0); cx.fill(); cx.stroke(); cx.fillStyle = "#c2557a"; cx.fillRect(-21, -2, 42, 7); cx.fillStyle = "#fff"; cx.beginPath(); cx.arc(0, -14, 5, 0, 7); cx.fill(); cx.restore(); }
    });
    [P, E].forEach(function (f) { if (!f.tongue) return; var o = f.tongue.o, tk = f.tongue.t, k = tk < 12 ? tk / 12 : 1 - (tk - 12) / 10, sx = f.x + f.face * 20, sy = f.y - 118, ex = sx + (o.x - sx) * k, ey = sy + ((o.y - 100) - sy) * k;
      cx.save(); cx.globalCompositeOperation = "source-over"; cx.strokeStyle = "#141414"; cx.lineWidth = 11; cx.lineCap = "round"; cx.beginPath(); cx.moveTo(sx, sy); cx.lineTo(ex, ey); cx.stroke(); cx.strokeStyle = "#ff7aa8"; cx.lineWidth = 7; cx.stroke(); cx.fillStyle = "#ff7aa8"; cx.beginPath(); cx.arc(ex, ey, 9, 0, 7); cx.fill(); cx.restore(); });
    shots.forEach(function (s) { if (s.kind === "bomb" || s.kind === "coin" || s.kind === "laser" || s.kind === "hat") return;
      if (s.kind === "wave") { var wg = cx.createLinearGradient(s.x, s.y - s.r * 2, s.x, s.y + 30); wg.addColorStop(0, "rgba(0,0,0,0)"); wg.addColorStop(.6, s.col); wg.addColorStop(1, "#fff"); cx.fillStyle = wg; cx.beginPath(); cx.ellipse(s.x, s.y + 20, 26, s.r * 1.6, 0, 0, 7); cx.fill(); return; }
      var g = cx.createRadialGradient(s.x, s.y, 1, s.x, s.y, s.r * 2.2); g.addColorStop(0, "#fff"); g.addColorStop(.35, s.col2); g.addColorStop(.7, s.col); g.addColorStop(1, "rgba(0,0,0,0)"); cx.fillStyle = g; cx.beginPath(); cx.arc(s.x, s.y, s.r * 2.2, 0, 7); cx.fill(); });
    parts.forEach(function (p) {
      var a = p.life / p.max; cx.globalAlpha = a;
      if (p.kind === "spark") { cx.fillStyle = p.col; cx.beginPath(); cx.arc(p.x, p.y, p.size * (0.4 + a * .6), 0, 7); cx.fill(); }
      else if (p.kind === "ring") { cx.strokeStyle = p.col; cx.lineWidth = 4 * a; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.stroke(); }
      else if (p.kind === "txt") { cx.globalCompositeOperation = "source-over"; cx.font = "900 " + p.size + "px Orbitron, Space Grotesk, sans-serif"; cx.textAlign = "center"; cx.lineWidth = 5; cx.strokeStyle = "#000"; cx.strokeText(p.txt, p.x, p.y); cx.fillStyle = p.col; cx.fillText(p.txt, p.x, p.y); cx.globalCompositeOperation = "lighter"; }
      else if (p.kind === "streak") { cx.strokeStyle = p.col; cx.lineWidth = 3 * a; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x - p.vx * 2.5, p.y - p.vy * 2.5); cx.stroke(); }
      else if (p.kind === "bolt") { cx.strokeStyle = p.col; cx.lineWidth = 2.5; cx.beginPath(); var bx = p.x, by = p.y; cx.moveTo(bx, by); for (var k = 0; k < 6; k++) { bx += (Math.random() - .5) * 30; by += p.len / 6; cx.lineTo(bx, by); } cx.stroke(); }
    });
    cx.restore();
  }
  function drawHud() {
    [[P, 24, 1], [E, W - 24, -1]].forEach(function (q) {
      var f = q[0], x = q[1], dir = q[2], bw = 360, by = 22;
      var x0 = dir > 0 ? x : x - bw;
      cx.fillStyle = "rgba(0,0,0,.55)"; cx.fillRect(x0 - 4, by - 4, bw + 8, 50);
      var hp = f.hp / f.max; cx.fillStyle = "#3a0c12"; cx.fillRect(x0, by, bw, 18);
      var hg = cx.createLinearGradient(x0, 0, x0 + bw, 0); hg.addColorStop(0, hp < .3 ? "#ff4d5e" : "#ffd24a"); hg.addColorStop(1, hp < .3 ? "#ff9aa4" : "#46d17a");
      cx.fillStyle = hg; if (dir > 0) cx.fillRect(x0, by, bw * hp, 18); else cx.fillRect(x0 + bw * (1 - hp), by, bw * hp, 18);
      cx.fillStyle = "#0b2740"; cx.fillRect(x0, by + 24, bw * .62, 8); cx.fillStyle = f.def.aura; if (dir > 0) cx.fillRect(x0, by + 24, bw * .62 * f.ki / 100, 8); else cx.fillRect(x0 + bw * .62 * (1 - f.ki / 100) + bw * .38, by + 24, bw * .62 * f.ki / 100, 8);
      cx.fillStyle = "#2a1a00"; var px = dir > 0 ? x0 + bw * .66 : x0; cx.fillRect(px, by + 24, bw * .34, 8); cx.fillStyle = f.pw >= 100 ? (Math.floor(performance.now() / 150) % 2 ? "#fff" : "#ffd24a") : "#ffb938"; cx.fillRect(dir > 0 ? px : px + bw * .34 * (1 - f.pw / 100), by + 24, bw * .34 * f.pw / 100, 8);
      cx.font = "700 15px Orbitron, Space Grotesk, sans-serif"; cx.fillStyle = "#fff"; cx.textAlign = dir > 0 ? "left" : "right";
      cx.fillText(NP.pick(f.def.name).toUpperCase(), dir > 0 ? x0 : x0 + bw, by + 56);
      cx.font = "11px JetBrains Mono, monospace"; cx.fillStyle = "#9aa1ad"; cx.fillText(NP.pick(f.def.land), dir > 0 ? x0 : x0 + bw, by + 72);
      if (f.hits >= 2 && f.hitsT > 0) { cx.save(); cx.globalAlpha = Math.min(1, f.hitsT / 20); cx.font = "900 34px Orbitron, sans-serif"; cx.textAlign = dir > 0 ? "left" : "right"; cx.lineWidth = 6; cx.strokeStyle = "#000"; var ht = f.hits + " " + t("cl.hits"); cx.strokeText(ht, dir > 0 ? x0 : x0 + bw, by + 120); cx.fillStyle = "#ffd24a"; cx.fillText(ht, dir > 0 ? x0 : x0 + bw, by + 120); cx.restore(); }
      if (f.sigCd > 0 || f.ki < 35) { cx.fillStyle = "rgba(255,255,255,.25)"; } else cx.fillStyle = f.def.aura;
      cx.font = "700 10px JetBrains Mono, monospace"; cx.textAlign = dir > 0 ? "left" : "right"; cx.fillText("E · " + NP.pick(f.def.sig).toUpperCase(), dir > 0 ? x0 : x0 + bw, by + 86);
      if (f.awake > 0) { cx.fillStyle = f.ki >= 80 ? (Math.floor(performance.now() / 160) % 2 ? "#fff" : "#ffd24a") : "rgba(255,255,255,.3)"; cx.fillText("O · " + t("cl.ultimate"), dir > 0 ? x0 : x0 + bw, by + 100); }
      cx.fillStyle = "rgba(255,255,255,.14)"; cx.fillRect(x0, by + 19, bw, 3); cx.fillStyle = f.guard < 35 ? "#ff4d5e" : "#9bd8ff"; cx.fillRect(dir > 0 ? x0 : x0 + bw * (1 - f.guard / 100), by + 19, bw * Math.max(0, f.guard) / 100, 3);
      for (var w = 0; w < 2; w++) { cx.fillStyle = w < f.wins ? "#ffd24a" : "#333"; cx.beginPath(); cx.arc((dir > 0 ? x0 + bw - 10 - w * 18 : x0 + 10 + w * 18), by + 54, 6, 0, 7); cx.fill(); }
    });
    cx.textAlign = "center"; cx.font = "700 34px Orbitron, Space Grotesk, sans-serif"; cx.fillStyle = timer <= 10 ? "#ff4d5e" : "#fff"; cx.fillText(String(Math.max(0, timer)), W / 2, 52);
    if (banner) {
      var bt = banner.t, sc = Math.min(1, bt / 8), al = banner.small ? Math.max(0, 1 - bt / 80) : 1;
      cx.save(); cx.globalAlpha = al; cx.translate(W / 2, H / 2 - 30); cx.scale(sc * (banner.small ? .6 : 1), sc * (banner.small ? .6 : 1));
      cx.font = "900 92px Orbitron, Space Grotesk, sans-serif"; cx.lineWidth = 10; cx.strokeStyle = "#000"; cx.strokeText(banner.txt, 0, 0);
      var g = cx.createLinearGradient(0, -70, 0, 10); g.addColorStop(0, "#fff6c4"); g.addColorStop(.6, "#ffb938"); g.addColorStop(1, "#ff4d5e"); cx.fillStyle = g; cx.fillText(banner.txt, 0, 0);
      if (banner.sub) { cx.font = "700 26px Space Grotesk, sans-serif"; cx.fillStyle = "#fff"; cx.fillText(banner.sub, 0, 50); }
      cx.restore();
    }
    if (paused) { cx.fillStyle = "rgba(0,0,0,.6)"; cx.fillRect(0, 0, W, H); cx.fillStyle = "#fff"; cx.font = "700 48px Orbitron, sans-serif"; cx.fillText(t("cl.paused"), W / 2, H / 2); }
  }
  function render() {
    cx.save();
    if (shakeA > .3 && !NP.reduce) cx.translate((Math.random() - .5) * shakeA, (Math.random() - .5) * shakeA);
    var fy = GROUND - 120; cx.translate(W / 2, fy); cx.scale(cam.z, cam.z); cx.translate(-cam.x, -fy);
    drawBg();
    drawCracks();
    drawLights();
    var order = [P, E].sort(function (a, b) { return (a.st === "beam") - (b.st === "beam"); });
    order.forEach(drawFighter);
    drawShots();
    cx.restore();
    drawWeather();
    bloom();
    if (flash > 0) { cx.fillStyle = "rgba(255,255,255," + Math.max(0, flash) + ")"; cx.fillRect(0, 0, W, H); }
    if (impactF > 0 && !NP.reduce) { cx.save(); cx.globalCompositeOperation = "difference"; cx.fillStyle = "#ffffff"; cx.fillRect(0, 0, W, H); cx.restore(); if (!paused) impactF--; }
    var vg = cx.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .85); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.45)"); cx.fillStyle = vg; cx.fillRect(0, 0, W, H);
    // scanlines (HUD look)
    cx.fillStyle = "rgba(0,0,0,.08)"; for (var y = 0; y < H; y += 3) cx.fillRect(0, y, W, 1);
    drawCut();
    drawHud();
  }
  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (!last) last = now; if (now - last > 30) slow++; else if (slow > 0) slow -= .25; acc += Math.min(100, now - last); last = now;
    while (acc >= 1000 / 60) { step(); acc -= 1000 / 60; }
    render();
  }

  /* ---------------- setup / UI ---------------- */
  function fit() {
    var wrap = cv.parentElement, ww = document.fullscreenElement ? Math.min(innerWidth, innerHeight * .78 * W / H) : wrap.clientWidth, dpr = Math.min(2, window.devicePixelRatio || 1);
    scale = ww / W; cv.style.width = ww + "px"; cv.style.height = (H * scale) + "px";
    cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr); cx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  }
  function start(pDef, eDef, ar, lvl) {
    $("#clSelect").hidden = true; $("#clArena").hidden = false; document.body.classList.add("fighting"); $("#clResult").hidden = true;
    cv = $("#clCanvas"); cx = cv.getContext("2d"); fit();
    arena = ar; round = 1; crowd = [];
    for (var i = 0; i < 46; i++) crowd.push({ x: 8 + i * 21, p: Math.random() * 6, c: ["#8f8f8f", "#a8a8a8", "#6c6c6c", "#4aa3de"][i % 4] });
    P = Fighter(pDef, 250, 1, false); E = Fighter(eDef, 710, -1, true); E.lvl = lvl;
    [pDef, eDef].forEach(function (d) { headImg(d, false); headImg(d, true); });
    resetRound(); running = true; slow = 0; musicStart(); paused = false; last = 0; acc = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    $("#clArena").scrollIntoView({ behavior: NP.reduce ? "auto" : "smooth", block: "center" });
  }
  function finish(won) {
    running = false; musicStop(); cancelAnimationFrame(raf); render();
    var r = $("#clResult"); r.hidden = false; r.textContent = "";
    var h = NP.ib("h3", "th", won ? t("cl.win") : t("cl.lose"), won ? "trophy" : "loop"); r.appendChild(h);
    SFX.play(won ? "win" : "lose");
    var s = NP.LS.get("npcme_clash", { wins: 0, ladder: 0 }); if (won && diff !== "training") { s.wins++; s.lastWin = NP.today(); if (E.def.id === LADDER[Math.min(s.ladder, LADDER.length - 1)]) s.ladder = Math.min(LADDER.length, s.ladder + 1); } NP.LS.set("npcme_clash", s);
    if (won && NP.cards && diff !== "training") { var g = NP.cards.gameXp("clash", NP.cards.state().eq, 20 + (E.lvl || 1) * 5); r.appendChild(NP.ib("p", "tag", g > 0 ? "+" + g + " XP · " + NP.pick(NP.cards.cat(NP.cards.state().eq).name) : t("cd.capped"), "bolt")); }
    if (won && window.confetti && !NP.reduce) window.confetti({ particleCount: 140, spread: 90, origin: { y: .5 }, colors: [P.def.aura, "#ffd24a", "#ffffff"], zIndex: 300 });
    var row = el("div", "row center"); r.appendChild(row);
    var again = NP.ib("button", "btn pri", t("cl.rematch"), "swords"); again.addEventListener("click", function () { start(P.def, E.def, arena, E.lvl); }); row.appendChild(again);
    var back = NP.ib("button", "btn", t("cl.select"), "user"); back.addEventListener("click", showSelect); row.appendChild(back);
    var sh = NP.ib("a", "btn", t("ap.share"), "share"); sh.target = "_blank"; sh.rel = "noopener noreferrer"; sh.href = NP.shareX((won ? "I won" : "I fought") + " an NPC Power Clash as " + P.def.name.en + " vs " + E.def.name.en + ". Wake up."); row.appendChild(sh);
    renderSelect();
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  var LADDER = ["smuggler", "hatdog", "frog", "tycoon", "lasercat", "general", "moondog", "president", "overseer"];
  var pick = { p: "child", e: null, a: 0 };
  function portrait(d) {
    var hs = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="20 0 160 200">' + (d.animal ? animalHead(d.animal, false) : window.npcmeHead(Object.assign({ y: 0, s: 1, wide: 1.1 }, d.face))) + "</svg>";
    return '<span class="clp-bg" style="--a:' + d.aura + ";--s:" + d.suit + '">' + hs + "</span>";
  }
  function renderSelect() {
    var s = NP.LS.get("npcme_clash", { wins: 0, ladder: 0 }), next = LADDER[Math.min(s.ladder, LADDER.length - 1)];
    var g = $("#clRoster"); g.textContent = "";
    var lastFac = null;
    ROSTER.forEach(function (d) {
      var fac = d.faction || "leader"; if (fac !== lastFac) { lastFac = fac; var hdr = el("div", "clfac"); hdr.innerHTML = NP.icon(fac === "rival" ? "coin" : "user"); hdr.appendChild(document.createTextNode(t("cl.fac." + fac))); g.appendChild(hdr); }
      var locked = d.boss && s.ladder < LADDER.length - 1;
      var b = el("button", "clchar" + (pick.p === d.id ? " on" : "") + (locked ? " locked" : "")); b.type = "button"; b.disabled = locked;
      b.innerHTML = portrait(d);
      var tx = el("span", "clinfo"); tx.appendChild(el("b", "", NP.pick(d.name))); tx.appendChild(el("small", "", NP.pick(d.land)));
      tx.appendChild(el("i", "clstat", "HP " + d.hp + " · SPD " + Math.round(d.spd * 10) + " · POW " + Math.round(d.pow * 10)));
      b.appendChild(tx);
      if (locked) b.insertAdjacentHTML("beforeend", '<span class="cllock">' + NP.icon("lock") + "</span>");
      b.addEventListener("click", function () { pick.p = d.id; SFX.play("energy"); renderSelect(); });
      g.appendChild(b);
    });
    var lad = $("#clLadder"); lad.textContent = "";
    LADDER.forEach(function (id, i) { var d = ROSTER.filter(function (r) { return r.id === id; })[0]; var it = el("button", "rung " + (i < s.ladder ? "won" : id === next ? "next" : "locked")); it.type = "button"; it.disabled = i > s.ladder; it.appendChild(el("b", "", String(i + 1))); it.appendChild(el("span", "", NP.pick(d.name))); it.appendChild(el("small", "", NP.pick(d.land))); it.addEventListener("click", function () { pick.e = id; renderSelect(); }); if ((pick.e || next) === id) it.classList.add("sel"); lad.appendChild(it); });
    var ar = $("#clArenas"); ar.textContent = "";
    ARENAS.forEach(function (a, i) { var b = el("button", "chip" + (pick.a === i ? " on" : ""), NP.pick(a.name)); b.type = "button"; b.addEventListener("click", function () { pick.a = i; renderSelect(); }); ar.appendChild(b); });
    $("#clWins").textContent = t("cl.wins") + ": " + s.wins;
    var dv = $("#clDiff"); dv.textContent = ""; ["easy", "normal", "hard", "training"].forEach(function (k) { var b = el("button", "chip" + (diff === k ? " on" : ""), t("cl.d." + k)); b.type = "button"; b.addEventListener("click", function () { diff = k; NP.LS.set("npcme_clash_diff", k); renderSelect(); }); dv.appendChild(b); });
  }
  function showSelect() { musicStop(); document.body.classList.remove("fighting"); running = false; cancelAnimationFrame(raf); $("#clSelect").hidden = false; $("#clArena").hidden = true; renderSelect(); }

  /* touch pad */
  function bindPad() {
    $$("#clPad [data-k]").forEach(function (b) {
      var k = b.getAttribute("data-k");
      function down(e) { e.preventDefault(); if (!keys[k]) pressed[k] = true; keys[k] = true; b.classList.add("on"); }
      function up(e) { e.preventDefault(); keys[k] = false; b.classList.remove("on"); }
      b.addEventListener("pointerdown", down); b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("pointerleave", up);
    });
  }

  function init() {
    if (!$("#clSelect")) return;
    diff = NP.LS.get("npcme_clash_diff", "normal"); if (["easy", "normal", "hard", "training"].indexOf(diff) === -1) diff = "normal";
    addEventListener("keydown", function (e) { if (MAP[e.code] === "pause" && running) { paused = !paused; return; } kd(e); });
    addEventListener("keyup", ku);
    addEventListener("blur", function () { keys = {}; if (running) paused = true; });
    addEventListener("resize", function () { if (cv) fit(); });
    $("#clFight").addEventListener("click", function () {
      var s = NP.LS.get("npcme_clash", { wins: 0, ladder: 0 }), eid = pick.e || LADDER[Math.min(s.ladder, LADDER.length - 1)];
      if (eid === pick.p) eid = ROSTER.filter(function (r) { return r.id !== pick.p && !r.boss; })[0].id;
      var lvl = 1 + LADDER.indexOf(eid) * 0.28; if (lvl < 1) lvl = 1; lvl *= { easy: 0.6, normal: 1, hard: 1.5, training: 1 }[diff] || 1; lvl = Math.min(3.5, lvl);
      start(ROSTER.filter(function (r) { return r.id === pick.p; })[0], ROSTER.filter(function (r) { return r.id === eid; })[0], ARENAS[pick.a], lvl);
    });
    $("#clQuit").addEventListener("click", showSelect);
    var fs = $("#clFull"), arenaEl = $("#clArena");
    if (!arenaEl.requestFullscreen) fs.hidden = true;
    fs.addEventListener("click", function () { if (document.fullscreenElement) document.exitFullscreen(); else arenaEl.requestFullscreen().catch(function () {}); });
    document.addEventListener("fullscreenchange", function () { setTimeout(function () { if (cv) fit(); }, 60); });
    $("#clPause").addEventListener("click", function () { paused = !paused; });
    bindPad();
    NP.onLang(function () { if (!running) renderSelect(); });
    renderSelect();
    window.NPCME_CLASH = { roster: ROSTER, state: function () { return { P: P, E: E, phase: phase, round: round, running: running, shots: shots.length, drones: drones.length, strikes: strikes.length, cut: !!cut }; }, act: function (a) { if (P && E) act(P, E, a); }, keys: keys, press: function (a) { pressed[a] = true; } };
  }
  NP.onLang(function () {}); init();
  NP.init();
})();
