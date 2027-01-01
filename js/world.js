/* NPC: Wake City — a third-person 3D adventure. Everything is generated in code (no model or texture files).
   Wake the crowd, dodge the Agents, collect glitches, break the Script towers and face the Script itself. */
import * as THREE from "three";
import { CELL, GRID, HALF, buildWorld, makeSky, makeTraffic, makeAnimals, makeWorkers, JOBS, jobTargets, SHOP, hatMesh } from "./world-life.js";
import { CHAPTERS, MISSIONS, BRIEF } from "./world-missions.js";
import { makeNewWorld, GOALS } from "./world-new.js";

const NP = window.NPCME, t = NP.t, $ = NP.$;
const host = $("#city"), hud = $("#cityHud"), panel = $("#cityPanel");
const touch = matchMedia("(pointer: coarse)").matches;
const sfx = n => { if (window.NPCME_SFX) window.NPCME_SFX.play(n); };
const store = { get() { return Object.assign({ unlocked: 0, stars: [], perks: {}, finished: false, best: 0, coins: 0, owned: [], wear: {}, jobs: 0 }, NP.LS.get("npcme_city", {})); }, set(v) { NP.LS.set("npcme_city", v); } };
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- missions and upgrades ---------- */
const LEVELS = MISSIONS.map((x, i) => Object.assign({ id: "m" + (i + 1), chapter: Math.floor(i / 6), par: x.time ? x.time * .7 : 60 + x.need * (x.type === "survive" ? 1 : 8) + x.agents * 6 }, x));
const L10 = o => o[NP.lang === "ar" ? "ar" : "en"];
const briefText = L => BRIEF[L.type][NP.lang === "ar" ? 1 : 0].replace("{n}", L.need);
const PERKS = ["speed", "health", "power", "rapid", "jump", "voice", "magnet"];

/* ---------- renderer and world ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: !touch, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.4 : 2));
renderer.shadowMap.enabled = !touch; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
host.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.3, 700);
const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x4a5a3a, 1.2); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xbfd8ff, 1.6); sun.position.set(30, 50, 20);
if (!touch) { sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const s = sun.shadow.camera; s.left = s.bottom = -40; s.right = s.top = 40; s.far = 140; }
scene.add(sun, sun.target);

const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, metalness: .05 }, o || {}));
const glow = c => new THREE.MeshBasicMaterial({ color: c });

function canvasTex(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; return x; }
/* the NPC face, wrapped on the head: u = 0.25 is the front of a three.js sphere */
function faceTex(kind) {
  return canvasTex(512, 256, (g) => {
    g.fillStyle = "#a8a8a8"; g.fillRect(0, 0, 512, 256); g.lineCap = "round"; g.strokeStyle = g.fillStyle = "#151515";
    const line = (pts, w) => { g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
    const dot = (x, y, r, c) => { g.fillStyle = c || "#151515"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    if (kind === "agent") { g.fillStyle = "#0b0b0b"; g.fillRect(90, 96, 34, 22); g.fillRect(134, 96, 34, 22); line([[90, 100], [168, 100]], 5); line([[92, 84], [122, 92]], 6); line([[166, 84], [136, 92]], 6); }
    else {
      line([[94, 90], [120, 87]], 6); line([[138, 87], [164, 90]], 6);
      if (kind === "awake") { [108, 150].forEach(x => { dot(x, 108, 13, "#fff"); dot(x, 109, 7); dot(x - 3, 106, 2.5, "#fff"); g.strokeStyle = "#7df9ff"; g.lineWidth = 3; g.beginPath(); g.arc(x, 108, 18, 0, 7); g.stroke(); g.strokeStyle = "#151515"; }); }
      else { dot(109, 106, 6); dot(149, 106, 6); }
    }
    line([[130, 98], [118, 148], [133, 153]], 5);
    if (kind === "awake") { g.lineWidth = 6; g.beginPath(); g.moveTo(108, 170); g.quadraticCurveTo(129, 188, 152, 168); g.stroke(); } else line([[108, 175], [150, 173]], 6);
  });
}
const FACE = { npc: faceTex("npc"), awake: faceTex("awake"), agent: faceTex("agent") };
const GEO = {
  torso: new THREE.CapsuleGeometry(.34, .5, 4, 10), head: new THREE.SphereGeometry(.38, 20, 16), arm: new THREE.CapsuleGeometry(.1, .52, 3, 6),
  leg: new THREE.CapsuleGeometry(.13, .52, 3, 6), ring: new THREE.TorusGeometry(.5, .035, 6, 28)
};
const MATS = {
  grey: mat(0x9b9b9b), blue: mat(0x2f8fd6), dark: mat(0x14151a), gold: mat(0xffd24a, { emissive: 0x6a4a00 }),
  headNpc: mat(0xffffff, { map: FACE.npc }), headAwake: mat(0xffffff, { map: FACE.awake, emissive: 0x222222, emissiveMap: FACE.awake }), headAgent: mat(0xffffff, { map: FACE.agent })
};
/* a low-poly NPC with swinging limbs */
function humanoid(body, headMat, scale) {
  const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner);
  const part = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = !touch; inner.add(o); return o; };
  const torso = part(GEO.torso, body, 0, 1.12, 0), head = part(GEO.head, headMat, 0, 1.92, 0); head.scale.set(1, 1.14, 1);
  const limb = (geo, m, x, y, len) => { const p = new THREE.Group(); p.position.set(x, y, 0); const o = new THREE.Mesh(geo, m); o.position.y = -len; o.castShadow = !touch; p.add(o); inner.add(p); return p; };
  const arms = [limb(GEO.arm, body, -.48, 1.45, .32), limb(GEO.arm, body, .48, 1.45, .32)];
  const legs = [limb(GEO.leg, MATS.dark, -.18, .76, .38), limb(GEO.leg, MATS.dark, .18, .76, .38)];
  root.scale.setScalar(scale || 1);
  root.userData = { inner, torso, head, arms, legs, phase: rand(0, 6) };
  return root;
}
function animate(m, speed, dt, airborne) {
  const u = m.userData; u.phase += dt * (2 + speed * 1.5);
  const s = airborne ? .9 : Math.sin(u.phase) * clamp(speed / 7, 0, 1) * 1.1;
  u.legs[0].rotation.x = s; u.legs[1].rotation.x = airborne ? -.4 : -s; u.arms[0].rotation.x = airborne ? -2.4 : -s * .8; u.arms[1].rotation.x = airborne ? -2.4 : s * .8;
  u.inner.position.y = airborne ? 0 : Math.abs(Math.cos(u.phase)) * clamp(speed / 7, 0, 1) * .07;
}

/* ---------- city ---------- */
const world = buildWorld(scene, touch), buildings = world.buildings, pads = world.pads;
const sky = makeSky(scene, world, sun, hemi, touch), traffic = makeTraffic(scene, touch), animals = makeAnimals(scene, world);
let solids = buildings, jumpPads = pads;
const shirts = new Map();
const shirt = c => { let m = shirts.get(c); if (!m) shirts.set(c, m = mat(c)); return m; };
const workers = makeWorkers(scene, humanoid, { shirt, head: MATS.headNpc });

/* highest surface under a point, and pushing a circle out of walls it cannot climb */
function floorAt(x, z, y) { let f = 0; for (const b of solids) if (Math.abs(x - b.x) < b.w && Math.abs(z - b.z) < b.w && y >= b.h - .6) f = Math.max(f, b.h); return f; }
function collide(p, r, y) {
  for (const b of solids) {
    if (y >= b.h - .6) continue;
    const dx = p.x - b.x, dz = p.z - b.z, e = b.w + r;
    if (Math.abs(dx) < e && Math.abs(dz) < e) { if (e - Math.abs(dx) < e - Math.abs(dz)) p.x = b.x + Math.sign(dx || 1) * e; else p.z = b.z + Math.sign(dz || 1) * e; }
  }
  p.x = clamp(p.x, -HALF - 4, HALF + 4); p.z = clamp(p.z, -HALF - 4, HALF + 4);
}
/* a free spot on the roads */
function roadSpot(minDist) {
  for (let i = 0; i < 60; i++) {
    const reach = minDist ? 70 : HALF - 2, along = clamp(player.pos.x + rand(-reach, reach), -HALF + 2, HALF - 2), lane = -HALF + clamp(Math.round((player.pos.z + rand(-reach, reach) + HALF) / CELL), 0, GRID) * CELL + rand(-2.5, 2.5), v = Math.random() < .5 ? new THREE.Vector3(along, 0, lane) : new THREE.Vector3(lane, 0, along);
    if (!minDist || v.distanceTo(player.pos) > minDist) return v;
  }
  return new THREE.Vector3(0, 0, 20);
}

/* ---------- player and entities ---------- */
const player = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), mesh: humanoid(MATS.blue, MATS.headAwake, .95), yaw: 0, hp: 100, max: 100, energy: 100, jumps: 0, dash: 0, cool: 0, hurt: 0 };
scene.add(player.mesh);
const halo = new THREE.Mesh(GEO.ring, glow(0x7df9ff)); halo.rotation.x = Math.PI / 2; halo.position.y = 2.55; player.mesh.add(halo);
const lamp = new THREE.PointLight(0x7df9ff, 14, 14); lamp.position.y = 2.6; player.mesh.add(lamp);

let game = null, crowd = [], agents = [], shards = [], towers = [], shots = [], bits = [], boss = null;
const dyn = new THREE.Group(); scene.add(dyn);

