/* NPCme sound effects: synthesized live with the Web Audio API (no audio files, nothing downloaded).
   NPCME_SFX.play("click"|"flip"|"rare"|...)   NPCME_SFX.toggle()   NPCME_SFX.on
   The audio context starts on the first user gesture (browser autoplay rules). Preference saved locally. */
(function () {
  var ctx = null, master = null, on = true;
  try { var v = localStorage.getItem("npcme_sfx"); if (v !== null) on = v === "1"; } catch (e) {}
  function ensure() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return ctx; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.32;
    var comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    return ctx;
  }
  ["pointerdown", "keydown", "touchstart"].forEach(function (e) { window.addEventListener(e, function () { if (on) ensure(); }, { passive: true }); });

  function tone(f, t0, dur, type, vol, f2, attack) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + (attack || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  var noiseBuf = null;
  function noise(t0, dur, vol, fFrom, fTo, q, type) {
    if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type || "bandpass"; f.Q.value = q || 1.2;
    f.frequency.setValueAtTime(fFrom, t0); if (fTo) f.frequency.exponentialRampToValueAtTime(fTo, t0 + dur);
    g.gain.setValueAtTime(vol || 0.3, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t0); s.stop(t0 + dur + 0.02);
  }
  function arp(notes, t0, step, type, vol, dur) { notes.forEach(function (n, i) { tone(n, t0 + i * step, dur || 0.22, type || "triangle", vol || 0.22); }); }
  var N = { C4: 261.6, E4: 329.6, G4: 392, A4: 440, C5: 523.3, D5: 587.3, E5: 659.3, G5: 784, A5: 880, C6: 1046.5, E6: 1318.5, G6: 1568 };

  var S = {
    click: function (t) { tone(1200, t, 0.05, "sine", 0.12, 700); },
    hover: function (t) { tone(2400, t, 0.025, "sine", 0.03); },
    toggle: function (t) { tone(660, t, 0.06, "square", 0.06, 990); },
    flip: function (t) { noise(t, 0.18, 0.22, 1200, 5200, 0.8); tone(380, t + 0.02, 0.1, "sine", 0.08, 620); },
    whoosh: function (t) { noise(t, 0.35, 0.18, 300, 3000, 0.7); },
    shake: function (t) { for (var i = 0; i < 5; i++) { noise(t + i * 0.09, 0.08, 0.16, 180, 90, 2, "lowpass"); tone(70, t + i * 0.09, 0.08, "sine", 0.12); } },
    tear: function (t) { noise(t, 0.4, 0.3, 800, 6000, 0.6, "highpass"); },
    common: function (t) { arp([N.E5, N.A5], t, 0.08, "triangle", 0.18); },
    rare: function (t) { arp([N.C5, N.E5, N.G5, N.C6], t, 0.07, "triangle", 0.2, 0.3); },
    epic: function (t) { arp([N.A4, N.C5, N.E5, N.A5, N.C6, N.E6], t, 0.06, "triangle", 0.2, 0.35); noise(t + 0.3, 0.6, 0.06, 6000, 9000, 4, "highpass"); },
    legendary: function (t) { arp([N.C5, N.E5, N.G5, N.C6, N.E6, N.G6], t, 0.07, "sawtooth", 0.1, 0.45); arp([N.C4, N.G4, N.C5], t, 0.0, "sine", 0.18, 1.2); noise(t + 0.35, 0.9, 0.08, 7000, 11000, 3, "highpass"); },
    xp: function (t) { tone(660, t, 0.08, "sine", 0.12, 1320); },
    tierup: function (t) { arp([N.G4, N.C5, N.E5, N.G5], t, 0.09, "square", 0.08, 0.2); arp([N.C6], t + 0.4, 0, "triangle", 0.22, 0.6); },
    correct: function (t) { arp([N.E5, N.A5], t, 0.07, "sine", 0.18, 0.16); },
    wrong: function (t) { tone(180, t, 0.22, "square", 0.08, 120); },
    glitch: function (t) { for (var i = 0; i < 6; i++) tone(300 + Math.random() * 1800, t + i * 0.025, 0.03, "square", 0.05); },
    hit: function (t) { noise(t, 0.16, 0.4, 900, 200, 1, "lowpass"); tone(160, t, 0.18, "sine", 0.3, 50); },
    bigHit: function (t) { noise(t, 0.35, 0.5, 1800, 120, 0.8, "lowpass"); tone(120, t, 0.4, "sawtooth", 0.18, 35); tone(240, t, 0.08, "square", 0.08); },
    heal: function (t) { arp([N.C5, N.E5, N.G5], t, 0.06, "sine", 0.14, 0.25); },
    energy: function (t) { tone(520, t, 0.07, "sine", 0.1, 880); },
    coin: function (t) { tone(1760, t, 0.08, "square", 0.05); tone(2640, t + 0.08, 0.2, "square", 0.04); },
    win: function (t) { arp([N.C5, N.E5, N.G5, N.C6, N.G5, N.C6], t, 0.1, "square", 0.08, 0.22); arp([N.C4, N.G4], t, 0.3, "triangle", 0.18, 0.6); },
    lose: function (t) { arp([N.G4, 370, 349.2, 329.6], t, 0.18, "triangle", 0.18, 0.3); },
    pad0: function (t) { tone(N.E4, t, 0.35, "triangle", 0.25); },
    pad1: function (t) { tone(N.A4, t, 0.35, "triangle", 0.25); },
    pad2: function (t) { tone(N.C5 * 1.0595, t, 0.35, "triangle", 0.25); },
    pad3: function (t) { tone(N.E5, t, 0.35, "triangle", 0.25); }
  };

  /* Continuous tone + static for the Signal Tuner. set(distance 0..1). */
  function hum() {
    if (!on || !ensure()) return { set: function () {}, stop: function () {} };
    var o = ctx.createOscillator(), og = ctx.createGain(), s = ctx.createBufferSource(), sf = ctx.createBiquadFilter(), sg = ctx.createGain();
    if (!noiseBuf) S.flip(ctx.currentTime);
    o.type = "sine"; o.frequency.value = 440; og.gain.value = 0;
    s.buffer = noiseBuf; s.loop = true; sf.type = "bandpass"; sf.frequency.value = 1800; sf.Q.value = 0.6; sg.gain.value = 0;
    o.connect(og); og.connect(master); s.connect(sf); sf.connect(sg); sg.connect(master); o.start(); s.start();
    return {
      set: function (dist, freq) { var t = ctx.currentTime; o.frequency.setTargetAtTime(freq || 440, t, 0.05); og.gain.setTargetAtTime(0.16 * (1 - dist), t, 0.05); sg.gain.setTargetAtTime(0.14 * dist, t, 0.05); },
      stop: function () { var t = ctx.currentTime; og.gain.setTargetAtTime(0, t, 0.05); sg.gain.setTargetAtTime(0, t, 0.05); setTimeout(function () { try { o.stop(); s.stop(); } catch (e) {} }, 300); }
    };
  }

  window.NPCME_SFX = {
    get on() { return on; },
    play: function (name, delay) { if (!on || !S[name]) return; if (!ensure()) return; try { S[name](ctx.currentTime + (delay || 0)); } catch (e) {} },
    toggle: function () { on = !on; try { localStorage.setItem("npcme_sfx", on ? "1" : "0"); } catch (e) {} if (on) { ensure(); S.toggle(ctx.currentTime); } return on; },
    hum: hum,
    note: function (f, dur, type, vol, f2) { if (!on || !ctx || ctx.state !== "running") return; try { tone(f, ctx.currentTime, dur, type, vol, f2); } catch (e) {} }
  };
})();
