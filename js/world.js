/* NPC: Wake City — a third-person 3D adventure. Everything is generated in code (no model or texture files).
   Wake the crowd, dodge the Agents, collect glitches, break the Script towers and face the Script itself. */
import * as THREE from "three";

const NP = window.NPCME, t = NP.t, $ = NP.$;
const host = $("#city"), hud = $("#cityHud"), panel = $("#cityPanel");
const touch = matchMedia("(pointer: coarse)").matches;
const sfx = n => { if (window.NPCME_SFX) window.NPCME_SFX.play(n); };
const store = { get() { return NP.LS.get("npcme_city", { unlocked: 0, stars: [0, 0, 0, 0, 0], best: 0 }); }, set(v) { NP.LS.set("npcme_city", v); } };
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- levels and upgrades ---------- */
const LEVELS = [
  { id: "blink", goal: "wake", need: 5, agents: 0, par: 60 },
  { id: "loop", goal: "shards", need: 8, agents: 2, par: 110 },
  { id: "agents", goal: "wake", need: 10, agents: 5, par: 130 },
  { id: "black", goal: "towers", need: 3, agents: 5, par: 120 },
  { id: "script", goal: "boss", need: 1, agents: 2, par: 150 }
];
const PERKS = ["speed", "health", "power", "rapid", "jump", "voice", "magnet"];

/* ---------- renderer and world ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: !touch, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.4 : 2));
renderer.shadowMap.enabled = !touch; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
host.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070a14); scene.fog = new THREE.Fog(0x070a14, 45, 150);
const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.1, 400);
scene.add(new THREE.HemisphereLight(0x9fc8ff, 0x1a1030, 1.15));
const sun = new THREE.DirectionalLight(0xbfd8ff, 1.6); sun.position.set(30, 50, 20);
if (!touch) { sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const s = sun.shadow.camera; s.left = s.bottom = -40; s.right = s.top = 40; s.far = 140; }
scene.add(sun, sun.target);

const CELL = 22, GRID = 7, HALF = CELL * GRID / 2, BLOCK = 12;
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
const buildings = [], pads = [];
const city = new THREE.Group(); scene.add(city);
function windowsTex(hue) {
  const x = canvasTex(64, 128, g => { g.fillStyle = "#0d111c"; g.fillRect(0, 0, 64, 128); for (let y = 6; y < 124; y += 12) for (let i = 6; i < 60; i += 12) { g.fillStyle = Math.random() < .35 ? "hsl(" + hue + ",80%," + (55 + Math.random() * 20) + "%)" : "#18202f"; g.fillRect(i, y, 7, 7); } });
  x.wrapS = x.wrapT = THREE.RepeatWrapping; return x;
}
const walls = [190, 45, 300, 210].map(h => windowsTex(h));
function buildCity() {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(CELL * GRID + 30, CELL * GRID + 30), mat(0x0f1320, { roughness: .6, metalness: .2 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; city.add(ground);
  const line = glow(0x1d6f86);
  for (let i = 0; i <= GRID; i++) {
    const p = -HALF + i * CELL;
    const a = new THREE.Mesh(new THREE.BoxGeometry(.18, .02, CELL * GRID), line); a.position.set(p, .02, 0); city.add(a);
    const b = new THREE.Mesh(new THREE.BoxGeometry(CELL * GRID, .02, .18), line); b.position.set(0, .02, p); city.add(b);
  }
  const heights = [3.2, 3.2, 5, 8, 12, 17, 23];
  let k = 0;
  for (let gx = 0; gx < GRID; gx++) for (let gz = 0; gz < GRID; gz++) {
    const cx = -HALF + gx * CELL + CELL / 2, cz = -HALF + gz * CELL + CELL / 2; k++;
    if (gx === 3 && gz === 3) continue;              /* the central plaza */
    if ((gx * 7 + gz * 3) % 9 === 0) { addPlaza(cx, cz); continue; }
    const h = heights[(gx * 5 + gz * 11 + k) % heights.length], w = BLOCK - ((k % 3));
    const tex = walls[k % walls.length].clone(); tex.needsUpdate = true; tex.repeat.set(w / 5, h / 8);
    const side = mat(0xffffff, { map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .45 }), roof = mat(0x1a2033);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), [side, side, roof, roof, side, side]); m.position.set(cx, h / 2, cz); m.castShadow = m.receiveShadow = !touch; city.add(m);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w + .25, .18, w + .25), glow([0x7df9ff, 0xff4fd8, 0xffd24a, 0x46d17a][k % 4])); trim.position.set(cx, h - .05, cz); city.add(trim);
    buildings.push({ x: cx, z: cz, w: w / 2, h });
    if (h <= 5 && k % 2) addPad(cx + w / 2 + 2.2, cz);   /* jump pad beside low roofs */
  }
  const sky = new THREE.BufferGeometry(), pts = [];
  for (let i = 0; i < 700; i++) pts.push(rand(-220, 220), rand(30, 160), rand(-220, 220));
  sky.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  city.add(new THREE.Points(sky, new THREE.PointsMaterial({ color: 0x9fd8ff, size: .6, fog: false })));
}
function addPlaza(x, z) {
  const d = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, .08, 32), mat(0x161c30)); d.position.set(x, .04, z); city.add(d);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78, post = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 3, 6), mat(0x222a40)), lamp = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), glow(0x7df9ff)); post.position.set(x + Math.cos(a) * 5, 1.5, z + Math.sin(a) * 5); lamp.position.set(post.position.x, 3.1, post.position.z); city.add(post, lamp); }
}
function addPad(x, z) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, .25, 20), glow(0x46d17a)); m.position.set(x, .13, z); city.add(m); pads.push({ x, z, mesh: m }); }
buildCity();