function clearLevel() { for (const o of [...dyn.children]) dyn.remove(o); crowd = []; agents = []; shards = []; towers = []; shots = []; bits = []; boss = null; }
function addCitizen() {
  const mesh = humanoid(MATS.grey, MATS.headNpc, rand(.82, .95)), p = roadSpot(10);
  const lanes = [Math.round((p.x + HALF) / CELL) * CELL - HALF, Math.round((p.z + HALF) / CELL) * CELL - HALF];
  const alongX = Math.abs(p.z - lanes[1]) < Math.abs(p.x - lanes[0]);
  mesh.position.copy(p); dyn.add(mesh);
  crowd.push({ mesh, pos: mesh.position, dir: new THREE.Vector3(alongX ? 1 : 0, 0, alongX ? 0 : 1).multiplyScalar(Math.random() < .5 ? 1 : -1), awake: false, follow: false, wake: 0 });
}
function addAgent(at) {
  const mesh = humanoid(MATS.dark, MATS.headAgent, 1.08); mesh.position.copy(at || roadSpot(30)); dyn.add(mesh);
  agents.push({ mesh, pos: mesh.position, hp: 3, stun: 0, hit: 0 });
}
function addShard(i) {
  const roofs = buildings.filter(b => b.pad).sort((a, c) => Math.hypot(a.x, a.z) - Math.hypot(c.x, c.z)).slice(0, 6), onRoof = i % 3 === 0 && roofs.length, b = onRoof ? roofs[(i / 3 | 0) % roofs.length] : null;
  const p = b ? new THREE.Vector3(b.x, b.h + 1.2, b.z) : roadSpot(15).setY(1.2);
  const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(.55), glow(0xff4fd8)); mesh.position.copy(p);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 30, 5), new THREE.MeshBasicMaterial({ color: 0xff4fd8, transparent: true, opacity: .25 })); beam.position.y = 15; mesh.add(beam);
  dyn.add(mesh); shards.push({ mesh });
}
function addTower(i) {
  const spots = [[-30, -30], [50, -30], [10, 50], [-50, 30], [30, 30], [-10, -50]], at = spots[i % 6], g = new THREE.Group();
  g.position.set(at[0], 0, at[1]);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.5, 1, 9, 8), mat(0x8a1f30, { emissive: 0x550010 })); pole.position.y = 4.5;
  const eye = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3), glow(0xff4d5e)); eye.position.y = 10; g.add(pole, eye); dyn.add(g);
  towers.push({ mesh: g, eye, hp: 6 });
}
function addBoss() {
  const mesh = humanoid(MATS.dark, MATS.headAgent, 3.6); mesh.position.set(0, 0, -30); dyn.add(mesh);
  const hpMax = (game && game.level.hp) || 60; boss = { mesh, pos: mesh.position, hp: hpMax, max: hpMax, cool: 2, stun: 0 };
}
function burst(at, color, n) {
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.16, .16, .16), glow(color)); m.position.copy(at); dyn.add(m); bits.push({ mesh: m, v: new THREE.Vector3(rand(-4, 4), rand(1, 7), rand(-4, 4)), life: rand(.4, .9) }); }
}

/* ---------- actions ---------- */
function pulse() {
  if (!game || game.over || game.life || player.cool > 0 || player.energy < 12) return;
  player.cool = game.perks.rapid ? .22 : .42; player.energy -= 12; sfx("energy");
  const fwd = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
  /* gentle aim assist: turn toward the nearest target in front */
  let best = null, bd = 28;
  for (const e of [...agents, ...towers.map(x => ({ pos: x.mesh.position })), ...(boss ? [boss] : [])]) {
    const d = e.pos.clone().sub(player.pos); d.y = 0; const len = d.length(); if (len < bd && d.normalize().dot(fwd) > .55) { best = d; bd = len; }
  }
  const dir = best || fwd; player.yaw = Math.atan2(dir.x, dir.z);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), glow(0x7df9ff)); mesh.position.set(player.pos.x, player.pos.y + 1.3, player.pos.z); dyn.add(mesh);
  shots.push({ mesh, v: dir.clone().multiplyScalar(34), life: .9, enemy: false });
}
function wake() {
  if (!game || game.over) return;
  const r = game.perks.voice ? 6 : 3.6; let n = 0;
  for (const c of crowd) if (!c.awake && c.pos.distanceTo(player.pos) < r) {
    c.awake = true; c.mesh.userData.head.material = MATS.headAwake; c.mesh.userData.torso.material = MATS.blue; c.mesh.userData.arms.forEach(a => a.children[0].material = MATS.blue);
    c.follow = crowd.filter(x => x.follow).length < 8; n++; game.woken++; game.score += 100; burst(c.pos.clone().setY(2), 0x7df9ff, 10);
  }
  if (n) { sfx("rare"); toast(t("cw.woke") + " " + game.woken); } else toast(t("cw.nobody"));
}
function jump() {
  if (!game || game.over || car) return;
  const max = game.perks.jump ? 3 : 2;
  if (player.jumps < max) { player.vel.y = 10.5; player.jumps++; sfx("flip"); }
}
function dash() { if (game && !game.over && player.dash <= 0 && player.energy >= 20) { player.dash = .22; player.energy -= 20; sfx("click"); burst(player.pos.clone().setY(1), 0x7df9ff, 6); } }
function hurt(n) {
  if (player.hurt > 0 || player.dash > 0 || game.over) return;
  player.hp -= n; player.hurt = .7; game.hits++; sfx("hit"); host.classList.add("hurt"); setTimeout(() => host.classList.remove("hurt"), 180);
  if (player.hp <= 0) { player.hp = 0; end(false); }
}

/* ---------- input ---------- */
const keys = {}, stick = { x: 0, y: 0 }; let camYaw = Math.PI, camPitch = .38;
addEventListener("keydown", e => {
  if (!game || game.over || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  const k = e.code; keys[k] = true;
  if (k === "Space") { e.preventDefault(); if (!e.repeat) jump(); }
  if (k === "KeyJ" && !e.repeat && !game.life) pulse(); if (k === "KeyE" && !e.repeat) { if (game.life) use(); else wake(); } if ((k === "ShiftLeft" || k === "ShiftRight") && !e.repeat) dash();
  if (k === "KeyV" && !e.repeat) nextView();
  if (k.startsWith("Arrow")) e.preventDefault();
});
addEventListener("keyup", e => { keys[e.code] = false; });
addEventListener("blur", () => { for (const k in keys) keys[k] = false; });
let drag = null;
renderer.domElement.addEventListener("pointerdown", e => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, t: performance.now() }; renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener("pointermove", e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); camYaw -= dx * .006; pitchBy(dy * .004); drag.x = e.clientX; drag.y = e.clientY; });
const drop = e => { if (drag && e.pointerId === drag.id) { if (!touch && drag.moved < 5 && e.type === "pointerup") pulse(); drag = null; } };
renderer.domElement.addEventListener("pointerup", drop); renderer.domElement.addEventListener("pointercancel", drop);

/* camera: look all the way round, up and down, zoom, and switch between three views */
let zoom = 9.5, view = 0;
const VIEWS = ["behind", "eyes", "sky"], pinch = new Map(); let pinchD = 0;
const pitchBy = d => { camPitch = clamp(camPitch + d, view === 1 ? -1.35 : -.55, 1.45); };
renderer.domElement.addEventListener("wheel", e => { if (!game || game.over) return; e.preventDefault(); zoom = clamp(zoom + Math.sign(e.deltaY) * 1.2, 5, 22); }, { passive: false });
renderer.domElement.addEventListener("pointerdown", e => { pinch.set(e.pointerId, [e.clientX, e.clientY]); pinchD = 0; });
renderer.domElement.addEventListener("pointermove", e => {
  if (!pinch.has(e.pointerId)) return; pinch.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch.size === 2) { const [a, b] = [...pinch.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinchD) zoom = clamp(zoom - (d - pinchD) * .05, 5, 22); pinchD = d; }
});
["pointerup", "pointercancel"].forEach(n => renderer.domElement.addEventListener(n, e => { pinch.delete(e.pointerId); pinchD = 0; }));
function nextView() { view = (view + 1) % VIEWS.length; player.mesh.visible = view !== 1; camPitch = view === 2 ? 1.3 : view === 1 ? 0 : .38; sfx("click"); toast(t("cw.v." + VIEWS[view])); }

/* ---------- HUD ---------- */
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) { e.textContent = text; e.setAttribute("dir", "auto"); } return e; };
const hp = el("i"), en = el("i"), objective = el("b"), sub = el("span"), msg = el("div", "cw-msg"), map = el("canvas", "cw-map"), bossBar = el("div", "cw-boss"), bossFill = el("i");
const bars = el("div", "cw-bars"); const b1 = el("div", "pbar low"); b1.appendChild(hp); const b2 = el("div", "pbar energy"); b2.appendChild(en); bars.append(b1, b2);
const top = el("div", "cw-top"); top.append(objective, sub); map.width = map.height = 140; bossBar.appendChild(bossFill); bossBar.hidden = true;
hud.append(bars, top, map, bossBar, msg);
let msgT;
function toast(s) { msg.textContent = s; msg.classList.add("show"); clearTimeout(msgT); msgT = setTimeout(() => msg.classList.remove("show"), 2200); }
const pad = el("div", "cw-pad"), joy = el("div", "cw-joy"), knob = el("i"), acts = el("div", "cw-acts"); joy.appendChild(knob);
[["jump", "cw.jump", jump], ["pulse", "cw.pulse", pulse], ["wake", "cw.wake", () => (game && game.life ? use() : wake())], ["dash", "cw.dash", dash]].forEach(a => { const b = el("button", "cw-" + a[0], t(a[1])); b.type = "button"; b.dataset.k = a[1]; b.addEventListener("pointerdown", e => { e.preventDefault(); a[2](); }); acts.appendChild(b); });
pad.append(joy, acts); hud.appendChild(pad);
/* on-screen camera buttons: hold to keep turning */
const camBar = el("div", "cw-cam"), camBtn = (cls, icon, key) => { const b = el("button", cls); b.type = "button"; b.innerHTML = NP.icon(icon); camBar.appendChild(b); if (key) { b.addEventListener("pointerdown", e => { e.preventDefault(); b.setPointerCapture(e.pointerId); keys[key] = true; }); ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => b.addEventListener(n, () => { keys[key] = false; })); } return b; };
const turnL = camBtn("cw-left", "loop", "KeyQ"), viewBtn = camBtn("cw-view", "eye"), turnR = camBtn("cw-right", "loop", "KeyR");
viewBtn.addEventListener("click", nextView); hud.appendChild(camBar);
function camLabels() { turnL.setAttribute("aria-label", t("cw.turnL")); turnR.setAttribute("aria-label", t("cw.turnR")); viewBtn.setAttribute("aria-label", t("cw.view")); }
camLabels();
let joyId = null;
const joyMove = e => { const r = joy.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l; knob.style.transform = "translate(" + stick.x * 34 + "px," + stick.y * 34 + "px)"; };
joy.addEventListener("pointerdown", e => { e.preventDefault(); joyId = e.pointerId; joy.setPointerCapture(e.pointerId); joyMove(e); });
joy.addEventListener("pointermove", e => { if (e.pointerId === joyId) joyMove(e); });
["pointerup", "pointercancel"].forEach(n => joy.addEventListener(n, e => { if (e.pointerId === joyId) { joyId = null; stick.x = stick.y = 0; knob.style.transform = ""; } }));

