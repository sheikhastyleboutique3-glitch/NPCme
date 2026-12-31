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
    { id: "child", face: { awake: true, child: true }, suit: "#1f6fd1", trim: "#7df9ff", aura: "#7df9ff", aura2: "#ffffff", hp: 100, spd: 1.05, pow: 1, acc: "none",
      name: { en: "NPCme", ar: "NPCme" }, land: { en: "The Crowd", ar: "الحشد" }, sp: { en: "Awakening Wave", ar: "موجة الصحوة" }, flag: ["#1f6fd1", "#7df9ff", "#ffffff"] },
    { id: "president", face: { awake: false, child: false }, suit: "#1d2a4a", trim: "#d0d5df", tie: "#c8102e", aura: "#ffd24a", aura2: "#fff3b0", hp: 105, spd: 0.95, pow: 1.1, acc: "pin",
      name: { en: "The President", ar: "الرئيس" }, land: { en: "Republic of Defaultia", ar: "جمهورية الافتراضية" }, sp: { en: "Executive Order Beam", ar: "شعاع الأمر التنفيذي" }, flag: ["#c8102e", "#ffffff", "#1d2a4a"] },
    { id: "general", face: { awake: false, child: false }, suit: "#4b5a2e", trim: "#d4b04a", aura: "#46d17a", aura2: "#c9ffd9", hp: 120, spd: 0.85, pow: 1.15, acc: "cap",
      name: { en: "The General", ar: "الجنرال" }, land: { en: "Loopistan", ar: "لوبستان" }, sp: { en: "Parade Cannon", ar: "مدفع الاستعراض" }, flag: ["#4b5a2e", "#d4b04a", "#1a1a1a"] },
    { id: "tycoon", face: { agent: true }, suit: "#f2efe6", trim: "#ffb938", tie: "#ffb938", aura: "#b66dff", aura2: "#f1dcff", hp: 95, spd: 1.1, pow: 1.05, acc: "chain",
      name: { en: "The Tycoon", ar: "الملياردير" }, land: { en: "Glitchland", ar: "بلاد الخلل" }, sp: { en: "Market Crash", ar: "انهيار السوق" }, flag: ["#b66dff", "#ffb938", "#0b0b0d"] },
    { id: "smuggler", face: { awake: false, child: false }, suit: "#17181c", trim: "#ff4d5e", aura: "#ff4d5e", aura2: "#ffd0d5", hp: 88, spd: 1.25, pow: 0.95, acc: "hood",
      name: { en: "The Smuggler", ar: "المهرّب" }, land: { en: "Free Port Nullzone", ar: "الميناء الحر نلزون" }, sp: { en: "Contraband Barrage", ar: "وابل التهريب" }, flag: ["#17181c", "#ff4d5e", "#5c626c"] },
    { id: "overseer", face: { agent: true }, suit: "#15161a", trim: "#8a1020", tie: "#8a1020", aura: "#ff2a3c", aura2: "#ffb3b3", hp: 130, spd: 1, pow: 1.2, acc: "earpiece", boss: true,
      name: { en: "The Overseer", ar: "المراقب الأعلى" }, land: { en: "The Script", ar: "النص" }, sp: { en: "System Override", ar: "تجاوز النظام" }, flag: ["#15161a", "#ff2a3c", "#5a0a10"] }
  ];
  var ARENAS = [
    { id: "summit", name: { en: "Summit Hall", ar: "قاعة القمة" }, sky: ["#0b1430", "#1d2f5e", "#3b2a5e"], ground: "#1b1d24", line: "#3a4a7a" },
    { id: "border", name: { en: "The Border", ar: "الحدود" }, sky: ["#2a0f12", "#5e2a1d", "#c46a2a"], ground: "#2a1f17", line: "#7a4a2a" },
    { id: "matrix", name: { en: "The Script Core", ar: "قلب النص" }, sky: ["#020806", "#04140d", "#0a2a1a"], ground: "#06110b", line: "#1f6b3d" }
  ];

  /* ---------------- head sprites from the NPC drawing ---------------- */
  var heads = {};
  function headImg(def, awake) {
    var key = def.id + (awake ? "A" : "");
    if (heads[key]) return heads[key];
    var f = Object.assign({ y: 0, s: 1, wide: 1.1 }, def.face); if (awake && !f.agent) { f.awake = true; }
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="38 18 124 148" width="248" height="296">' + window.npcmeHead(f) + "</svg>";
    var img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); heads[key] = img; return img;
  }

  /* ---------------- input ---------------- */
  var keys = {}, pressed = {};
  var MAP = { KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right", KeyW: "up", ArrowUp: "up", KeyS: "block", ArrowDown: "block", KeyJ: "punch", KeyK: "blast", KeyU: "charge", KeyI: "beam", KeyO: "awaken", ShiftLeft: "dash", ShiftRight: "dash", Escape: "pause", KeyP: "pause" };
  function kd(e) { var a = MAP[e.code]; if (!a || !running) return; if (!keys[a]) pressed[a] = true; keys[a] = true; e.preventDefault(); }
  function ku(e) { var a = MAP[e.code]; if (!a) return; keys[a] = false; }

  /* ---------------- fighter ---------------- */
  function Fighter(def, x, face, ai) {
    return { def: def, x: x, y: GROUND, vx: 0, vy: 0, face: face, hp: def.hp, max: def.hp, ki: 30, pw: 0, st: "idle", tm: 0, cd: 0, combo: 0, comboT: 0,
      awake: 0, ai: ai, aiT: 0, hitT: 0, block: false, beam: null, dashT: 0, after: [], wins: 0, stun: 0 };
  }

  /* ---------------- game state ---------------- */
  var cv, cx, scale = 1, running = false, raf = 0, last = 0, acc = 0;
  var P, E, arena, round = 1, phase = "intro", phaseT = 0, timer = 99, timerAcc = 0;
  var shots = [], parts = [], shakeT = 0, shakeA = 0, hitStop = 0, slowmo = 0, flash = 0, banner = null, crowd = [];
  var onEnd = null, paused = false;

  function resetRound() {
    var pd = P.def, ed = E.def, pw = P.wins, ew = E.wins;
    P = Fighter(pd, 250, 1, false); E = Fighter(ed, 710, -1, true); P.wins = pw; E.wins = ew;
    shots = []; parts = []; timer = 99; phase = "intro"; phaseT = 0; banner = { txt: t("cl.round") + " " + round, sub: "", t: 0 };
    SFX.play("whoosh");
  }

  /* ---------------- effects ---------------- */
  function spark(x, y, col, n, spd, life, size, grav) {
    for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, s = (0.3 + Math.random()) * (spd || 6); parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (grav ? 2 : 0), life: life || 30, max: life || 30, col: col, size: size || 3, g: grav || 0, kind: "spark" }); }
  }
  function ring(x, y, col, r) { parts.push({ x: x, y: y, r: 4, rmax: r || 80, life: 22, max: 22, col: col, kind: "ring" }); }
  function shake(a, tm) { shakeA = Math.max(shakeA, a); shakeT = Math.max(shakeT, tm); }

  /* ---------------- combat ---------------- */
  function mult(f) { return f.def.pow * (f.awake > 0 ? 1.5 : 1); }
  function damage(att, def, dmg, kx, heavy) {
    if (def.hp <= 0) return;
    var blocked = false;
    if (def.block && Math.sign(att.x - def.x) === def.face) { dmg *= 0.2; def.ki = Math.max(0, def.ki - 4); spark(def.x + def.face * 20, def.y - 80, "#9bd8ff", 8, 4, 16, 2); SFX.play("toggle"); blocked = true; }
    def.hp = Math.max(0, def.hp - dmg);
    att.pw = Math.min(100, att.pw + dmg * 0.9); def.pw = Math.min(100, def.pw + dmg * 0.6);
    if (!blocked) {
      def.st = "hit"; def.tm = heavy ? 26 : 14; def.vx = kx; if (heavy) def.vy = -7;
      spark(def.x, def.y - 90, "#fff6c4", heavy ? 26 : 12, heavy ? 9 : 6, heavy ? 30 : 18, heavy ? 4 : 3); ring(def.x, def.y - 90, att.def.aura, heavy ? 120 : 60);
      SFX.play(heavy ? "bigHit" : "hit"); shake(heavy ? 12 : 5, heavy ? 16 : 8); hitStop = heavy ? 7 : 3;
    }
    if (def.hp <= 0) ko(att, def);
  }
  function ko(w, l) {
    phase = "ko"; phaseT = 0; slowmo = 70; flash = 1; shake(18, 30); SFX.play("bigHit"); l.st = "ko"; l.vy = -10; l.vx = -l.face * 7;
    spark(l.x, l.y - 90, w.def.aura, 60, 12, 50, 5); ring(l.x, l.y - 90, "#ffffff", 220);
    w.wins++; banner = { txt: "K.O.", sub: NP.pick(w.def.name), t: 0 };
  }
  function act(f, o, a) {
    if (f.hp <= 0 || phase !== "fight") return;
    var busy = f.st === "punch" || f.st === "blast" || f.st === "beam" || f.st === "hit" || f.st === "awaken" || f.stun > 0;
    if (a === "punch" && !busy) {
      f.combo = f.comboT > 0 ? (f.combo % 3) + 1 : 1; f.comboT = 30; f.st = "punch"; f.tm = f.combo === 3 ? 20 : 14; f.hitDone = false; SFX.play("whoosh");
    } else if (a === "blast" && !busy && f.cd <= 0 && f.ki >= 12) {
      f.ki -= 12; f.cd = 22; f.st = "blast"; f.tm = 16;
      shots.push({ x: f.x + f.face * 50, y: f.y - 96, vx: f.face * (9 + f.def.spd * 2), owner: f, r: 13 + (f.awake > 0 ? 5 : 0), col: f.def.aura, col2: f.def.aura2, dmg: 8 * mult(f), life: 120 });
      SFX.play("energy"); spark(f.x + f.face * 50, f.y - 96, f.def.aura, 8, 4, 14, 3);
    } else if (a === "beam" && !busy && f.ki >= 55 && f.y >= GROUND) {
      f.ki -= 55; f.st = "beam"; f.tm = 95; f.beam = { t: 0 }; SFX.play("shake");
    } else if (a === "awaken" && f.pw >= 100 && f.awake <= 0 && !busy) {
      f.pw = 0; f.awake = 60 * 9; f.st = "awaken"; f.tm = 50; f.ki = 100; flash = 0.7; shake(10, 40); SFX.play("legendary");
      ring(f.x, f.y - 90, f.def.aura, 260); spark(f.x, f.y - 90, f.def.aura, 50, 10, 40, 4);
      banner = { txt: t("cl.awakened"), sub: NP.pick(f.def.name), t: 0, small: true };
    } else if (a === "dash" && !busy && f.dashT <= 0 && f.ki >= 6) {
      f.ki -= 6; f.dashT = 14; var dd = f.ai ? f.face : ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) || f.face; f.vx = dd * 18; SFX.play("whoosh");
    } else if (a === "up" && f.y >= GROUND && !busy) { f.vy = -15; SFX.play("hover"); }
  }

  function updateFighter(f, o) {
    var spd = 4.6 * f.def.spd * (f.awake > 0 ? 1.3 : 1);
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
        else if (ctl.block && f.y >= GROUND) { f.st = "block"; f.block = true; f.vx *= 0.5; }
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
      if (f.st === "beam" && f.beam) {
        f.beam.t++;
        if (f.beam.t === 32) { SFX.play("bigHit"); shake(8, 60); }
        if (f.beam.t > 32 && f.beam.t < 88) {
          if (f.beam.t % 3 === 0) spark(f.x + f.face * 60, f.y - 100, f.def.aura2, 3, 5, 14, 3);
          var ob = o.beam && o.beam.t > 32 && o.beam.t < 88 && o.st === "beam";
          if (ob) { f.beam.clash = true; if (f.beam.t % 4 === 0) { var mx = (f.x + o.x) / 2; spark(mx, f.y - 100, "#ffffff", 6, 9, 20, 4); shake(6, 6); } if (f.beam.t === 87) { var w = f.ki + f.pw >= o.ki + o.pw ? f : o, l = w === f ? o : f; damage(w, l, 22 * mult(w), w.face * 10, true); } }
          else if (Math.sign(o.x - f.x) === f.face && Math.abs(o.y - (f.y - 0)) < 140 && f.beam.t % 4 === 0) damage(f, o, 2.6 * mult(f), f.face * 2, f.beam.t === 84);
        }
      }
      if (f.tm === 0 && f.st !== "ko") { f.st = "idle"; f.beam = null; }
    }
    // physics
    f.vy += 0.8; f.x += f.vx; f.y += f.vy;
    if (f.y >= GROUND) { f.y = GROUND; f.vy = 0; if (f.st === "hit" || f.dashT > 0) f.vx *= 0.82; }
    if (f.st === "hit" && f.y >= GROUND) f.vx *= 0.85;
    f.x = Math.max(40, Math.min(W - 40, f.x));
    if (f.hp > 0 && f.st !== "beam" && f.st !== "hit") f.face = o.x > f.x ? 1 : -1;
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
    if (f.pw >= 100 && Math.random() < .6) { act(f, o, "awaken"); }
    if (oBeam) { if (f.ki >= 55 && Math.random() < .5) act(f, o, "beam"); else if (Math.random() < .55) { act(f, o, "up"); } else inp.block = true; }
    else if (incoming && Math.random() < 0.35 + lvl * 0.12) { if (Math.random() < .5) act(f, o, "up"); else inp.block = true; }
    else if (o.st === "punch" && d < 100 && Math.random() < 0.25 + lvl * 0.1) inp.block = true;
    else if (f.ki >= 55 && d > 160 && Math.random() < 0.22 + lvl * 0.05) act(f, o, "beam");
    else if (d > 260) { if (f.ki < 40 && Math.random() < .5) inp.charge = true; else if (f.ki >= 12 && Math.random() < .55) act(f, o, "blast"); else inp[o.x > f.x ? "right" : "left"] = true; }
    else if (d > 80) { if (Math.random() < .25 && f.ki >= 12) act(f, o, "blast"); else if (Math.random() < .2) act(f, o, "dash"); else inp[o.x > f.x ? "right" : "left"] = true; }
    else { if (Math.random() < 0.7) act(f, o, "punch"); else inp[o.x > f.x ? "left" : "right"] = true; }
    f.aiPlan = inp; f.aiIn = inp;
  }

  /* ---------------- loop ---------------- */
  function step() {
    if (paused) return;
    if (hitStop > 0) { hitStop--; return; }
    if (slowmo > 0) { slowmo--; if (slowmo % 3 !== 0) return; }
    phaseT++;
    if (banner) banner.t++;
    if (phase === "intro") { if (phaseT === 70) { banner = { txt: t("cl.fight"), t: 0 }; SFX.play("tierup"); } if (phaseT > 110) { phase = "fight"; banner = null; } }
    if (phase === "fight") {
      timerAcc++; if (timerAcc >= 60) { timerAcc = 0; timer--; if (timer <= 0) { var w = P.hp >= E.hp ? P : E; ko(w, w === P ? E : P); banner.txt = t("cl.time"); } }
      // player discrete actions
      ["punch", "blast", "beam", "awaken", "dash", "up"].forEach(function (a) { if (pressed[a]) act(P, E, a); });
      think(E, P);
    }
    pressed = {};
    updateFighter(P, E); updateFighter(E, P);
    // bodies push apart (no overlapping)
    var gap = Math.abs(P.x - E.x); if (gap < 52 && Math.abs(P.y - E.y) < 80 && P.hp > 0 && E.hp > 0) { var push = (52 - gap) / 2, sgn = P.x <= E.x ? -1 : 1; P.x = Math.max(40, Math.min(W - 40, P.x + sgn * push)); E.x = Math.max(40, Math.min(W - 40, E.x - sgn * push)); }
    // shots
    shots.forEach(function (s) {
      s.x += s.vx; s.life--; if (s.life % 2 === 0) parts.push({ kind: "spark", x: s.x - s.vx, y: s.y + (Math.random() - .5) * 8, vx: -s.vx * .1, vy: 0, life: 14, max: 14, col: s.col, size: s.r * .5, g: 0 });
      var tgt = s.owner === P ? E : P;
      if (tgt.hp > 0 && Math.abs(tgt.x - s.x) < 34 && s.y > tgt.y - 170 && s.y < tgt.y) { damage(s.owner, tgt, s.dmg, Math.sign(s.vx) * 6, false); s.life = 0; ring(s.x, s.y, s.col, 70); }
    });
    for (var i = 0; i < shots.length; i++) for (var j = i + 1; j < shots.length; j++) { var a = shots[i], b = shots[j]; if (a.owner !== b.owner && Math.abs(a.x - b.x) < a.r + b.r && Math.abs(a.y - b.y) < 30) { a.life = b.life = 0; spark((a.x + b.x) / 2, a.y, "#ffffff", 18, 7, 22, 3); SFX.play("hit"); } }
    shots = shots.filter(function (s) { return s.life > 0 && s.x > -40 && s.x < W + 40; });
    parts.forEach(function (p) { p.life--; if (p.kind === "spark") { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= .96; p.vy *= .96; } if (p.kind === "ring") p.r += (p.rmax - p.r) * .25; });
    parts = parts.filter(function (p) { return p.life > 0; });
    if (parts.length > 700) parts.splice(0, parts.length - 700);
    if (shakeT > 0) shakeT--; else shakeA *= .8;
    if (flash > 0) flash -= 0.04;
    if (phase === "ko" && phaseT > 150) {
      if (P.wins >= 2 || E.wins >= 2) { phase = "over"; finish(P.wins >= 2); }
      else { round++; resetRound(); }
    }
  }

  /* ---------------- render ---------------- */
  function drawBg() {
    var g = cx.createLinearGradient(0, 0, 0, GROUND); arena.sky.forEach(function (c, i) { g.addColorStop(i / (arena.sky.length - 1), c); });
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    var tt = performance.now() / 1000;
    if (arena.id === "matrix") { cx.font = "14px JetBrains Mono, monospace"; for (var c = 0; c < 48; c++) { var y = ((tt * 60 + c * 97) % 520); cx.fillStyle = "rgba(57,255,136," + (0.08 + (c % 5) * .03) + ")"; cx.fillText("NPC01$#"[c % 7], c * 20, y); } }
    // fictional skyline with flags of both fighters
    cx.fillStyle = "rgba(0,0,0,.35)";
    for (var b = 0; b < 16; b++) { var bw = 50 + (b * 37) % 40, bh = 70 + (b * 53) % 130; cx.fillRect(b * 62 - 10, GROUND - 40 - bh, bw, bh + 40); }
    [[P, 120], [E, W - 120]].forEach(function (pf) { var fl = pf[0].def.flag, x = pf[1]; cx.fillStyle = "#777"; cx.fillRect(x, GROUND - 230, 4, 150); var wv = Math.sin(tt * 3) * 4; for (var k = 0; k < 3; k++) { cx.fillStyle = fl[k]; cx.beginPath(); cx.moveTo(x + 4, GROUND - 230 + k * 14); cx.quadraticCurveTo(x + 34, GROUND - 230 + k * 14 + wv, x + 64, GROUND - 230 + k * 14); cx.lineTo(x + 64, GROUND - 216 + k * 14); cx.quadraticCurveTo(x + 34, GROUND - 216 + k * 14 + wv, x + 4, GROUND - 216 + k * 14); cx.fill(); } });
    // crowd of tiny NPCs
    crowd.forEach(function (n) { var by = Math.sin(tt * 4 + n.p) * (phase === "ko" ? 5 : 2); cx.fillStyle = n.c; cx.beginPath(); cx.ellipse(n.x, GROUND - 22 + by, 7, 9, 0, 0, 7); cx.fill(); cx.fillRect(n.x - 8, GROUND - 14 + by, 16, 16); });
    cx.fillStyle = arena.ground; cx.fillRect(0, GROUND, W, H - GROUND);
    cx.strokeStyle = arena.line; cx.lineWidth = 1; cx.globalAlpha = .6;
    for (var i = -10; i <= 10; i++) { cx.beginPath(); cx.moveTo(W / 2 + i * 40, GROUND); cx.lineTo(W / 2 + i * 140, H); cx.stroke(); }
    for (var r = 0; r < 5; r++) { var yy = GROUND + r * r * 4 + r * 6; cx.beginPath(); cx.moveTo(0, yy); cx.lineTo(W, yy); cx.stroke(); }
    cx.globalAlpha = 1;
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
    // shadow
    cx.fillStyle = "rgba(0,0,0,.45)"; cx.beginPath(); cx.ellipse(f.x, GROUND + 4, 42 * (1 - Math.min(.6, (GROUND - f.y) / 300)), 8, 0, 0, 7); cx.fill();
    drawBody(f, f.x, f.y, false);
    // beam
    if (s === "beam" && f.beam) drawBeam(f);
    if (f.block) { cx.save(); cx.globalAlpha = .45; cx.strokeStyle = "#9bd8ff"; cx.lineWidth = 3; cx.beginPath(); cx.arc(f.x + f.face * 18, f.y - 90, 70, -1.2, 1.2); if (f.face < 0) { cx.beginPath(); cx.arc(f.x + f.face * 18, f.y - 90, 70, Math.PI - 1.2, Math.PI + 1.2); } cx.stroke(); cx.restore(); }
  }
  function limb(x1, y1, x2, y2, w, col) { cx.strokeStyle = col; cx.lineWidth = w; cx.lineCap = "round"; cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.stroke(); }
  function drawBody(f, x, y, ghost) {
    var d = f.def, s = f.st, tt = performance.now() / 1000, bob = s === "idle" ? Math.sin(tt * 4) * 2 : 0, ink = "#141414";
    var walk = s === "walk" ? Math.sin(tt * 14) * 14 : 0, crouch = s === "charge" ? 8 : s === "block" ? 6 : 0;
    cx.save(); cx.translate(x, y); cx.scale(f.face, 1);
    if (s === "ko" && f.y >= GROUND) { cx.translate(-6, -16); cx.rotate(-1.42); }
    if (s === "hit") cx.rotate(-0.15);
    var hipY = -70 + crouch, shY = -128 + bob + crouch;
    // legs
    limb(-8, hipY, -12 - walk * .6, -4, 14, ink); limb(-8, hipY, -12 - walk * .6, -4, 10, shade(d.suit, -18));
    limb(8, hipY, 12 + walk * .6, -4, 14, ink); limb(8, hipY, 12 + walk * .6, -4, 10, shade(d.suit, -18));
    cx.fillStyle = "#0b0b0d"; cx.fillRect(-24 - walk * .6, -8, 20, 8); cx.fillRect(4 + walk * .6, -8, 20, 8);
    // back arm
    var ax = 0, ay = 0;
    if (s === "punch") { var ext = f.tm > (f.combo === 3 ? 12 : 8) ? .4 : 1; ax = 56 * ext; ay = -6; }
    else if (s === "blast") { ax = 52; ay = -10; } else if (s === "beam") { ax = 50; ay = 8; } else if (s === "charge") { ax = 18; ay = 30; } else if (s === "block") { ax = 22; ay = -26; } else { ax = 10 - walk * .4; ay = 44; }
    limb(-10, shY + 10, -14 - (s === "charge" ? 14 : 0), shY + 52, 12, ink); limb(-10, shY + 10, -14 - (s === "charge" ? 14 : 0), shY + 52, 8, d.suit);
    // torso (suit)
    cx.fillStyle = d.suit; cx.strokeStyle = ink; cx.lineWidth = 3;
    rr(-26, shY, 52, hipY - shY + 8, 12); cx.fill(); cx.stroke();
    if (d.acc === "hood") { cx.fillStyle = shade(d.suit, 14); cx.beginPath(); cx.ellipse(0, shY - 6, 34, 20, 0, Math.PI, 0); cx.fill(); }
    // shirt + tie
    cx.fillStyle = d.id === "general" ? shade(d.suit, 10) : "#f2f2f2"; cx.beginPath(); cx.moveTo(-9, shY + 2); cx.lineTo(0, shY + 26); cx.lineTo(9, shY + 2); cx.fill();
    if (d.tie) { cx.fillStyle = d.tie; cx.beginPath(); cx.moveTo(-4, shY + 6); cx.lineTo(4, shY + 6); cx.lineTo(6, shY + 40); cx.lineTo(0, shY + 48); cx.lineTo(-6, shY + 40); cx.fill(); }
    if (d.acc === "pin") { cx.fillStyle = d.flag[0]; cx.fillRect(12, shY + 14, 9, 6); cx.fillStyle = d.flag[2]; cx.fillRect(12, shY + 14, 4, 3); }
    if (d.acc === "chain") { cx.strokeStyle = d.trim; cx.lineWidth = 3; cx.beginPath(); cx.arc(0, shY + 6, 16, .3, Math.PI - .3); cx.stroke(); cx.fillStyle = d.trim; cx.beginPath(); cx.arc(0, shY + 24, 5, 0, 7); cx.fill(); }
    if (d.id === "general") { cx.fillStyle = d.trim; for (var m = 0; m < 3; m++) cx.fillRect(-20 + m * 7, shY + 16, 5, 8); cx.fillRect(-26, shY, 14, 4); cx.fillRect(12, shY, 14, 4); }
    if (d.id === "child") { cx.strokeStyle = d.trim; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(-26, hipY - 6); cx.lineTo(26, hipY - 6); cx.stroke(); }
    // head
    var hi = headImg(d, f.awake > 0), hs = 64;
    if (hi.complete && hi.naturalWidth) cx.drawImage(hi, -hs / 2 + 2, shY - hs * 1.12, hs, hs * 1.19);
    if (f.awake > 0 && !ghost) { cx.save(); cx.globalCompositeOperation = "lighter"; cx.fillStyle = d.aura; cx.globalAlpha = .55 + Math.sin(tt * 12) * .25; cx.beginPath(); cx.arc(-7, shY - 46, 6, 0, 7); cx.arc(12, shY - 46, 6, 0, 7); cx.fill(); cx.restore(); }
    if (d.acc === "cap") { cx.fillStyle = d.suit; cx.strokeStyle = ink; cx.lineWidth = 3; cx.beginPath(); cx.ellipse(2, shY - 64, 30, 12, 0, Math.PI, 0); cx.fill(); cx.stroke(); cx.fillRect(4, shY - 66, 34, 6); cx.fillStyle = d.trim; cx.beginPath(); cx.arc(2, shY - 70, 5, 0, 7); cx.fill(); }
    if (d.acc === "hood") { cx.strokeStyle = shade(d.suit, 14); cx.lineWidth = 9; cx.beginPath(); cx.arc(2, shY - 34, 34, Math.PI * .95, Math.PI * 2.05); cx.stroke(); cx.fillStyle = d.trim; cx.fillRect(-20, shY - 26, 44, 9); }
    if (d.boss) { cx.save(); cx.strokeStyle = "#ff2a3c"; cx.globalAlpha = .6; cx.lineWidth = 2; cx.beginPath(); cx.arc(2, shY - 36, 42 + Math.sin(tt * 6) * 3, 0, 7); cx.stroke(); cx.restore(); }
    // front arm
    limb(10, shY + 10, 10 + ax, shY + 10 + ay, 13, ink); limb(10, shY + 10, 10 + ax, shY + 10 + ay, 9, d.suit);
    cx.fillStyle = "#a8a8a8"; cx.strokeStyle = ink; cx.lineWidth = 2.5; cx.beginPath(); cx.arc(10 + ax, shY + 10 + ay, 7, 0, 7); cx.fill(); cx.stroke();
    if ((s === "blast" || s === "beam" || s === "charge") && !ghost) { cx.save(); cx.globalCompositeOperation = "lighter"; var gr = cx.createRadialGradient(10 + ax, shY + 10 + ay, 1, 10 + ax, shY + 10 + ay, s === "beam" ? 34 : 22); gr.addColorStop(0, "#fff"); gr.addColorStop(.4, d.aura); gr.addColorStop(1, "rgba(0,0,0,0)"); cx.fillStyle = gr; cx.beginPath(); cx.arc(10 + ax, shY + 10 + ay, s === "beam" ? 34 : 22, 0, 7); cx.fill(); cx.restore(); }
    cx.restore();
  }
  function drawBeam(f) {
    var b = f.beam, d = f.def, sx = f.x + f.face * 62, sy = f.y - 112, tt = performance.now() / 50;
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
    shots.forEach(function (s) { var g = cx.createRadialGradient(s.x, s.y, 1, s.x, s.y, s.r * 2.2); g.addColorStop(0, "#fff"); g.addColorStop(.35, s.col2); g.addColorStop(.7, s.col); g.addColorStop(1, "rgba(0,0,0,0)"); cx.fillStyle = g; cx.beginPath(); cx.arc(s.x, s.y, s.r * 2.2, 0, 7); cx.fill(); });
    parts.forEach(function (p) {
      var a = p.life / p.max; cx.globalAlpha = a;
      if (p.kind === "spark") { cx.fillStyle = p.col; cx.beginPath(); cx.arc(p.x, p.y, p.size * (0.4 + a * .6), 0, 7); cx.fill(); }
      else if (p.kind === "ring") { cx.strokeStyle = p.col; cx.lineWidth = 4 * a; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.stroke(); }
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
    drawBg();
    var order = [P, E].sort(function (a, b) { return (a.st === "beam") - (b.st === "beam"); });
    order.forEach(drawFighter);
    drawShots();
    cx.restore();
    if (flash > 0) { cx.fillStyle = "rgba(255,255,255," + Math.max(0, flash) + ")"; cx.fillRect(0, 0, W, H); }
    // scanlines (HUD look)
    cx.fillStyle = "rgba(0,0,0,.08)"; for (var y = 0; y < H; y += 3) cx.fillRect(0, y, W, 1);
    drawHud();
  }
  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (!last) last = now; acc += Math.min(100, now - last); last = now;
    while (acc >= 1000 / 60) { step(); acc -= 1000 / 60; }
    render();
  }

  /* ---------------- setup / UI ---------------- */
  function fit() {
    var wrap = cv.parentElement, ww = wrap.clientWidth, dpr = Math.min(2, window.devicePixelRatio || 1);
    scale = ww / W; cv.style.width = ww + "px"; cv.style.height = (H * scale) + "px";
    cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr); cx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  }
  function start(pDef, eDef, ar, lvl) {
    $("#clSelect").hidden = true; $("#clArena").hidden = false; $("#clResult").hidden = true;
    cv = $("#clCanvas"); cx = cv.getContext("2d"); fit();
    arena = ar; round = 1; crowd = [];
    for (var i = 0; i < 46; i++) crowd.push({ x: 8 + i * 21, p: Math.random() * 6, c: ["#8f8f8f", "#a8a8a8", "#6c6c6c", "#4aa3de"][i % 4] });
    P = Fighter(pDef, 250, 1, false); E = Fighter(eDef, 710, -1, true); E.lvl = lvl;
    [pDef, eDef].forEach(function (d) { headImg(d, false); headImg(d, true); });
    resetRound(); running = true; paused = false; last = 0; acc = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    $("#clArena").scrollIntoView({ behavior: NP.reduce ? "auto" : "smooth", block: "center" });
  }
  function finish(won) {
    running = false; cancelAnimationFrame(raf); render();
    var r = $("#clResult"); r.hidden = false; r.textContent = "";
    var h = NP.ib("h3", "th", won ? t("cl.win") : t("cl.lose"), won ? "trophy" : "loop"); r.appendChild(h);
    SFX.play(won ? "win" : "lose");
    var s = NP.LS.get("npcme_clash", { wins: 0, ladder: 0 }); if (won) { s.wins++; if (E.def.id === LADDER[Math.min(s.ladder, LADDER.length - 1)]) s.ladder = Math.min(LADDER.length, s.ladder + 1); } NP.LS.set("npcme_clash", s);
    if (won && NP.cards) { var g = NP.cards.gameXp("clash", NP.cards.state().eq, 20 + (E.lvl || 1) * 5); r.appendChild(NP.ib("p", "tag", g > 0 ? "+" + g + " XP · " + NP.pick(NP.cards.cat(NP.cards.state().eq).name) : t("cd.capped"), "bolt")); }
    if (won && window.confetti && !NP.reduce) window.confetti({ particleCount: 140, spread: 90, origin: { y: .5 }, colors: [P.def.aura, "#ffd24a", "#ffffff"], zIndex: 300 });
    var row = el("div", "row center"); r.appendChild(row);
    var again = NP.ib("button", "btn pri", t("cl.rematch"), "swords"); again.addEventListener("click", function () { start(P.def, E.def, arena, E.lvl); }); row.appendChild(again);
    var back = NP.ib("button", "btn", t("cl.select"), "user"); back.addEventListener("click", showSelect); row.appendChild(back);
    var sh = NP.ib("a", "btn", t("ap.share"), "x"); sh.target = "_blank"; sh.rel = "noopener noreferrer"; sh.href = NP.shareX((won ? "I won" : "I fought") + " an NPC Power Clash as " + P.def.name.en + " vs " + E.def.name.en + ". Wake up."); row.appendChild(sh);
    renderSelect();
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  var LADDER = ["smuggler", "tycoon", "general", "president", "overseer"];
  var pick = { p: "child", e: null, a: 0 };
  function portrait(d) {
    var hs = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="20 0 160 200">' + window.npcmeHead(Object.assign({ y: 0, s: 1, wide: 1.1 }, d.face)) + "</svg>";
    return '<span class="clp-bg" style="--a:' + d.aura + ";--s:" + d.suit + '">' + hs + "</span>";
  }
  function renderSelect() {
    var s = NP.LS.get("npcme_clash", { wins: 0, ladder: 0 }), next = LADDER[Math.min(s.ladder, LADDER.length - 1)];
    var g = $("#clRoster"); g.textContent = "";
    ROSTER.forEach(function (d) {
      var locked = d.boss && s.ladder < 4;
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
  }
  function showSelect() { running = false; cancelAnimationFrame(raf); $("#clSelect").hidden = false; $("#clArena").hidden = true; renderSelect(); }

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
    addEventListener("keydown", function (e) { if (MAP[e.code] === "pause" && running) { paused = !paused; return; } kd(e); });
    addEventListener("keyup", ku);
    addEventListener("blur", function () { keys = {}; if (running) paused = true; });
    addEventListener("resize", function () { if (cv) fit(); });
    $("#clFight").addEventListener("click", function () {
      var s = NP.LS.get("npcme_clash", { wins: 0, ladder: 0 }), eid = pick.e || LADDER[Math.min(s.ladder, LADDER.length - 1)];
      if (eid === pick.p) eid = ROSTER.filter(function (r) { return r.id !== pick.p && !r.boss; })[0].id;
      var lvl = 1 + LADDER.indexOf(eid) * 0.5; if (lvl < 1) lvl = 1;
      start(ROSTER.filter(function (r) { return r.id === pick.p; })[0], ROSTER.filter(function (r) { return r.id === eid; })[0], ARENAS[pick.a], lvl);
    });
    $("#clQuit").addEventListener("click", showSelect);
    $("#clPause").addEventListener("click", function () { paused = !paused; });
    bindPad();
    NP.onLang(function () { if (!running) renderSelect(); });
    renderSelect();
    window.NPCME_CLASH = { roster: ROSTER, state: function () { return { P: P, E: E, phase: phase, round: round, running: running }; }, act: function (a) { if (P && E) act(P, E, a); }, keys: keys, press: function (a) { pressed[a] = true; } };
  }
  NP.onLang(function () {}); init();
  NP.init();
})();