/* highest surface under a point, and pushing a circle out of walls it cannot climb */
function floorAt(x, z, y) { let f = 0; for (const b of buildings) if (Math.abs(x - b.x) < b.w && Math.abs(z - b.z) < b.w && y >= b.h - .6) f = Math.max(f, b.h); return f; }
function collide(p, r, y) {
  for (const b of buildings) {
    if (y >= b.h - .6) continue;
    const dx = p.x - b.x, dz = p.z - b.z, e = b.w + r;
    if (Math.abs(dx) < e && Math.abs(dz) < e) { if (e - Math.abs(dx) < e - Math.abs(dz)) p.x = b.x + Math.sign(dx || 1) * e; else p.z = b.z + Math.sign(dz || 1) * e; }
  }
  p.x = clamp(p.x, -HALF - 6, HALF + 6); p.z = clamp(p.z, -HALF - 6, HALF + 6);
}
/* a free spot on the roads */
function roadSpot(minDist) {
  for (let i = 0; i < 60; i++) {
    const along = rand(-HALF + 2, HALF - 2), lane = -HALF + Math.floor(rand(0, GRID + 1)) * CELL + rand(-2.5, 2.5), v = Math.random() < .5 ? new THREE.Vector3(along, 0, lane) : new THREE.Vector3(lane, 0, along);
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
  const roofs = buildings.filter(b => b.h <= 8), onRoof = i % 3 === 0 && roofs.length, b = onRoof ? roofs[(i * 7) % roofs.length] : null;
  const p = b ? new THREE.Vector3(b.x, b.h + 1.2, b.z) : roadSpot(15).setY(1.2);
  const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(.55), glow(0xff4fd8)); mesh.position.copy(p);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 30, 5), new THREE.MeshBasicMaterial({ color: 0xff4fd8, transparent: true, opacity: .25 })); beam.position.y = 15; mesh.add(beam);
  dyn.add(mesh); shards.push({ mesh });
}
function addTower(i) {
  const spots = [[-2, -2], [2, -1], [0, 2]], s = spots[i % 3], g = new THREE.Group();
  g.position.set(s[0] * CELL, 0, s[1] * CELL + (i === 2 ? 0 : CELL / 2) - (i === 2 ? 0 : CELL / 2));
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.5, 1, 9, 8), mat(0x3a1020, { emissive: 0x330008 })); pole.position.y = 4.5;
  const eye = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3), glow(0xff4d5e)); eye.position.y = 10; g.add(pole, eye); dyn.add(g);
  towers.push({ mesh: g, eye, hp: 6 });
}
function addBoss() {
  const mesh = humanoid(MATS.dark, MATS.headAgent, 3.6); mesh.position.set(0, 0, -2 * CELL); dyn.add(mesh);
  boss = { mesh, pos: mesh.position, hp: 60, max: 60, cool: 2, stun: 0 };
}
function burst(at, color, n) {
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.16, .16, .16), glow(color)); m.position.copy(at); dyn.add(m); bits.push({ mesh: m, v: new THREE.Vector3(rand(-4, 4), rand(1, 7), rand(-4, 4)), life: rand(.4, .9) }); }
}