function progress() {
  const L = game.level;
  switch (L.type) {
    case "wake": return game.woken; case "shards": return game.got; case "towers": return game.broken;
    case "boss": case "core": return game.bossDown ? 1 : 0; case "survive": return Math.floor(game.time);
    default: return game.done;  /* race, deliver, animals, parade, hack */
  }
}
function drawHud() {
  if (game.life) return lifeHud();
  hp.style.width = player.hp / player.max * 100 + "%"; en.style.width = player.energy + "%";
  const L = game.level, left = L.time ? " · " + Math.max(0, Math.ceil(L.time - game.time)) + "s" : "";
  objective.textContent = t("ms.o." + L.type) + " " + Math.min(progress(), L.need) + "/" + L.need + left;
  sub.textContent = (game.i + 1) + "/" + LEVELS.length + " · " + L10(L.name) + " · " + game.score;
  bossBar.hidden = !boss; if (boss) bossFill.style.width = boss.hp / boss.max * 100 + "%";
  drawMap();
}

/* ---------- level flow ---------- */
function card(title, body, buttons) {
  panel.textContent = ""; panel.hidden = false;
  const box = el("div", "cw-card"); box.appendChild(el("h2", "", title)); body.forEach(x => x && box.appendChild(x));
  const row = el("div", "row"); buttons.forEach(b => { const k = el("button", "btn" + (b[2] ? " pri" : ""), b[0]); k.type = "button"; k.addEventListener("click", b[1]); row.appendChild(k); }); box.appendChild(row); panel.appendChild(box);
}
function menu() {
  leaveNew(); leaveCity(); leaveLife(); clearLevel(); player.mesh.visible = true; const s = store.get(); game = null; hud.classList.remove("on"); document.body.classList.remove("fighting");
  const list = el("div", "cw-chapters");
  CHAPTERS.forEach((ch, c) => {
    const first = c * 6, open = s.unlocked >= first, box = el("details", "cw-chapter"); box.open = Math.floor(Math.min(s.unlocked, LEVELS.length - 1) / 6) === c;
    const got = LEVELS.slice(first, first + 6).reduce((n, x, k) => n + (s.stars[first + k] || 0), 0);
    box.appendChild(el("summary", "", L10(ch.name) + " · " + got + "/18 ★")); box.appendChild(el("p", "note", L10(ch.story)));
    const grid = el("div", "cw-levels");
    LEVELS.slice(first, first + 6).forEach((L, k) => {
      const i = first + k, locked = !open || i > s.unlocked, b = el("button", "cw-level", (i + 1) + ". " + L10(L.name)); b.type = "button"; b.disabled = locked;
      b.appendChild(el("span", "", locked ? t("ms.locked") : "★".repeat(s.stars[i] || 0) + "☆".repeat(3 - (s.stars[i] || 0))));
      b.addEventListener("click", () => brief(i)); grid.appendChild(b);
    });
    box.appendChild(grid); list.appendChild(box);
  });
  const big = (label, fn, cls) => { const b = el("button", "btn cw-online " + (cls || "pri"), label); b.type = "button"; b.addEventListener("click", fn); return b; };
  card(t("cw.title"), [el("p", "", t("cw.intro")), big(t("ms.continue") + " " + (Math.min(s.unlocked, LEVELS.length - 1) + 1), () => brief(Math.min(s.unlocked, LEVELS.length - 1))),
    s.finished ? big(t("nw.enter"), enterNew, "cw-new") : el("p", "note", t("nw.locked")),
    big(t("cl.enter"), enterLife, ""), el("p", "note", t("cl.enterHow")), big(t("ct.enter"), enterCity, ""), el("p", "note", t("ct.enterHow")), el("h3", "", t("ms.story")), list, el("p", "note", t(touch ? "cw.howTouch" : "cw.how")), el("p", "tag", t("cw.best") + " " + (s.best || 0))], []);
}
function brief(i) { const L = LEVELS[i]; card((i + 1) + ". " + L10(L.name), [i % 6 === 0 ? el("p", "cw-story", L10(CHAPTERS[L.chapter].story)) : null, el("p", "", briefText(L)), el("p", "note", t(touch ? "cw.howTouch" : "cw.how"))], [[t("cw.start"), () => start(i), true], [t("cw.menu"), menu]]); }
const marks = [];
/* a road crossing at a sensible distance, never the same one twice */
function crossing(taken, min, max) {
  for (let i = 0; i < 80; i++) { const x = -HALF + CELL * (4 + Math.floor(Math.random() * 6)), z = -HALF + CELL * (4 + Math.floor(Math.random() * 6)), d = Math.hypot(x, z); if (d >= min && d <= max && !taken.some(p => p.x === x && p.z === z)) { taken.push({ x, z }); return { x, z }; } }
  const p = { x: -50 + taken.length * 20, z: 30 }; taken.push(p); return p;
}
function start(i) {
  leaveNew(); leaveCity(); leaveLife(); clearLevel(); const L = LEVELS[i], perks = Object.assign({}, store.get().perks);
  game = { i, level: L, perks, time: 0, woken: 0, got: 0, broken: 0, done: 0, score: 0, hits: 0, over: false, bossDown: false, spawn: 12, paused: false };
  player.max = perks.health ? 150 : 100; player.hp = player.max; player.energy = 100; player.pos.set(0, 0, 0); player.vel.set(0, 0, 0); player.yaw = 0; player.jumps = 0; player.hurt = 1.5; camYaw = Math.PI; camPitch = .38; view = 0; player.mesh.visible = true;
  const n = touch ? 24 : 40; for (let k = 0; k < n; k++) addCitizen();
  if (L.type === "wake" || L.type === "parade") for (let k = 0; k < Math.min(n, L.need + 2); k++) { const c = crowd[k], a = k * 2.4; c.pos.set(Math.cos(a) * (7 + k), 0, Math.sin(a) * (7 + k)); }
  for (let k = 0; k < L.agents; k++) addAgent();
  const taken = [];
  if (L.type === "shards") for (let k = 0; k < L.need; k++) addShard(k);
  if (L.type === "towers") for (let k = 0; k < L.need; k++) addTower(k);
  if (L.type === "boss") addBoss();
  if (L.type === "core") for (let k = 0; k < 4; k++) addTower(k);
  const mark = (p, color, big) => marks.push({ g: beacon(p.x, p.z, color, big), x: p.x, z: p.z, hold: 0 });
  if (L.type === "race" || L.type === "deliver") { for (let k = 0; k < L.need; k++) mark(crossing(taken, 20, 85), 0xffd24a, true); marks.forEach((m, k) => { m.g.visible = k === 0; }); }
  if (L.type === "animals") for (let k = 0; k < L.need; k++) { const p = crossing(taken, 15, 75); mark(p, 0xff9d3c); marks[k].animal = animals.add(k % 2 ? "cat" : "dog", p.x + 1, p.z + 1, .6, "#e8a317"); }
  if (L.type === "hack") for (let k = 0; k < L.need; k++) mark(crossing(taken, 15, 70), 0x7df9ff, true);
  if (L.type === "parade") mark(crossing(taken, 35, 60), 0x46d17a, true);
  applyWear();
  if (L.type === "race") { const v = traffic.cars[0]; v.mesh.position.set(0, 0, 10); v.mesh.rotation.y = 0; enterCar(v); }
  panel.hidden = true; hud.classList.add("on"); document.body.classList.add("fighting"); toast(briefText(L)); setTimeout(() => { if (game && !game.over && !game.life) toast(t("cw.look")); }, 2600); host.scrollIntoView({ block: "center" });
}
function clearMarks() { for (const m of marks) { props.remove(m.g); if (m.animal) { animals.group.remove(m.animal.mesh); animals.list.splice(animals.list.indexOf(m.animal), 1); } } marks.length = 0; }
/* the goals that are about being somewhere */
function runMission(dt) {
  const L = game.level, reach = car ? 5 : 2.8, hit = m => near(m, player.pos, reach) && player.pos.y < 4;
  marks.forEach(m => { m.g.userData.gem.rotation.y += dt * 2; });
  if (L.type === "race" || L.type === "deliver") { const m = marks[game.done]; if (m && hit(m)) { m.g.visible = false; game.done++; game.score += 150; sfx("rare"); if (marks[game.done]) marks[game.done].g.visible = true; } }
  if (L.type === "animals") marks.forEach(m => { if (!m.found && hit(m)) { m.found = true; m.g.visible = false; m.animal.follow = true; game.done++; game.score += 150; sfx("rare"); toast(t("ms.found")); } });
  if (L.type === "hack") marks.forEach(m => { if (m.found) return; if (near(m, player.pos, 3)) { m.hold += dt; m.g.scale.y = 1 + Math.sin(game.time * 12) * .08; if (m.hold >= 3) { m.found = true; m.g.visible = false; game.done++; game.score += 250; sfx("tierup"); burst(new THREE.Vector3(m.x, 1.5, m.z), 0x7df9ff, 30); } } else m.hold = Math.max(0, m.hold - dt); });
  if (L.type === "parade" && marks[0]) game.done = crowd.filter(c => c.follow && near(marks[0], c.pos, 9)).length;
  if (L.type === "core" && !boss && !game.bossDown && !towers.length) { addBoss(); toast(t("ms.core")); sfx("hit"); }
  if (L.time && game.time > L.time) end(false);
}
function end(won) {
  if (game.over) return;
  game.over = true; document.body.classList.remove("fighting");
  const s = store.get(), i = game.i;
  let stars = 0;
  if (won) { stars = 1 + (player.hp > player.max / 2 ? 1 : 0) + (game.time <= game.level.par ? 1 : 0); game.score += Math.round(player.hp * 5 + Math.max(0, game.level.par - game.time) * 10); s.stars[i] = Math.max(s.stars[i] || 0, stars); s.unlocked = Math.max(s.unlocked, Math.min(LEVELS.length - 1, i + 1)); if (i === LEVELS.length - 1) s.finished = true; }
  s.best = Math.max(s.best || 0, game.score); store.set(s);
  try { const cs = NP.cards.state(); cs.best.city = Math.max(cs.best.city || 0, s.best); NP.cards.save(); if (won) NP.cards.addXp(cs.eq, 10 * stars, "city"); } catch (e) { /* card XP is optional */ }
  sfx(won ? "tierup" : "hit"); if (won && window.confetti && !NP.reduce) window.confetti({ particleCount: 120, spread: 80 });
  if (won && i === LEVELS.length - 1) return startCollapse();
  const body = [el("p", "cw-stars", won ? "★".repeat(stars) + "☆".repeat(3 - stars) : "☆☆☆"), el("p", "", t("cw.score") + " " + game.score + " · " + Math.floor(game.time) + "s")], buttons = [];
  if (won) {
    const pool = PERKS.filter(p => !s.perks[p]).sort(() => Math.random() - .5).slice(0, 3);
    if (pool.length && (i + 1) % 3 === 0) {
      body.push(el("p", "", t("cw.choose"))); const row = el("div", "cw-perks");
      pool.forEach(p => { const b = el("button", "cw-level", t("cw.p." + p)); b.type = "button"; b.appendChild(el("span", "", t("cw.pd." + p))); b.addEventListener("click", () => { const d = store.get(); d.perks[p] = true; store.set(d); brief(i + 1); }); row.appendChild(b); });
      body.push(row);
    } else buttons.push([t("ms.next"), () => brief(i + 1), true]);
  }
  buttons.push([t("cw.again"), () => start(i), !won], [t("cw.menu"), menu]);
  buttons.push([t("sh.share"), () => NP.share({ text: t("cw.shareText") + " " + game.score, url: NP.abs("world.html") })]);
  card(t(won ? "cw.won" : "cw.lost"), body, buttons);
}

/* ---------- the collapse, then the new world ---------- */
let collapse = 0;
const flash = el("div", "cw-flash"); hud.appendChild(flash);
function startCollapse() { collapse = .001; hud.classList.add("on"); panel.hidden = true; toast(t("nw.collapse")); }
function runCollapse(dt) {
  collapse += dt; const drop = collapse * collapse * .9;
  world.group.position.y = -drop; traffic.group.position.y = -drop; animals.group.position.y = workers.group.position.y = -drop;
  camera.position.x += rand(-.25, .25); camera.position.y += rand(-.2, .2);
  if (Math.random() < .7) burst(new THREE.Vector3(player.pos.x + rand(-18, 18), rand(0, 9), player.pos.z + rand(-18, 18)), [0x7df9ff, 0xff4fd8, 0x46d17a][Math.floor(rand(0, 3))], 6);
  for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.life -= dt; b.v.y -= 12 * dt; b.mesh.position.addScaledVector(b.v, dt); if (b.life <= 0) { dyn.remove(b.mesh); bits.splice(i, 1); } }
  flash.style.opacity = Math.max(0, (collapse - 5) / 2);
  if (collapse > 7) { collapse = 0; flash.style.opacity = 0; restoreCity(); clearLevel(); game = null; hud.classList.remove("on"); card(t("nw.born"), [el("p", "cw-story", t("nw.story"))], [[t("nw.enter"), enterNew, true], [t("cw.menu"), menu]]); }
}
function restoreCity() { for (const g of [world.group, traffic.group, animals.group, workers.group]) g.position.y = 0; }

const newWorld = makeNewWorld(scene, store, {
  burst: (at, color) => burst(at.clone().setY(at.y + .6), color, 10), sound: n => sfx(n),
  complete: () => { sfx("tierup"); if (window.confetti && !NP.reduce) window.confetti({ particleCount: 220, spread: 110 }); card(t("nw.done"), [el("p", "cw-story", t("nw.doneStory"))], [[t("nw.keep"), () => { panel.hidden = true; }, true], [t("sh.share"), () => NP.share({ text: t("nw.done"), url: NP.abs("world.html") })]]); }
});
const newBg = new THREE.Color(0x241a4d);
function showCity(on) { for (const g of [world.group, traffic.group, animals.group, workers.group]) g.visible = on; }
function enterNew() {
  leaveCity(); leaveLife(); clearLevel(); restoreCity(); newWorld.build(); showCity(false); newWorld.group.visible = true; solids = newWorld.solids; jumpPads = newWorld.pads;
  game = { nw: true, life: true, online: false, over: false, perks: { jump: true }, time: 0, woken: 0, score: 0, hits: 0, i: 0, level: {} };
  useLabel("cl.use"); player.max = player.hp = 100; player.energy = 100; player.pos.set(0, 0, 0); player.vel.set(0, 0, 0); camYaw = Math.PI; camPitch = .38; view = 0; player.mesh.visible = true;
  applyWear(); panel.hidden = true; hud.classList.add("on", "life"); document.body.classList.add("fighting"); toast(t("nw.welcome")); host.scrollIntoView({ block: "center" });
}
function leaveNew() { collapse = 0; flash.style.opacity = 0; restoreCity(); showCity(true); newWorld.group.visible = false; solids = buildings; jumpPads = pads; }
function newHud() {
  const p = newWorld.progress();
  objective.textContent = t("nw.friends") + " " + Math.min(p.friends, GOALS.friends) + "/" + GOALS.friends + " · " + t("nw.plants") + " " + Math.min(p.plants, GOALS.plants) + "/" + GOALS.plants + " · " + t("nw.stones") + " " + p.stones + "/" + GOALS.stones;
  sub.textContent = t("nw.seeds") + " " + p.seeds; purse.textContent = t("nw.seeds") + " " + p.seeds; bossBar.hidden = true;
  const g = map.getContext("2d"), s = 140 / 150, dot = (v, c, r) => { g.fillStyle = c; g.beginPath(); g.arc(clamp(70 + (v.x - player.pos.x) * s, 4, 136), clamp(70 + (v.z - player.pos.z) * s, 4, 136), r, 0, 7); g.fill(); };
  g.clearRect(0, 0, 140, 140); g.fillStyle = "rgba(20,60,55,.85)"; g.fillRect(0, 0, 140, 140);
  for (const o of newWorld.orbs()) dot(o, "#fff08a", 1.6); for (const c of newWorld.creatures()) if (c.friend === false) dot(c.mesh.position, "#ff9ed8", 2.4); for (const x of newWorld.stones()) dot(x, x.on ? "#7df9ff" : "#aab2c0", 4); dot(player.pos, "#ffd24a", 4);
}