/* ---------- actions ---------- */
function pulse() {
  if (!game || game.over || player.cool > 0 || player.energy < 12) return;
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
  if (!game || game.over) return;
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
  if (k === "KeyJ" && !e.repeat) pulse(); if (k === "KeyE" && !e.repeat) wake(); if ((k === "ShiftLeft" || k === "ShiftRight") && !e.repeat) dash();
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
[["jump", "cw.jump", jump], ["pulse", "cw.pulse", pulse], ["wake", "cw.wake", wake], ["dash", "cw.dash", dash]].forEach(a => { const b = el("button", "cw-" + a[0], t(a[1])); b.type = "button"; b.dataset.k = a[1]; b.addEventListener("pointerdown", e => { e.preventDefault(); a[2](); }); acts.appendChild(b); });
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

function progress() { const L = game.level; return L.goal === "wake" ? game.woken : L.goal === "shards" ? game.got : L.goal === "towers" ? game.broken : game.bossDown ? 1 : 0; }
function drawHud() {
  if (game.online) return drawCityHud();
  hp.style.width = player.hp / player.max * 100 + "%"; en.style.width = player.energy + "%";
  objective.textContent = t("cw.obj." + game.level.goal) + " " + progress() + "/" + game.level.need;
  sub.textContent = t("cw.l." + game.level.id) + " · " + Math.floor(game.time) + "s · " + game.score;
  bossBar.hidden = !boss; if (boss) bossFill.style.width = boss.hp / boss.max * 100 + "%";
  const g = map.getContext("2d"), s = 140 / (CELL * GRID + 12), P = v => [70 + v.x * s, 70 + v.z * s];
  g.clearRect(0, 0, 140, 140); g.fillStyle = "rgba(5,8,16,.72)"; g.fillRect(0, 0, 140, 140);
  g.fillStyle = "#26304a"; for (const b of buildings) g.fillRect(70 + (b.x - b.w) * s, 70 + (b.z - b.w) * s, b.w * 2 * s, b.w * 2 * s);
  const dot = (v, c, r) => { const p = P(v); g.fillStyle = c; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); };
  for (const c of crowd) dot(c.pos, c.awake ? "#7df9ff" : "#8a8f99", 2);
  for (const x of shards) dot(x.mesh.position, "#ff4fd8", 3); for (const x of towers) dot(x.mesh.position, "#ff9d3c", 4);
  for (const a of agents) dot(a.pos, "#ff4d5e", 3); if (boss) dot(boss.pos, "#ff4d5e", 6); dot(player.pos, "#ffd24a", 4);
}