/* ---------- update ---------- */
const tmp = new THREE.Vector3();
function update(dt) {
  const p = player;
   game.time += dt; p.cool -= dt; p.hurt -= dt; p.energy = Math.min(100, p.energy + dt * 16);
  if (keys.KeyQ) camYaw += dt * 2.2; if (keys.KeyR) camYaw -= dt * 2.2;
  if (!game.life) { runMission(dt); if (game.over) return; if (progress() >= game.level.need) return end(true); }
  let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
  let iy = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y;
  const len = Math.hypot(ix, iy); if (len > 1) { ix /= len; iy /= len; }
  const speed = (game.perks.speed ? 10 : 8) * (p.dash > 0 ? 3.2 : 1);
  if (car) { drive(dt, clamp(ix, -1, 1), clamp(iy, -1, 1)); updateShared(dt, 0); return; }
  /* forward is away from the camera */
  const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), mx = fx * iy - fz * ix, mz = fz * iy + fx * ix;
  let moving = Math.hypot(mx, mz);
  if (p.dash > 0 && moving < .1) { p.pos.x += Math.sin(p.yaw) * speed * dt; p.pos.z += Math.cos(p.yaw) * speed * dt; }
  else { p.pos.x += mx * speed * dt; p.pos.z += mz * speed * dt; }
  p.dash -= dt;
  if (moving > .1) { const want = Math.atan2(mx, mz); p.yaw += Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw)) * Math.min(1, dt * 14); }
  p.vel.y -= 27 * dt; p.pos.y += p.vel.y * dt; collide(p.pos, .45, p.pos.y);
  const floor = floorAt(p.pos.x, p.pos.z, p.pos.y);
  if (p.pos.y <= floor) { p.pos.y = floor; p.vel.y = 0; p.jumps = 0; }
  for (const d of jumpPads) if (p.pos.y < .5 && Math.hypot(p.pos.x - d.x, p.pos.z - d.z) < 1.4) { p.vel.y = 17; p.jumps = 1; sfx("rare"); burst(p.pos, 0x46d17a, 12); }
  p.mesh.position.copy(p.pos); p.mesh.rotation.y = p.yaw; animate(p.mesh, moving * speed, dt, p.pos.y > floor + .05); halo.rotation.z += dt * 2;

  const followers = updateShared(dt, moving);
  if (game.life) return;
  /* Agents hunt the child; awake followers slow them down (together is stronger) */
  for (let i = agents.length - 1; i >= 0; i--) {
    const a = agents[i]; a.stun -= dt; a.hit -= dt;
    tmp.copy(p.pos).sub(a.pos).setY(0); const d = tmp.length(); tmp.normalize();
    let v = 0;
    if (a.stun <= 0) {
      v = (d < 45 ? Math.min(7, 4.4 + game.i * .09) : 2.2) * (followers.some(f => f.pos.distanceTo(a.pos) < 2.5) ? .5 : 1);
      a.pos.addScaledVector(tmp, v * dt); a.mesh.rotation.y = Math.atan2(tmp.x, tmp.z); collide(a.pos, .45, 0);
      if (d < 1.4 && Math.abs(p.pos.y) < 2) hurt(14);
    } else a.mesh.rotation.z = Math.sin(game.time * 30) * .06;
    if (a.stun <= 0) a.mesh.rotation.z = 0;
    animate(a.mesh, v, dt, false);
  }

  if (boss) {
    boss.cool -= dt; tmp.copy(p.pos).sub(boss.pos).setY(0); const d = tmp.length(); tmp.normalize();
    const rage = boss.hp < boss.max / 2;
    boss.pos.addScaledVector(tmp, (d > 6 ? (rage ? 4 : 2.6) : 0) * dt); boss.mesh.rotation.y = Math.atan2(tmp.x, tmp.z); collide(boss.pos, 1.4, 0);
    animate(boss.mesh, d > 6 ? 4 : 0, dt, false);
    if (d < 3.4 && p.pos.y < 5) hurt(24);
    if (boss.cool <= 0) {
      boss.cool = rage ? 1.5 : 2.4; const ring = rage ? 10 : 6, base = Math.atan2(tmp.x, tmp.z);
      for (let k = 0; k < ring; k++) { const a = base + k / ring * Math.PI * 2, m = new THREE.Mesh(new THREE.SphereGeometry(.4, 8, 6), glow(0xff4d5e)); m.position.set(boss.pos.x, 1.2, boss.pos.z); dyn.add(m); shots.push({ mesh: m, v: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)).multiplyScalar(11), life: 4, enemy: true }); }
      if (agents.length < 2 + game.level.agents && Math.random() < .5) addAgent(boss.pos.clone().add(new THREE.Vector3(3, 0, 0)));
    }
  }

  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; s.life -= dt; s.mesh.position.addScaledVector(s.v, dt); let dead = s.life <= 0;
    const q = s.mesh.position;
    if (!dead && solids.some(b => q.y < b.h && Math.abs(q.x - b.x) < b.w && Math.abs(q.z - b.z) < b.w)) dead = true;
    if (!dead && s.enemy) { if (Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < .8 && Math.abs(q.y - (p.pos.y + 1)) < 1.2) { hurt(12); dead = true; } }
    else if (!dead) {
      const power = (game.perks.power ? 2 : 1) * (followers.length >= 4 ? 1.5 : 1);
      for (let k = agents.length - 1; k >= 0 && !dead; k--) { const a = agents[k]; if (Math.hypot(q.x - a.pos.x, q.z - a.pos.z) < 1 && q.y < a.pos.y + 2.8) { dead = true; a.hp -= power; a.stun = 1.1; burst(q, 0x7df9ff, 8); if (a.hp <= 0) { burst(a.pos.clone().setY(1.2), 0xff4d5e, 18); dyn.remove(a.mesh); agents.splice(k, 1); game.score += 150; sfx("hit"); } } }
      for (let k = towers.length - 1; k >= 0 && !dead; k--) { const w = towers[k]; if (Math.hypot(q.x - w.mesh.position.x, q.z - w.mesh.position.z) < 1.5) { dead = true; w.hp -= power; burst(q, 0xff9d3c, 10); if (w.hp <= 0) { burst(w.mesh.position.clone().setY(8), 0xffd24a, 40); dyn.remove(w.mesh); towers.splice(k, 1); game.broken++; game.score += 500; sfx("rare"); toast(t("cw.tower")); } } }
      if (!dead && boss && Math.hypot(q.x - boss.pos.x, q.z - boss.pos.z) < 2.2) { dead = true; boss.hp -= power; game.score += 20; burst(q, 0x7df9ff, 8); if (boss.hp <= 0) { burst(boss.pos.clone().setY(5), 0xffd24a, 90); dyn.remove(boss.mesh); boss = null; game.bossDown = true; game.score += 2000; } }
    }
    if (dead) { dyn.remove(s.mesh); shots.splice(i, 1); }
  }
  for (let i = shards.length - 1; i >= 0; i--) {
    const s = shards[i].mesh; s.rotation.y += dt * 2;
    const reach = game.perks.magnet ? 7 : 1.8;
    if (s.position.distanceTo(tmp.set(p.pos.x, p.pos.y + 1, p.pos.z)) < reach) { burst(s.position, 0xff4fd8, 16); dyn.remove(s); shards.splice(i, 1); game.got++; game.score += 200; p.hp = Math.min(p.max, p.hp + 8); sfx("rare"); }
  }
  for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.life -= dt; b.v.y -= 12 * dt; b.mesh.position.addScaledVector(b.v, dt); if (b.life <= 0) { dyn.remove(b.mesh); bits.splice(i, 1); } }
  for (const w of towers) { w.eye.rotation.y += dt; if (w.mesh.position.distanceTo(p.pos) < 16) { game.spawn -= dt; } }
  game.spawn -= dt * .25; if (game.spawn <= 0 && game.level.agents && agents.length < game.level.agents) { addAgent(); game.spawn = 8; }
}

/* ================================================================ city life: driving, jobs, animals, shop ========= */
let car = null, job = null, pet = null, worn = [];
let finds = new Set();
const props = new THREE.Group(); scene.add(props);
const hint = el("div", "cw-hint"), purse = el("button", "cw-purse"); purse.type = "button"; purse.addEventListener("click", () => { if (game && !game.nw) shop(); }); hud.append(hint, purse);
const beacon = (x, z, color, big) => { const g = new THREE.Group(); g.position.set(x, 0, z); const b = new THREE.Mesh(new THREE.CylinderGeometry(big ? 1.1 : .25, big ? 1.1 : .25, 14, 12, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false })); b.position.y = 7; const m = new THREE.Mesh(new THREE.OctahedronGeometry(big ? .6 : .38), glow(color)); m.position.y = 1.4; g.add(b, m); g.userData.gem = m; props.add(g); return g; };
const near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r;
const closest = (list, pos, reach) => { let best = null, d = reach; for (const o of list) { const p = pos(o), l = Math.hypot(p.x - player.pos.x, p.z - player.pos.z); if (l < d && Math.abs((p.y || 0) - player.pos.y) < 3) { best = o; d = l; } } return best; };
/* what the Use button would do right now */
function context() {
  if (game.nw) { const c = newWorld.context(player.pos); return c && { text: t(c.key), run: c.run }; }
  if (car) return { text: t("cl.exit"), run: exitCar };
  const w = closest(workers.list, x => x.mesh.position, 3.2);
  if (w) return w.job && !job ? { text: t("cl.work") + " " + t("cl.role." + w.role), run: () => offer(w) } : { text: t("cl.talk") + " " + t("cl.role." + w.role), run: () => toast(t("cl.line." + w.role)) };
  const v = closest(traffic.cars, x => x.mesh.position, 3.8); if (v) return { text: t("cl.drive"), run: () => enterCar(v) };
  const a = closest(animals.list, x => x.mesh.position, 2.6); if (a && a !== pet) return { text: t("cl.pet"), run: () => { burst(a.mesh.position.clone().setY(1), 0xff4f8b, 10); sfx("rare"); toast(t("cl.animal." + a.kind)); } };
  if (crowd.some(c => !c.awake && c.pos.distanceTo(player.pos) < (game.perks.voice ? 6 : 3.6))) return { text: t("cw.wake"), run: wake };
  return null;
}
function use() { if (!game || game.over || !game.life || !panel.hidden) return; const c = context(); if (c) c.run(); else toast(t("cl.nothing")); }
function enterCar(v) { car = v; v.driven = true; v.parked = false; v.speed = 0; v.heading = v.mesh.rotation.y; player.mesh.visible = false; player.vel.set(0, 0, 0); sfx("click"); toast(t("cl.driving")); }
function exitCar() {
  if (!car) return; const v = car; car = null; v.driven = false; v.parked = true; v.speed = 0;
  player.pos.set(v.mesh.position.x + Math.cos(v.heading) * 2.4, 0, v.mesh.position.z - Math.sin(v.heading) * 2.4); collide(player.pos, .45, 0); player.mesh.visible = view !== 1; sfx("click");
}
function drive(dt, ix, iy) {
  const v = car, top = 26;
  v.speed = clamp(v.speed + iy * (iy * v.speed < 0 ? 30 : 14) * dt, -9, top); v.speed *= Math.pow(iy ? .93 : .5, dt);
  v.heading -= ix * dt * 2.1 * clamp(v.speed / 7, -1, 1);
  const pos = v.mesh.position, nx = pos.x + Math.sin(v.heading) * v.speed * dt, nz = pos.z + Math.cos(v.heading) * v.speed * dt, probe = { x: nx, z: nz };
  collide(probe, 1.5, 0);
  if (Math.abs(probe.x - nx) + Math.abs(probe.z - nz) > .01) { if (Math.abs(v.speed) > 8) sfx("hit"); v.speed *= .3; }
  pos.set(probe.x, 0, probe.z); v.mesh.rotation.y = v.heading; player.pos.set(pos.x, 0, pos.z); player.yaw = v.heading;
  if (!drag && view !== 1 && Math.abs(v.speed) > 1) { const want = v.heading + Math.PI; camYaw += Math.atan2(Math.sin(want - camYaw), Math.cos(want - camYaw)) * Math.min(1, dt * 2.5); }
}
function offer(w) {
  const def = JOBS[w.job];
  card(t("cl.job." + w.job), [el("p", "", t("cl.jobd." + w.job)), el("p", "tag", t("cl.pay") + " " + def.pay + " · " + def.time + "s")], [[t("cl.accept"), () => { panel.hidden = true; startJob(w); }, true], [t("sh.close"), () => { panel.hidden = true; }]]);
}
function endJob(won) {
  if (!job) return; for (const m of job.marks) props.remove(m);
  if (job.animal) { animals.group.remove(job.animal.mesh); animals.list.splice(animals.list.indexOf(job.animal), 1); }
  if (won) { const d = store.get(); d.coins += job.def.pay; d.jobs++; store.set(d); sfx("tierup"); if (window.confetti && !NP.reduce) window.confetti({ particleCount: 90, spread: 70 }); toast(t("cl.done") + " +" + job.def.pay); try { NP.cards.addXp(NP.cards.state().eq, 5, "city"); } catch (e) { /* optional */ } }
  else { sfx("hit"); toast(t("cl.failed")); }
  job = null;
}
function startJob(w) {
  const pts = jobTargets(w.job, { x: w.home.x, z: w.home.z }, animals), def = JOBS[w.job], all = ["garden", "harvest", "clean"].includes(w.job);
  job = { type: w.job, def, pts, i: 0, time: def.time, all, left: pts.length, marks: [], animal: null };
  const color = { garden: 0x5cc8ff, harvest: 0xffb938, clean: 0x46d17a }[w.job] || 0xffd24a;
  job.marks = all ? pts.map(p => beacon(p.x, p.z, color)) : [beacon(pts[0].x, pts[0].z, color, true)];
  if (w.job === "rescue") { job.animal = animals.add("dog", pts[0].x, pts[0].z, .5, "#e8a317"); }
  toast(t("cl.go." + w.job)); sfx("energy");
}
function runJob(dt) {
  job.time -= dt;
  for (const m of job.marks) m.userData.gem.rotation.y += dt * 2;
  if (job.time <= 0) return endJob(false);
  if (job.all) {
    for (let k = job.marks.length - 1; k >= 0; k--) { const m = job.marks[k]; if (near(m.position, player.pos, car ? 3.5 : 2)) { burst(m.position.clone().setY(1), 0x7df9ff, 8); props.remove(m); job.marks.splice(k, 1); job.left--; sfx("click"); } }
    if (!job.marks.length) endJob(true);
    return;
  }
  const target = job.pts[job.i];
  if (!near(target, player.pos, car ? 5 : 2.8)) return;
  if (job.type === "taxi" && !car) { if (!job.warned) { job.warned = true; toast(t("cl.needCar")); } return; }
  job.i++; sfx("rare");
  if (job.i >= job.pts.length) return endJob(true);
  if (job.type === "rescue") { job.animal.follow = true; toast(t("cl.found")); }
  else if (job.type === "taxi") toast(t("cl.aboard"));
  else toast(t("cl.next"));
  job.marks[0].position.set(job.pts[job.i].x, 0, job.pts[job.i].z);
}
/* shop: city coins are earned by working and have no money value */
function applyWear() {
  const d = store.get(), u = player.mesh.userData, item = SHOP.find(x => x.id === d.wear.color), body = item ? shirt(item.value) : MATS.blue;
  u.torso.material = body; u.arms.forEach(a => { a.children[0].material = body; });
  worn.forEach(o => u.inner.remove(o)); worn = []; if (d.wear.hat) { const h = hatMesh(d.wear.hat, shirt); u.inner.add(h); worn.push(h); }
  if (pet) { animals.group.remove(pet.mesh); animals.list.splice(animals.list.indexOf(pet), 1); pet = null; }
  if (d.wear.pet) { pet = animals.add(d.wear.pet, player.pos.x - 1.5, player.pos.z - 1.5, 1, d.wear.pet === "dog" ? "#f0c27b" : "#2f2f34"); pet.follow = true; }
}
function shop() {
  const d = store.get(), grid = el("div", "cw-levels");
  SHOP.forEach(x => {
    const has = d.owned.includes(x.id), on = d.wear[x.kind] === x.id, b = el("button", "cw-level", t("cl.item." + x.id)); b.type = "button";
    b.appendChild(el("span", "", on ? t("cl.wearing") : has ? t("cl.wear") : x.price + " " + t("cl.coins")));
    b.disabled = !has && d.coins < x.price;
    b.addEventListener("click", () => { const now = store.get(); if (!now.owned.includes(x.id)) { if (now.coins < x.price) return; now.coins -= x.price; now.owned.push(x.id); now.wear[x.kind] = x.id; sfx("rare"); } else now.wear[x.kind] = now.wear[x.kind] === x.id ? null : x.id; store.set(now); applyWear(); shop(); });
    grid.appendChild(b);
  });
  card(t("cl.shop") + " · " + d.coins + " " + t("cl.coins"), [el("p", "note", t("cl.shopHow")), grid], [[t("sh.close"), () => { panel.hidden = true; }, true]]);
}
function leaveLife() {
  clearMarks(); if (car) { exitCar(); traffic.cars.forEach(c => { c.parked = false; }); } if (job) { for (const m of job.marks) props.remove(m); if (job.animal) { animals.group.remove(job.animal.mesh); animals.list.splice(animals.list.indexOf(job.animal), 1); } job = null; }
  for (const o of [...props.children]) props.remove(o);
  hint.textContent = ""; hud.classList.remove("life"); useLabel("cw.wake");
}
const useLabel = key => { const b = acts.querySelector(".cw-wake"); b.dataset.k = key; b.textContent = t(key); };
/* shared by City Life and the Open City */
function beginLife() {
  useLabel("cl.use"); game.life = true; player.max = player.hp = 100; player.energy = 100; player.pos.set(rand(-4, 4), 0, rand(-4, 4)); player.vel.set(0, 0, 0); player.jumps = 0; player.yaw = 0; camYaw = Math.PI; camPitch = .38; view = 0; player.mesh.visible = true;
  for (let k = 0; k < (touch ? 16 : 28); k++) addCitizen();
  spots.length = 0; PLACE_AT.forEach((p, i) => addSpot("place", i + 1, p[0], p[1])); LESSON_AT.forEach((p, i) => addSpot("lesson", i + 1, p[0], p[1])); spots.forEach(s => { if (s.found) markSpot(s); });
  applyWear(); panel.hidden = true; hud.classList.add("on", "life"); document.body.classList.add("fighting"); host.scrollIntoView({ block: "center" });
}
function enterLife() {
  leaveCity(); leaveLife(); clearLevel(); finds = new Set(store.get().finds || []);
  game = { online: false, over: false, perks: {}, time: 0, woken: 0, score: 0, hits: 0, i: 0, level: {} };
  beginLife(); toast(t("cl.welcome"));
}
function updateLife(dt) {
  if (game.nw) { newWorld.update(dt, player.pos); const n = context(); hint.textContent = n ? (touch ? "" : "E · ") + n.text : ""; return; }
  if (job) runJob(dt);
  for (const s of spots) {
    s.gem.rotation.y += dt * 1.6;
    const inside = Math.hypot(player.pos.x - s.g.position.x, player.pos.z - s.g.position.z) < 2 && Math.abs(player.pos.y - s.g.position.y) < 2.5;
    if (inside && !s.inside && panel.hidden && !car) showSpot(s);
    s.inside = inside;
  }
  const c = context(); hint.textContent = c ? (touch ? "" : "E · ") + c.text : "";
}
function drawMap() {
  const g = map.getContext("2d"), s = 140 / 150, X = v => 70 + (v.x - player.pos.x) * s, Z = v => 70 + (v.z - player.pos.z) * s;
  g.clearRect(0, 0, 140, 140); g.fillStyle = "rgba(20,40,30,.82)"; g.fillRect(0, 0, 140, 140);
  g.fillStyle = "#59647c"; for (const b of buildings) if (Math.abs(b.x - player.pos.x) < 85 && Math.abs(b.z - player.pos.z) < 85) g.fillRect(70 + (b.x - b.w - player.pos.x) * s, 70 + (b.z - b.w - player.pos.z) * s, b.w * 2 * s, b.w * 2 * s);
  g.fillStyle = "#3aa0e8"; for (const l of world.lakes) { g.beginPath(); g.arc(X(l), Z(l), l.r * s, 0, 7); g.fill(); }
  const dot = (v, c, r) => { g.fillStyle = c; g.beginPath(); g.arc(clamp(X(v), 4, 136), clamp(Z(v), 4, 136), r, 0, 7); g.fill(); };
  for (const v of traffic.cars) if (near(v.mesh.position, player.pos, 72)) dot(v.mesh.position, "#f5f5f5", 1.6);
  if (game.life) { for (const w of workers.list) if (w.job && near(w.mesh.position, player.pos, 72)) dot(w.mesh.position, "#ffd24a", 3); for (const x of spots) if (!x.found && near(x.g.position, player.pos, 72)) dot(x.g.position, x.kind === "place" ? "#ff4fd8" : "#46d17a", 3); }
  for (const c of crowd) if (near(c.pos, player.pos, 72)) dot(c.pos, c.awake ? "#7df9ff" : "#9aa0aa", 2);
  for (const x of shards) dot(x.mesh.position, "#ff4fd8", 3); for (const x of towers) dot(x.mesh.position, "#ff9d3c", 4);
  for (const a of agents) dot(a.pos, "#ff4d5e", 3); if (boss) dot(boss.pos, "#ff4d5e", 6);
  for (const o of others.values()) dot(o.mesh.position, "#7df9ff", 4); if (job) for (const m of job.marks) dot(m.position, "#fff35c", 4);
  dot(player.pos, "#ffd24a", 4);
}
function lifeHud() {
  if (game.nw) return newHud();
  const d = store.get(); purse.textContent = d.coins + " " + t("cl.coins");
  const clock = String(Math.floor(sky.hour)).padStart(2, "0") + ":00";
  if (job) { objective.textContent = t("cl.job." + job.type) + (job.all ? " · " + (job.pts.length - job.left) + "/" + job.pts.length : "") + " · " + Math.max(0, Math.ceil(job.time)) + "s"; sub.textContent = t("cl.go." + job.type); }
  else { const places = spots.filter(x => x.kind === "place" && x.found).length, lessons = spots.filter(x => x.kind === "lesson" && x.found).length;
    objective.textContent = (net ? t("ct.online") + " " + net.online + " · " : "") + t("ct.place") + " " + places + "/12 · " + t("ct.lesson") + " " + lessons + "/6";
    sub.textContent = clock + (sky.raining ? " · " + t("cl.rain") : "") + (net ? " · " + t("ct.together") + " " + net.awake : " · " + t("cl.find")); }
  bossBar.hidden = true; drawMap();
}