/* ---------- level flow ---------- */
function card(title, body, buttons) {
  panel.textContent = ""; panel.hidden = false;
  const box = el("div", "cw-card"); box.appendChild(el("h2", "", title)); body.forEach(x => x && box.appendChild(x));
  const row = el("div", "row"); buttons.forEach(b => { const k = el("button", "btn" + (b[2] ? " pri" : ""), b[0]); k.type = "button"; k.addEventListener("click", b[1]); row.appendChild(k); }); box.appendChild(row); panel.appendChild(box);
}
function menu() {
  leaveCity(); clearLevel(); const s = store.get(); game = null; hud.classList.remove("on"); document.body.classList.remove("fighting");
  const list = el("div", "cw-levels");
  LEVELS.forEach((L, i) => {
    const b = el("button", "cw-level", (i + 1) + ". " + t("cw.l." + L.id)); b.type = "button"; b.disabled = i > s.unlocked;
    b.appendChild(el("span", "", i > s.unlocked ? "🔒" : "★".repeat(s.stars[i] || 0) + "☆".repeat(3 - (s.stars[i] || 0))));
    b.addEventListener("click", () => brief(i, {})); list.appendChild(b);
  });
  const online = el("button", "btn pri cw-online", t("ct.enter")); online.type = "button"; online.addEventListener("click", enterCity);
  card(t("cw.title"), [el("p", "", t("cw.intro")), online, el("p", "note", t("ct.enterHow")), list, el("p", "note", t(touch ? "cw.howTouch" : "cw.how")), el("p", "tag", t("cw.best") + " " + (s.best || 0))], []);
}
function brief(i, perks) { card(t("cw.l." + LEVELS[i].id), [el("p", "", t("cw.b." + LEVELS[i].id)), el("p", "note", t(touch ? "cw.howTouch" : "cw.how"))], [[t("cw.start"), () => start(i, perks), true], [t("cw.menu"), menu]]); }
function start(i, perks) {
  leaveCity(); clearLevel(); const L = LEVELS[i];
  game = { i, level: L, perks, time: 0, woken: 0, got: 0, broken: 0, score: 0, hits: 0, over: false, bossDown: false, spawn: 12, paused: false };
  player.max = perks.health ? 150 : 100; player.hp = player.max; player.energy = 100; player.pos.set(0, 0, 0); player.vel.set(0, 0, 0); player.yaw = 0; player.jumps = 0; player.hurt = 1.5; camYaw = Math.PI; camPitch = .38;
  const n = touch ? 24 : 40; for (let k = 0; k < n; k++) addCitizen();
  if (i === 0) for (let k = 0; k < 6; k++) { const c = crowd[k]; c.pos.set(Math.cos(k) * (7 + k), 0, Math.sin(k) * (7 + k)); }
  for (let k = 0; k < L.agents; k++) addAgent();
  if (L.goal === "shards") for (let k = 0; k < L.need; k++) addShard(k);
  if (L.goal === "towers") for (let k = 0; k < L.need; k++) addTower(k);
  if (L.goal === "boss") addBoss();
  panel.hidden = true; hud.classList.add("on"); document.body.classList.add("fighting"); toast(t("cw.b." + L.id)); setTimeout(() => { if (game && !game.over && !game.online) toast(t("cw.look")); }, 2600); host.scrollIntoView({ block: "center" });
}
function end(won) {
  game.over = true; document.body.classList.remove("fighting");
  const s = store.get(), i = game.i;
  let stars = 0;
  if (won) { stars = 1 + (player.hp > player.max / 2 ? 1 : 0) + (game.time <= game.level.par ? 1 : 0); game.score += Math.round(player.hp * 5 + Math.max(0, game.level.par - game.time) * 10); s.stars[i] = Math.max(s.stars[i] || 0, stars); s.unlocked = Math.max(s.unlocked, Math.min(LEVELS.length - 1, i + 1)); }
  s.best = Math.max(s.best || 0, game.score); store.set(s);
  try { const cs = NP.cards.state(); cs.best.city = Math.max(cs.best.city || 0, s.best); NP.cards.save(); if (won) NP.cards.addXp(cs.eq, 10 * stars, "city"); } catch (e) { /* card XP is optional */ }
  sfx(won ? "tierup" : "hit"); if (won && window.confetti && !NP.reduce) window.confetti({ particleCount: 120, spread: 80 });
  const score = el("p", "cw-stars", won ? "★".repeat(stars) + "☆".repeat(3 - stars) : "☆☆☆"), info = el("p", "", t("cw.score") + " " + game.score + " · " + Math.floor(game.time) + "s");
  const body = [score, info], buttons = [];
  if (won && i < LEVELS.length - 1) {
    body.push(el("p", "", t("cw.choose")));
    const pool = PERKS.filter(p => !game.perks[p]).sort(() => Math.random() - .5).slice(0, 3), row = el("div", "cw-perks"), had = game.perks;
    pool.forEach(p => { const b = el("button", "cw-level", t("cw.p." + p)); b.type = "button"; b.appendChild(el("span", "", t("cw.pd." + p))); b.addEventListener("click", () => brief(i + 1, Object.assign({}, had, { [p]: true }))); row.appendChild(b); });
    body.push(row);
  } else if (won) body.push(el("p", "", t("cw.finished")));
  buttons.push([t("cw.again"), () => start(i, game.perks), !won], [t("cw.menu"), menu]);
  buttons.push([t("sh.share"), () => NP.share({ text: t("cw.shareText") + " " + game.score, url: NP.abs("world.html") })]);
  card(t(won ? "cw.won" : "cw.lost"), body, buttons);
}