/* ================================================================ the Open City (online) ================================ */
const DB = window.NPDB, CONTENT = window.NPCME_CITY_CONTENT;
const others = new Map(), spots = [];
let net = null;
const L2 = () => NP.lang === "ar" ? "ar" : "en";
function label(text, color, size) {
  const c = document.createElement("canvas"), g = c.getContext("2d"); g.font = "700 34px sans-serif";
  c.width = Math.min(512, Math.ceil(g.measureText(text).width) + 28); c.height = 52;
  g.font = "700 34px sans-serif"; g.fillStyle = "rgba(5,8,16,.72)"; g.fillRect(0, 0, c.width, 52); g.fillStyle = color || "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, c.width / 2, 27, c.width - 12);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false })); s.scale.set(c.width / 52 * (size || .5), size || .5, 1); return s;
}
function unsprite(obj, s) { if (s) { obj.remove(s); s.material.map.dispose(); s.material.dispose(); } }
const EMO = { awake: "AWAKE", love: "LOVE", laugh: "HA HA", fire: "FIRE", wow: "WOW!", sad: "...", clap: "BRAVO", zzz: "Zzz" };
const EMO_ICON = { awake: "sparkle", love: "heart", fire: "flame", clap: "star" };
/* fixed places: same for everyone */
const PLACE_AT = [[-70, -50], [-30, -70], [30, -50], [70, -70], [-50, -10], [10, -30], [50, 10], [-70, 30], [-10, 50], [30, 30], [-30, 90], [90, 50]];
const LESSON_AT = [[0, -10], [0, 10], [-50, 30], [50, -30], [30, 70], [-30, -30]];
function addSpot(kind, i, x, z) {
  const color = kind === "place" ? 0xff4fd8 : 0x46d17a, g = new THREE.Group(); g.position.set(x, floorAt(x, z, 99), z);
  const gem = new THREE.Mesh(kind === "place" ? new THREE.OctahedronGeometry(.7) : new THREE.TorusKnotGeometry(.42, .14, 48, 8), glow(color)); gem.position.y = 1.7;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 24, 5), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .22 })); beam.position.y = 12;
  g.add(gem, beam); dyn.add(g); spots.push({ kind, i, g, gem, beam, found: finds.has(kind + i), inside: false });
}
function markSpot(s) { s.found = true; finds.add(s.kind + s.i); if (!net) { const d = store.get(); d.finds = [...finds]; store.set(d); } s.beam.visible = false; s.gem.material = glow(0x5a6478); }
function showSpot(s) {
  const box = el("div", "cw-card"), close = () => { panel.hidden = true; panel.textContent = ""; };
  const done = () => { if (s.found) return; markSpot(s); sfx("rare"); if (window.confetti && !NP.reduce) window.confetti({ particleCount: 60, spread: 60 }); if (net) DB.rpc("city_find", { k: s.kind, i: s.i }).catch(() => {}); };
  if (s.kind === "place") {
    const c = CONTENT.places[s.i - 1][L2()]; box.append(el("span", "eyebrow", t("ct.place") + " " + s.i + "/12"), el("h2", "", c[0]), el("p", "", c[1])); done();
  } else {
    const L = CONTENT.lessons[s.i - 1], c = L[L2()]; box.append(el("span", "eyebrow", t("ct.lesson") + " " + s.i + "/6"), el("p", "", c[0]));
    const out = el("p", "tag", "");
    c[1].forEach((option, k) => { const b = el("button", "cw-level", option); b.type = "button"; b.addEventListener("click", () => { if (k === L.ok) { out.textContent = t("ct.right"); b.classList.add("ok"); done(); } else { out.textContent = t("ct.wrong"); sfx("hit"); } }); box.appendChild(b); });
    box.appendChild(out);
  }
  const b = el("button", "btn", t("sh.close")); b.type = "button"; b.addEventListener("click", close); box.appendChild(b);
  panel.textContent = ""; panel.appendChild(box); panel.hidden = false;
}
/* chat, emotes, voice */
const chatBox = el("div", "ct-chat"), chatLog = el("div", "ct-log"), chatForm = el("form", "ct-form"), chatIn = el("input"), chatGo = el("button", ""), tools = el("div", "ct-tools");
chatIn.type = "text"; chatIn.maxLength = 120; chatIn.setAttribute("dir", "auto"); chatGo.type = "submit"; chatGo.innerHTML = NP.icon("arrow"); chatGo.setAttribute("aria-label", "Send"); chatForm.append(chatIn, chatGo); chatBox.append(chatLog, chatForm, tools); chatBox.hidden = true; hud.appendChild(chatBox);
const fail = e => { const k = "er." + (e && e.message); toast(t(k, "") || t("er.server")); };
chatForm.addEventListener("submit", e => { e.preventDefault(); const v = chatIn.value.trim(); if (!v || !net) return; chatIn.value = ""; DB.rpc("city_say", { b: v }).then(() => tickCity(true)).catch(fail); });
function buildTools() {
  tools.textContent = ""; chatIn.placeholder = t("ct.say"); chatIn.setAttribute("aria-label", t("ct.say"));
  Object.keys(EMO).forEach(k => { const b = el("button", "", EMO_ICON[k] ? "" : EMO[k]); b.type = "button"; if (EMO_ICON[k]) b.innerHTML = NP.icon(EMO_ICON[k]); b.setAttribute("aria-label", "NPC " + k); b.addEventListener("click", () => { DB.rpc("city_emote", { e: k }).catch(fail); emoteOn(player.mesh, k); }); tools.appendChild(b); });
  const voice = el("button", "ct-voice", t("ct.voice")); voice.type = "button"; voice.addEventListener("click", () => { if (net && confirm(t("ct.voiceSure"))) window.open("https://meet.jit.si/npcme-city-" + encodeURIComponent(net.voice) + "#config.startWithVideoMuted=true", "_blank", "noopener"); });
  const leave = el("button", "ct-voice", t("ct.leave")); leave.type = "button"; leave.addEventListener("click", menu); tools.append(voice, leave);
}
function say(handle, body) {
  const row = el("div", "ct-line"), who = el("b", "", "@" + handle + " "), text = el("span", "", body); row.append(who, text);
  if (handle !== net.me) { const r = el("button", ""); r.type = "button"; r.innerHTML = NP.icon("shield"); r.setAttribute("aria-label", t("pb.report")); r.title = t("pb.report"); r.addEventListener("click", () => DB.rpc("city_report", { h: handle }).then(() => toast(t("pb.reported"))).catch(fail)); row.appendChild(r); }
  chatLog.appendChild(row); while (chatLog.children.length > 30) chatLog.firstChild.remove(); chatLog.scrollTop = chatLog.scrollHeight;
  const mesh = handle === net.me ? player.mesh : (others.get(handle) || {}).mesh;
  if (mesh) { unsprite(mesh, mesh.userData.bubble); const s = label(body.slice(0, 40), "#7df9ff", .55); s.position.y = 3.35; mesh.add(s); mesh.userData.bubble = s; mesh.userData.bubbleUntil = performance.now() + 6000; }
}
function emoteOn(mesh, k) { unsprite(mesh, mesh.userData.emote); const s = label(EMO[k] || "AWAKE", "#ffd24a", .9); s.position.y = 4; mesh.add(s); mesh.userData.emote = s; mesh.userData.emoteUntil = performance.now() + 3500; mesh.userData.emoteKey = k; }

function enterCity() {
  if (!DB || !DB.rpc) return card(t("ct.title"), [el("p", "", t("er.upgrade"))], [[t("cw.menu"), menu]]);
  DB.me().then(me => {
    if (!me) return card(t("ct.title"), [el("p", "", t("ct.signIn"))], [[t("pn.signTitle"), () => { location.href = "account.html"; }, true], [t("cw.menu"), menu]]);
    return DB.rpc("city_join").then(j => {
      leaveLife(); clearLevel(); net = { me: j.me, voice: j.voice, after: j.after, online: 1, awake: 0, timer: 0, busy: false, limit: 160 };
      finds = new Set(j.finds.map(f => f[0] + f[1]));
      game = { online: true, over: false, perks: {}, time: 0, woken: 0, score: 0, hits: 0, i: 0, level: {} };
      chatLog.textContent = ""; buildTools(); chatBox.hidden = false; bars.hidden = true; beginLife(); hud.classList.add("online");
      toast(t("ct.welcome")); setTimeout(() => { if (net) toast(t("cw.look")); }, 2600); tickCity();
    });
  }).catch(e => card(t("ct.title"), [el("p", "", t("er." + e.message, "") || t("er.server"))], [[t("cw.menu"), menu]]));
}
function leaveCity() {
  if (!net) return; clearTimeout(net.timer); net = null; others.clear(); spots.length = 0; unsprite(player.mesh, player.mesh.userData.bubble); unsprite(player.mesh, player.mesh.userData.emote); player.mesh.userData.bubble = player.mesh.userData.emote = null;
  chatBox.hidden = true; bars.hidden = false; hud.classList.remove("online"); DB.rpc("city_leave").catch(() => {});
}
/* about once a second; the screen smooths the movement in between */
function tickCity(now) {
  const me = net; if (!me || (me.busy && !now)) return; clearTimeout(me.timer); me.busy = true;
  const again = () => { me.busy = false; if (net === me) me.timer = setTimeout(tickCity, 1100); };
  if (document.hidden) return again();
  DB.rpc("city_tick", { px: clamp(player.pos.x, -me.limit, me.limit), py: player.pos.y, pz: clamp(player.pos.z, -me.limit, me.limit), pyaw: Math.atan2(Math.sin(player.yaw), Math.cos(player.yaw)), after: me.after }).then(d => {
    if (net !== me) return;
    me.online = d.online; me.awake = d.awake;
    const seen = new Set();
    d.players.forEach(a => {
      const [h, x, y, z, yaw, em, badges] = a; seen.add(h);
      let o = others.get(h);
      if (!o) { const mesh = humanoid(MATS.blue, MATS.headAwake, .95), tag = label("@" + h + ((badges || []).length ? " · " + t("tb." + badges[0]) : ""), "#fff", .45); tag.position.y = 2.75; mesh.add(tag); mesh.position.set(x, y, z); dyn.add(mesh); o = { mesh, to: new THREE.Vector3(x, y, z), yaw }; others.set(h, o); toast("@" + h + " " + t("ct.joined")); }
      o.to.set(x, y, z); o.yaw = yaw; if (em && o.mesh.userData.emoteKey !== em) emoteOn(o.mesh, em); if (!em) o.mesh.userData.emoteKey = null;
    });
    for (const [h, o] of others) if (!seen.has(h)) { dyn.remove(o.mesh); others.delete(h); }
    d.chat.forEach(c => { if (c[0] > me.after) { me.after = c[0]; say(c[1], c[2]); if (c[1] !== me.me) sfx("flip"); } });
    again();
  }).catch(e => { if (e.message === "banned" || e.message === "signin") { fail(e); menu(); return; } if (e.message === "invalid") me.limit = 100; /* database not upgraded yet: others see you at the old city edge */ again(); });
}
function updateCity(dt) {
  const now = performance.now();
  for (const o of others.values()) {
    const m = o.mesh, before = m.position.clone(), real = Math.min(1, (now - (o.at || now)) / 1000); o.at = now; if (m.position.distanceTo(o.to) > 25) m.position.copy(o.to); else m.position.lerp(o.to, 1 - Math.exp(-real * 3.2));
    const v = before.setY(0).distanceTo(m.position.clone().setY(0)) / Math.max(dt, .001);
    m.rotation.y += Math.atan2(Math.sin(o.yaw - m.rotation.y), Math.cos(o.yaw - m.rotation.y)) * Math.min(1, dt * 8);
    animate(m, v, dt, m.position.y > floorAt(m.position.x, m.position.z, m.position.y) + .2);
  }
  for (const m of [player.mesh, ...[...others.values()].map(o => o.mesh)]) {
    const u = m.userData; if (u.bubble && now > u.bubbleUntil) { unsprite(m, u.bubble); u.bubble = null; } if (u.emote && now > u.emoteUntil) { unsprite(m, u.emote); u.emote = null; }
  }
}
addEventListener("pagehide", leaveCity);

/* crowd, and in the city modes everything you can do there */
function updateShared(dt, moving) {
  const p = player;
  const followers = crowd.filter(c => c.follow);
  crowd.forEach((c, idx) => {
    const far = Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z);
    if (far > 95 && !c.follow) { const q = roadSpot(40); const alongX = Math.abs(c.dir.x) > .5; c.pos.set(alongX ? q.x : Math.round((q.x + HALF) / CELL) * CELL - HALF, 0, alongX ? Math.round((q.z + HALF) / CELL) * CELL - HALF : q.z); }
    c.mesh.visible = far < 70; if (far > 70 && !c.follow) { c.pos.addScaledVector(c.dir, (c.awake ? 0 : 1.8) * dt); return; }
    let v = 0;
    if (c.follow) {
      const k = followers.indexOf(c), a = p.yaw + Math.PI + (k % 4 - 1.5) * .5, d = 2.4 + Math.floor(k / 4) * 1.6;
      tmp.set(p.pos.x + Math.sin(a) * d, 0, p.pos.z + Math.cos(a) * d).sub(c.pos).setY(0); const dist = tmp.length();
      if (dist > 35) c.pos.set(p.pos.x, 0, p.pos.z + 1.5);
      else if (dist > .4) { v = Math.min(9.5, dist * 3); tmp.normalize(); c.pos.addScaledVector(tmp, v * dt); c.mesh.rotation.y = Math.atan2(tmp.x, tmp.z); collide(c.pos, .4, 0); }
    } else {
      v = c.awake ? 0 : 1.8; c.pos.addScaledVector(c.dir, v * dt);
      if (Math.abs(c.pos.x) > HALF || Math.abs(c.pos.z) > HALF) { c.dir.negate(); c.pos.addScaledVector(c.dir, .6); }
      if (!c.awake) c.mesh.rotation.y = Math.atan2(c.dir.x, c.dir.z);
    }
    animate(c.mesh, v, dt, false);
  });

  if (game.life) { updateLife(dt); if (net) updateCity(dt); for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.life -= dt; b.v.y -= 12 * dt; b.mesh.position.addScaledVector(b.v, dt); if (b.life <= 0) { dyn.remove(b.mesh); bits.splice(i, 1); } } }
  return followers;
}

/* ---------- camera and loop ---------- */
const look = new THREE.Vector3(), want = new THREE.Vector3();
function aim(dt) {
  if (view === 1) { /* through the child's own eyes: turn a full circle and look up at the sky */
    camera.position.set(player.pos.x, player.pos.y + 1.95, player.pos.z);
    camera.lookAt(player.pos.x - Math.sin(camYaw) * Math.cos(camPitch), player.pos.y + 1.95 - Math.sin(camPitch), player.pos.z - Math.cos(camYaw) * Math.cos(camPitch));
    player.yaw = camYaw + Math.PI; sun.position.set(player.pos.x + 20, 45, player.pos.z + 12); sun.target.position.copy(player.pos); return;
  }
  const dist = view === 2 ? zoom * 3 : zoom;
  look.set(player.pos.x, player.pos.y + 1.8, player.pos.z);
  let k = 1;
  /* pull the camera in if a building is in the way */
  for (let s = 1; s <= 10; s++) {
    const f = s / 10, x = look.x + Math.sin(camYaw) * Math.cos(camPitch) * dist * f, y = look.y + Math.sin(camPitch) * dist * f, z = look.z + Math.cos(camYaw) * Math.cos(camPitch) * dist * f;
    if (solids.some(b => y < b.h + .3 && Math.abs(x - b.x) < b.w + .3 && Math.abs(z - b.z) < b.w + .3)) { k = Math.max(.18, (s - 1) / 10); break; }
  }
  want.set(look.x + Math.sin(camYaw) * Math.cos(camPitch) * dist * k, look.y + Math.sin(camPitch) * dist * k, look.z + Math.cos(camYaw) * Math.cos(camPitch) * dist * k);
  if (camPitch < 0) look.y -= camPitch * 14; /* look up */
  want.y = Math.max(.6, want.y);
  camera.position.lerp(want, Math.min(1, dt * 12)); camera.lookAt(look);
  sun.position.set(player.pos.x + 20, 45, player.pos.z + 12); sun.target.position.copy(player.pos);
}
function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(host);
let last = performance.now(), idle = 0, visible = true, clock = 0;
const origin = new THREE.Vector3();
new IntersectionObserver(x => { visible = x[0].isIntersecting; }).observe(host);
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  requestAnimationFrame(frame);
  if (!visible || document.hidden) return;
  clock += dt;
  const playing = game && !game.over, focus = playing ? player.pos : origin;
  if (playing && game.nw) { scene.background = newBg; scene.fog.color.copy(newBg); sun.intensity = 1.7; sun.color.set(0xffd9f0); hemi.intensity = 1.35; sun.position.set(focus.x + 20, 45, focus.z + 12); sun.target.position.copy(focus); }
  else sky.update(dt, focus, collapse ? .77 : playing && !game.life ? CHAPTERS[game.level.chapter].hour : playing ? undefined : .4);
  if (collapse) runCollapse(dt);
  traffic.update(dt, playing && !car ? player.pos : null); animals.update(dt, focus, clock); workers.update(dt, focus, clock, animate);
  if (playing) { update(dt); drawHud(); aim(dt); }
  else {
    idle += dt; if (!game) { camera.position.set(Math.sin(idle * .06) * 70, 34, Math.cos(idle * .06) * 70); camera.lookAt(0, 6, 0); }
  }
  renderer.render(scene, camera);
}
const full = $("#cityFull");
if (full) { if (!document.fullscreenEnabled) full.hidden = true; full.addEventListener("click", () => { if (document.fullscreenElement) document.exitFullscreen(); else $("#cityWrap").requestFullscreen().catch(() => {}); }); }
NP.onLang(() => { camLabels(); acts.querySelectorAll("button").forEach(b => { b.textContent = t(b.dataset.k); }); if (!game || game.over) menu(); else if (game.online) buildTools(); });
NP.init(); menu(); resize(); requestAnimationFrame(frame);
/* read-only peek used by automated tests */
window.NPCME_CITY = { mission: () => game && !game.life && { i: game.i, type: game.level.type, need: game.level.need, done: progress(), over: game.over, marks: marks.map(m => [m.x, m.z, !!m.found]) }, nw: () => game && game.nw && Object.assign(newWorld.progress(), { orb: newWorld.orbs()[0].toArray(), creature: (newWorld.creatures().find(c => c.friend === false) || { mesh: { position: { x: 0, z: 0 } } }).mesh.position, stoneList: newWorld.stones().map(x => [x.x, x.z, x.on]) }), jump2(i) { start(i); }, park(x, z) { if (car) { car.mesh.position.set(x, 0, z); car.speed = 0; } }, life: () => ({ car: !!car, speed: car ? car.speed : 0, job: job && { type: job.type, left: job.left, i: job.i, pts: job.all ? job.marks.map(m => [m.position.x, m.position.z]) : [[job.pts[job.i].x, job.pts[job.i].z]] }, coins: store.get().coins, hint: hint.textContent, cars: traffic.cars.map(c => [c.mesh.position.x, c.mesh.position.z]), workers: workers.list.map(w => [w.role, w.mesh.position.x, w.mesh.position.z]), animals: animals.list.length }), triangles: () => renderer.info.render.triangles, get cam() { return [camYaw, camPitch]; }, get online() { return net && { online: net.online, others: [...others.keys()], x: player.pos.x, z: player.pos.z, other: [...others.values()].map(o => [o.mesh.position.x, o.mesh.position.z]) }; }, go(x, z) { player.pos.set(x, 0, z); }, aim(y) { player.yaw = y; }, get state() { return game && { towers: towers.length, level: game.i, woken: game.woken, got: game.got, hp: player.hp, over: game.over, x: player.pos.x, y: player.pos.y, z: player.pos.z, agents: agents.length, crowd: crowd.length }; }, draws: () => renderer.info.render.calls, _test: { kill() { towers.splice(0).forEach(w => dyn.remove(w.mesh)); }, near() { const c = crowd.find(x => !x.awake); if (c) c.pos.set(player.pos.x + 1.5, 0, player.pos.z); }, win() { const n = game.level.need; game.woken = game.got = game.broken = game.done = n; game.time = Math.max(game.time, game.level.type === "survive" ? n : 0); game.bossDown = true; if (!["survive", "parade"].includes(game.level.type)) return; if (game.level.type === "parade") end(true); } } };