/* ---------- update ---------- */
const tmp = new THREE.Vector3();
function update(dt) {
  const p = player;
   game.time += dt; p.cool -= dt; p.hurt -= dt; p.energy = Math.min(100, p.energy + dt * 16);
  if (keys.KeyQ) camYaw += dt * 2.2; if (keys.KeyR) camYaw -= dt * 2.2;
  let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
  let iy = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y;
  const len = Math.hypot(ix, iy); if (len > 1) { ix /= len; iy /= len; }
  const speed = (game.perks.speed ? 10 : 8) * (p.dash > 0 ? 3.2 : 1);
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
  for (const d of pads) if (p.pos.y < .5 && Math.hypot(p.pos.x - d.x, p.pos.z - d.z) < 1.4) { p.vel.y = 17; p.jumps = 1; sfx("rare"); burst(p.pos, 0x46d17a, 12); }
  p.mesh.position.copy(p.pos); p.mesh.rotation.y = p.yaw; animate(p.mesh, moving * speed, dt, p.pos.y > floor + .05); halo.rotation.z += dt * 2;

  const followers = crowd.filter(c => c.follow);
  crowd.forEach((c, idx) => {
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

  if (game.online) return updateCity(dt);
  /* Agents hunt the child; awake followers slow them down (together is stronger) */
  for (let i = agents.length - 1; i >= 0; i--) {
    const a = agents[i]; a.stun -= dt; a.hit -= dt;
    tmp.copy(p.pos).sub(a.pos).setY(0); const d = tmp.length(); tmp.normalize();
    let v = 0;
    if (a.stun <= 0) {
      v = (d < 45 ? 4.6 + game.i * .35 : 2.2) * (followers.some(f => f.pos.distanceTo(a.pos) < 2.5) ? .5 : 1);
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
      if (agents.length < 4 && Math.random() < .5) addAgent(boss.pos.clone().add(new THREE.Vector3(3, 0, 0)));
    }
  }

  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; s.life -= dt; s.mesh.position.addScaledVector(s.v, dt); let dead = s.life <= 0;
    const q = s.mesh.position;
    if (!dead && buildings.some(b => q.y < b.h && Math.abs(q.x - b.x) < b.w && Math.abs(q.z - b.z) < b.w)) dead = true;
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
  if (!game.over && progress() >= game.level.need) end(true);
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
const PLACE_AT = [[-66, -55], [-22, -66], [22, -55], [66, -66], [-55, -11], [11, -22], [55, 11], [-66, 33], [-11, 44], [33, 33], [-33, 66], [66, 55]];
const LESSON_AT = [[0, -11], [0, 11], [-44, 22], [44, -22], [22, 66], [-22, -22]];
function addSpot(kind, i, x, z) {
  const color = kind === "place" ? 0xff4fd8 : 0x46d17a, g = new THREE.Group(); g.position.set(x, floorAt(x, z, 99), z);
  const gem = new THREE.Mesh(kind === "place" ? new THREE.OctahedronGeometry(.7) : new THREE.TorusKnotGeometry(.42, .14, 48, 8), glow(color)); gem.position.y = 1.7;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 24, 5), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .22 })); beam.position.y = 12;
  g.add(gem, beam); dyn.add(g); spots.push({ kind, i, g, gem, beam, found: net.finds.has(kind + i), inside: false });
}
function markSpot(s) { s.found = true; net.finds.add(s.kind + s.i); s.beam.visible = false; s.gem.material = glow(0x5a6478); }
function showSpot(s) {
  const box = el("div", "cw-card"), close = () => { panel.hidden = true; panel.textContent = ""; };
  const done = () => { if (s.found) return; markSpot(s); sfx("rare"); if (window.confetti && !NP.reduce) window.confetti({ particleCount: 60, spread: 60 }); DB.rpc("city_find", { k: s.kind, i: s.i }).catch(() => {}); };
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
      clearLevel(); net = { me: j.me, voice: j.voice, after: j.after, finds: new Set(j.finds.map(f => f[0] + f[1])), online: 1, awake: 0, timer: 0, busy: false };
      game = { online: true, over: false, perks: { magnet: false }, time: 0, woken: 0, score: 0, hits: 0, i: 0, level: {} };
      player.max = player.hp = 100; player.energy = 100; player.pos.set(rand(-4, 4), 0, rand(-4, 4)); player.vel.set(0, 0, 0); player.jumps = 0; camYaw = Math.PI;
      for (let k = 0; k < (touch ? 14 : 24); k++) addCitizen();
      spots.length = 0; PLACE_AT.forEach((p, i) => addSpot("place", i + 1, p[0], p[1])); LESSON_AT.forEach((p, i) => addSpot("lesson", i + 1, p[0], p[1])); spots.forEach(s => { if (s.found) markSpot(s); });
      chatLog.textContent = ""; buildTools(); chatBox.hidden = false; bars.hidden = true; panel.hidden = true; hud.classList.add("on"); hud.classList.add("online"); document.body.classList.add("fighting");
      toast(t("ct.welcome")); setTimeout(() => { if (net) toast(t("cw.look")); }, 2600); host.scrollIntoView({ block: "center" }); tickCity();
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
  DB.rpc("city_tick", { px: player.pos.x, py: player.pos.y, pz: player.pos.z, pyaw: Math.atan2(Math.sin(player.yaw), Math.cos(player.yaw)), after: me.after }).then(d => {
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
  }).catch(e => { if (e.message === "banned" || e.message === "signin") { fail(e); menu(); } else again(); });
}
function updateCity(dt) {
  const now = performance.now();
  for (const o of others.values()) {
    const m = o.mesh, before = m.position.clone(); if (m.position.distanceTo(o.to) > 25) m.position.copy(o.to); else m.position.lerp(o.to, Math.min(1, dt * 3.2));
    const v = before.setY(0).distanceTo(m.position.clone().setY(0)) / Math.max(dt, .001);
    m.rotation.y += Math.atan2(Math.sin(o.yaw - m.rotation.y), Math.cos(o.yaw - m.rotation.y)) * Math.min(1, dt * 8);
    animate(m, v, dt, m.position.y > floorAt(m.position.x, m.position.z, m.position.y) + .2);
  }
  for (const m of [player.mesh, ...[...others.values()].map(o => o.mesh)]) {
    const u = m.userData; if (u.bubble && now > u.bubbleUntil) { unsprite(m, u.bubble); u.bubble = null; } if (u.emote && now > u.emoteUntil) { unsprite(m, u.emote); u.emote = null; }
  }
  for (const s of spots) {
    s.gem.rotation.y += dt * 1.6;
    const inside = Math.hypot(player.pos.x - s.g.position.x, player.pos.z - s.g.position.z) < 2 && Math.abs(player.pos.y - s.g.position.y) < 2.5;
    if (inside && !s.inside && panel.hidden) showSpot(s);
    s.inside = inside;
  }
}
function drawCityHud() {
  const places = spots.filter(s => s.kind === "place" && s.found).length, lessons = spots.filter(s => s.kind === "lesson" && s.found).length;
  objective.textContent = t("ct.online") + " " + net.online + " · " + t("ct.place") + " " + places + "/12 · " + t("ct.lesson") + " " + lessons + "/6";
  sub.textContent = t("ct.together") + " " + net.awake; bossBar.hidden = true;
  const g = map.getContext("2d"), s = 140 / (CELL * GRID + 12); g.clearRect(0, 0, 140, 140); g.fillStyle = "rgba(5,8,16,.72)"; g.fillRect(0, 0, 140, 140);
  g.fillStyle = "#26304a"; for (const b of buildings) g.fillRect(70 + (b.x - b.w) * s, 70 + (b.z - b.w) * s, b.w * 2 * s, b.w * 2 * s);
  const dot = (v, c, r) => { g.fillStyle = c; g.beginPath(); g.arc(70 + v.x * s, 70 + v.z * s, r, 0, 7); g.fill(); };
  for (const x of spots) if (!x.found) dot(x.g.position, x.kind === "place" ? "#ff4fd8" : "#46d17a", 3);
  for (const o of others.values()) dot(o.mesh.position, "#7df9ff", 4); dot(player.pos, "#ffd24a", 4);
}
addEventListener("pagehide", leaveCity);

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
    if (buildings.some(b => y < b.h + .3 && Math.abs(x - b.x) < b.w + .3 && Math.abs(z - b.z) < b.w + .3)) { k = Math.max(.18, (s - 1) / 10); break; }
  }
  want.set(look.x + Math.sin(camYaw) * Math.cos(camPitch) * dist * k, look.y + Math.sin(camPitch) * dist * k, look.z + Math.cos(camYaw) * Math.cos(camPitch) * dist * k);
  if (camPitch < 0) look.y -= camPitch * 14; /* look up */
  want.y = Math.max(.6, want.y);
  camera.position.lerp(want, Math.min(1, dt * 12)); camera.lookAt(look);
  sun.position.set(player.pos.x + 20, 45, player.pos.z + 12); sun.target.position.copy(player.pos);
}
function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(host);
let last = performance.now(), idle = 0, visible = true;
new IntersectionObserver(x => { visible = x[0].isIntersecting; }).observe(host);
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  requestAnimationFrame(frame);
  if (!visible || document.hidden) return;
  if (game && !game.over) { update(dt); drawHud(); aim(dt); }
  else {
    idle += dt; if (!game) { camera.position.set(Math.sin(idle * .08) * 55, 30, Math.cos(idle * .08) * 55); camera.lookAt(0, 4, 0); }
  }
  renderer.render(scene, camera);
}
const full = $("#cityFull");
if (full) { if (!document.fullscreenEnabled) full.hidden = true; full.addEventListener("click", () => { if (document.fullscreenElement) document.exitFullscreen(); else $("#cityWrap").requestFullscreen().catch(() => {}); }); }
NP.onLang(() => { camLabels(); acts.querySelectorAll("button").forEach(b => { b.textContent = t(b.dataset.k); }); if (!game || game.over) menu(); else if (game.online) buildTools(); });
NP.init(); menu(); resize(); requestAnimationFrame(frame);
/* read-only peek used by automated tests */
window.NPCME_CITY = { get cam() { return [camYaw, camPitch]; }, get online() { return net && { online: net.online, others: [...others.keys()], x: player.pos.x, z: player.pos.z, other: [...others.values()].map(o => [o.mesh.position.x, o.mesh.position.z]) }; }, go(x, z) { player.pos.set(x, 0, z); }, get state() { return game && { level: game.i, woken: game.woken, got: game.got, hp: player.hp, over: game.over, x: player.pos.x, y: player.pos.y, z: player.pos.z, agents: agents.length, crowd: crowd.length }; }, draws: () => renderer.info.render.calls, _test: { near() { const c = crowd.find(x => !x.awake); if (c) c.pos.set(player.pos.x + 1.5, 0, player.pos.z); }, win() { game.woken = game.got = game.broken = game.level.need; game.bossDown = true; } } };
