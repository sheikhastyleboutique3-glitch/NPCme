/* City life for Wake City: districts, nature, day and night, traffic, animals, working NPCs, jobs and a shop.
   Everything is generated in code. Static scenery is merged into a few meshes so phones can cope. */
import * as THREE from "three";

export const CELL = 20, GRID = 13, HALF = CELL * GRID / 2;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* same city for everyone: decisions come from a fixed seed, not Math.random */
function seeded(n) { let s = n % 2147483647 || 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }

/* ---------- geometry merging ---------- */
const BOX = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), CYL = new THREE.CylinderGeometry(.5, .5, 1, 8).toNonIndexed(), CONE = new THREE.ConeGeometry(.5, 1, 8).toNonIndexed(), PYR = new THREE.ConeGeometry(.707, 1, 4).toNonIndexed(), BALL = new THREE.IcosahedronGeometry(.5, 1), PLANE = new THREE.PlaneGeometry(1, 1).toNonIndexed();
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), NM = new THREE.Matrix3(), V = new THREE.Vector3();
class Batch {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uv = []; }
  add(geo, x, y, z, sx, sy, sz, color, ry, rx, rz, uvx, uvy) {
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx || 0, ry || 0, rz || 0)), S.set(sx, sy, sz)); NM.getNormalMatrix(M); C.set(color);
    const p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i).applyMatrix4(M); this.pos.push(V.x, V.y, V.z);
      V.fromBufferAttribute(n, i).applyMatrix3(NM).normalize(); this.nor.push(V.x, V.y, V.z);
      this.col.push(C.r, C.g, C.b); this.uv.push(u.getX(i) * (uvx || 1), u.getY(i) * (uvy || 1));
    }
  }
  mesh(material, shadow) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = !!shadow; return m;
  }
}
const vmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: .04 });
function canvasTex(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function facade(wall, glass, lit, seed) {
  const r = seeded(seed), day = canvasTex(64, 128, g => { g.fillStyle = wall; g.fillRect(0, 0, 64, 128); for (let y = 6; y < 124; y += 16) for (let x = 5; x < 60; x += 15) { g.fillStyle = "#3b4654"; g.fillRect(x - 1, y - 1, 11, 11); g.fillStyle = glass; g.fillRect(x, y, 9, 9); g.fillStyle = "rgba(255,255,255,.28)"; g.fillRect(x, y, 4, 9); } });
  const r2 = seeded(seed + 7), night = canvasTex(64, 128, g => { g.fillStyle = "#000"; g.fillRect(0, 0, 64, 128); for (let y = 6; y < 124; y += 16) for (let x = 5; x < 60; x += 15) if (r2() < .42) { g.fillStyle = lit; g.fillRect(x, y, 9, 9); } });
  r();
  return new THREE.MeshStandardMaterial({ map: day, emissiveMap: night, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: .7, metalness: .08 });
}

/* ---------- layout ---------- */
function blockType(gx, gz) {
  if (gx === 6 && gz === 6) return "plaza";
  if (gx === 0 || gz === 0 || gx === GRID - 1 || gz === GRID - 1) return "forest";
  const key = gx + "," + gz;
  if (["2,2", "3,2", "10,9", "10,10"].includes(key)) return "lake";
  if (["1,10", "2,10", "1,11", "2,11", "3,11", "11,1"].includes(key)) return "farm";
  if (["8,6", "4,7", "6,3", "9,4", "3,5", "7,10"].includes(key)) return "park";
  if (key === "5,6") return "market";
  if (key === "7,5") return "site";
  const d = Math.max(Math.abs(gx - 6), Math.abs(gz - 6));
  return d <= 2 ? "downtown" : d === 3 ? "midtown" : "houses";
}
export const center = g => -HALF + g * CELL + CELL / 2;
const blocks = []; for (let gx = 0; gx < GRID; gx++) for (let gz = 0; gz < GRID; gz++) blocks.push({ gx, gz, x: center(gx), z: center(gz), type: blockType(gx, gz) });
const of = t => blocks.filter(b => b.type === t);

export function buildWorld(scene, touch) {
  const buildings = [], pads = [], lakes = [], trees = [], chunks = new Map(), city = new THREE.Group(); scene.add(city);
  const walls = [facade("#b9ad9c", "#5f7f9c", "#ffd98a", 11), facade("#8b5f4d", "#47606e", "#ffcf70", 23), facade("#5a6f86", "#8fc4dd", "#bfe8ff", 37), facade("#d6d2c8", "#3e5a72", "#ffe2a8", 51)];
  const chunk = (x, z) => { const k = Math.floor((x + HALF) / (CELL * 4.34)) + "," + Math.floor((z + HALF) / (CELL * 4.34)); let c = chunks.get(k); if (!c) chunks.set(k, c = { solid: new Batch(), walls: walls.map(() => new Batch()) }); return c; };
  const solid = (x, z) => chunk(x, z).solid;
  const box = (x, y, z, w, h, d, color, ry) => solid(x, z).add(BOX, x, y, z, w, h, d, color, ry);

  function tree(x, z, r, kind) {
    const s = solid(x, z), h = r(), green = ["#2f7d3a", "#3f9447", "#5aa84a", "#2c6b45", "#86a83e"][Math.floor(r() * 5)];
    s.add(CYL, x, .9 + h * .4, z, .34, 1.8 + h * .8, .34, "#6b4a32");
    if (kind === "pine" || h > .62) for (let i = 0; i < 3; i++) s.add(CONE, x, 2.1 + h * .6 + i * .75, z, 2.3 - i * .5, 1.5, 2.3 - i * .5, green);
    else { s.add(BALL, x, 2.6 + h, z, 2.1 + h, 1.9 + h * .6, 2.1 + h, green); s.add(BALL, x + .6, 2.2 + h, z + .3, 1.3, 1.2, 1.3, green); }
    trees.push({ x, z });
  }
  function grass(b, color, size) { box(b.x, .04, b.z, size || 12.4, .08, size || 12.4, color || "#3f7a3a"); }
  function flowers(b, r, n) { for (let i = 0; i < n; i++) solid(b.x, b.z).add(BALL, b.x + (r() - .5) * 11, .2, b.z + (r() - .5) * 11, .22, .22, .22, ["#ff6f91", "#ffd24a", "#ffffff", "#b07bff"][Math.floor(r() * 4)]); }
  function tower(b, r, x, z, w, h) {
    const k = Math.floor(r() * 4), c = chunk(x, z), wb = c.walls[k], tint = ["#ffffff", "#f1e9dc", "#dfe8f2", "#f6dfd2"][Math.floor(r() * 4)];
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; wb.add(PLANE, x + Math.sin(a) * w / 2, h / 2, z + Math.cos(a) * w / 2, w, h, 1, tint, a, 0, 0, Math.max(1, Math.round(w / 5)), Math.max(1, Math.round(h / 7))); }
    box(x, h + .06, z, w, .12, w, "#4c535f"); box(x, h + .18, z - w / 2 + .15, w, .36, .3, "#d9d4c8"); box(x, h + .18, z + w / 2 - .15, w, .36, .3, "#d9d4c8");
    box(x - w / 2 + .15, h + .18, z, .3, .36, w, "#d9d4c8"); box(x + w / 2 - .15, h + .18, z, .3, .36, w, "#d9d4c8");
    if (h > 9) { box(x + w * .18, h + .7, z - w * .15, w * .28, 1.1, w * .22, "#7d838d"); solid(x, z).add(CYL, x - w * .2, h + 1.6, z + w * .2, .14, 3, .14, "#aeb4bd"); }
    box(x, 1.25, z + w / 2 + .04, 1.5, 2.5, .08, "#2b2f38"); box(x, 2.75, z + w / 2 + .4, 3, .18, .8, ["#c0392b", "#1f7a8c", "#d4a017", "#2e7d46"][k]);
    const roof = { x, z, w: w / 2, h }; buildings.push(roof); return roof;
  }
  function house(x, z, r) {
    const w = 3.6 + r() * .6, h = 2.6 + r() * .8, wall = ["#e8d6b8", "#d99c7c", "#b9cbd8", "#f0ead9", "#c7d6a8", "#e3b7b0"][Math.floor(r() * 6)];
    box(x, h / 2, z, w, h, w, wall); solid(x, z).add(PYR, x, h + .8, z, w * 1.12, 1.6, w * 1.12, ["#8a3b2e", "#4a4e5c", "#6d4c2f"][Math.floor(r() * 3)], Math.PI / 4);
    box(x, .9, z + w / 2 + .03, .9, 1.8, .07, "#5b3a27"); box(x - w * .28, 1.6, z + w / 2 + .03, .7, .7, .06, "#8fd3ff"); box(x + w * .28, 1.6, z + w / 2 + .03, .7, .7, .06, "#8fd3ff"); box(x + w * .25, h + 1, z - w * .2, .45, 1.1, .45, "#8c6a5a");
    buildings.push({ x, z, w: w / 2, h: h + 1 });
  }

  for (const b of blocks) {
    const r = seeded(1000 + b.gx * 97 + b.gz * 13);
    if (b.type === "plaza") { solid(b.x, b.z).add(CYL, b.x, .05, b.z, 12, .1, 12, "#8d93a0"); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; tree(b.x + Math.cos(a) * 6.6, b.z + Math.sin(a) * 6.6, r); } }
    else if (b.type === "forest") { grass(b, "#356b34", 13); for (let i = 0; i < (touch ? 6 : 10); i++) tree(b.x + (r() - .5) * 11.5, b.z + (r() - .5) * 11.5, r, r() < .5 ? "pine" : ""); flowers(b, r, 5); }
    else if (b.type === "park") { grass(b, "#4b8c3f"); box(b.x, .1, b.z, 12.4, .06, 1.6, "#c9b892"); box(b.x, .1, b.z, 1.6, .07, 12.4, "#c9b892"); for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) tree(b.x + dx, b.z + dz, r); flowers(b, r, 24);
      for (const s of [-1, 1]) { box(b.x + s * 2, .55, b.z + 1.5, 1.8, .14, .6, "#8a5a36"); box(b.x + s * 2, .95, b.z + 1.8, 1.8, .6, .1, "#8a5a36"); box(b.x + s * 2, .25, b.z + 1.5, 1.6, .5, .12, "#3a3f47"); } }
    else if (b.type === "lake") { grass(b, "#4b8c3f"); solid(b.x, b.z).add(CYL, b.x, .1, b.z, 11, .06, 11, "#c9b892"); lakes.push({ x: b.x, z: b.z, r: 4.8 }); for (let i = 0; i < 7; i++) { const a = r() * 7; solid(b.x, b.z).add(BALL, b.x + Math.cos(a) * 5.4, .25, b.z + Math.sin(a) * 5.4, .8, .5, .7, "#8d8f94"); } tree(b.x - 5.2, b.z - 5.2, r); tree(b.x + 5.2, b.z + 5.2, r); }
    else if (b.type === "farm") { grass(b, "#6b4a2c"); for (let i = -5; i <= 5; i += 1.6) for (let j = -5; j <= 2; j += 1.2) solid(b.x, b.z).add(CONE, b.x + i, .35, b.z + j, .5, .6, .5, r() < .5 ? "#d9b23c" : "#6faa3a");
      if (r() < .5) { box(b.x + 2.5, 1.4, b.z + 4.4, 4.5, 2.8, 2.8, "#a83b2e"); solid(b.x, b.z).add(PYR, b.x + 2.5, 3.4, b.z + 4.4, 5, 1.4, 3.4, "#5a2a22", Math.PI / 4); buildings.push({ x: b.x + 2.5, z: b.z + 4.4, w: 1.9, h: 3 }); }
      for (let i = -6; i <= 6; i += 1.5) box(b.x + i, .45, b.z - 6.2, .14, .9, .14, "#8a5a36"); box(b.x, .7, b.z - 6.2, 12, .1, .08, "#8a5a36"); }
    else if (b.type === "market") { box(b.x, .05, b.z, 12.4, .1, 12.4, "#a89880"); for (const [dx, dz, c] of [[-3.5, -3, "#c0392b"], [3.5, -3, "#1f7a8c"], [-3.5, 3, "#d4a017"], [3.5, 3, "#7d3c98"]]) { box(b.x + dx, .6, b.z + dz, 2.8, 1.1, 1.3, "#8a5a36"); box(b.x + dx, 2.6, b.z + dz, 3.4, .16, 2.2, c); for (const s of [-1.4, 1.4]) box(b.x + dx + s, 1.7, b.z + dz - .7, .12, 1.8, .12, "#3a3f47"); for (let i = -1; i <= 1; i++) solid(b.x, b.z).add(BALL, b.x + dx + i * .7, 1.3, b.z + dz, .42, .42, .42, ["#e74c3c", "#f39c12", "#2ecc71"][i + 1]); } }
    else if (b.type === "site") { box(b.x, .05, b.z, 12.4, .1, 12.4, "#8a7a63"); for (let i = 0; i < 4; i++) for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) box(b.x + dx, i * 2 + 1, b.z + dz, .25, 2, .25, "#b9bec7");
      for (let i = 1; i <= 3; i++) box(b.x, i * 2, b.z, 6.4, .18, 6.4, "#9aa0aa"); box(b.x + 5, 7, b.z - 5, .5, 14, .5, "#f1c40f"); box(b.x + 1, 14, b.z - 5, 11, .4, .4, "#f1c40f"); box(b.x - 3, 12, b.z - 5, .08, 4, .08, "#333333"); box(b.x - 3, 9.8, b.z - 5, 1.2, .6, 1.2, "#c97b3c"); buildings.push({ x: b.x, z: b.z, w: 3.2, h: 6 }); }
    else if (b.type === "houses") { grass(b, "#4b8c3f"); for (const [dx, dz] of [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]]) house(b.x + dx, b.z + dz, r); tree(b.x, b.z, r); flowers(b, r, 10); }
    else { box(b.x, .06, b.z, 12.4, .12, 12.4, "#8b909b");
      const h = b.type === "downtown" ? [12, 16, 21, 27, 34][Math.floor(r() * 5)] : [3.4, 5, 5, 8, 11][Math.floor(r() * 5)];
      const t = tower(b, r, b.x, b.z, b.type === "downtown" ? 9.5 : 8.5 + r(), h);
      if (h <= 5) { const px = b.x + t.w + 2.2, m = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, .25, 18), new THREE.MeshBasicMaterial({ color: 0x46d17a })); m.position.set(px, .14, b.z); city.add(m); pads.push({ x: px, z: b.z }); t.pad = true; } }
  }
  /* roads: asphalt, pavements, lane marks, crossings, lamps */
  const span = CELL * GRID;
  const lampGlow = new THREE.MeshBasicMaterial({ color: 0xfff1c0 }), bulbs = new Batch();
  for (let i = 0; i <= GRID; i++) {
    const p = -HALF + i * CELL;
    for (let j = 0; j < GRID; j++) {
      const q = center(j);
      box(p, .015, q, 7.2, .03, CELL, "#2d3038"); box(q, .02, p, CELL, .03, 7.2, "#2d3038");
      for (let k = -6; k <= 6; k += 4) { box(p, .04, q + k, .16, .02, 1.8, "#e9dfae"); box(q + k, .045, p, 1.8, .02, .16, "#e9dfae"); }
      for (let k = -2.7; k <= 2.7; k += 1.1) { box(p + k, .05, q - CELL / 2 + 4.6, .55, .02, 1.6, "#e8e8e8"); box(q - CELL / 2 + 4.6, .052, p + k, 1.6, .02, .55, "#e8e8e8"); }
      if (j % 2 === 0 && i % 2 === 0) { box(p + 3.9, 2.1, q, .16, 4.2, .16, "#454b57"); box(p + 3.4, 4.15, q, 1.1, .1, .12, "#454b57"); bulbs.add(BALL, p + 2.9, 4.05, q, .42, .3, .42, "#ffffff"); }
    }
  }
  city.add(bulbs.mesh(lampGlow));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(span + 240, span + 240), new THREE.MeshStandardMaterial({ color: 0x4d7a45, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.03; ground.receiveShadow = !touch; city.add(ground);
  /* distant mountains */
  const hills = new Batch(), hr = seeded(5); for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2, d = HALF + 70 + hr() * 30, h = 26 + hr() * 40; hills.add(CONE, Math.cos(a) * d, h / 2 - 2, Math.sin(a) * d, 40 + hr() * 30, h, 40 + hr() * 30, ["#3f5f6b", "#4a6a5a", "#5b6f86"][i % 3]); } city.add(hills.mesh(vmat));
  for (const c of chunks.values()) { city.add(c.solid.mesh(vmat, !touch)); c.walls.forEach((w, i) => { if (w.pos.length) city.add(w.mesh(walls[i], !touch)); }); }
  const water = new THREE.MeshStandardMaterial({ color: 0x2f86c6, roughness: .18, metalness: .35, transparent: true, opacity: .9 });
  const waters = lakes.map(l => { const m = new THREE.Mesh(new THREE.CircleGeometry(l.r, 28), water); m.rotation.x = -Math.PI / 2; m.position.set(l.x, .17, l.z); city.add(m); return m; });
  return { group: city, buildings, pads, lakes, walls, lampGlow, waters, water };
}

/* ---------- sky, sun, day and night, rain ---------- */
export function makeSky(scene, world, sun, hemi, touch) {
  const day = new THREE.Color(0x8fc4ee), dusk = new THREE.Color(0xe9906a), night = new THREE.Color(0x0a1024), sky = new THREE.Color();
  scene.background = sky; scene.fog = new THREE.Fog(0x8fc4ee, 60, 190);
  const stars = new THREE.BufferGeometry(), pts = []; for (let i = 0; i < 600; i++) pts.push(rand(-280, 280), rand(60, 180), rand(-280, 280)); stars.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  const starM = new THREE.PointsMaterial({ color: 0xffffff, size: .8, fog: false, transparent: true }); scene.add(new THREE.Points(stars, starM));
  const disc = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe9a8, fog: false })); scene.add(disc);
  const clouds = new Batch(), cr = seeded(9); for (let i = 0; i < 20; i++) { const x = (cr() - .5) * 360, z = (cr() - .5) * 360; for (let k = 0; k < 4; k++) clouds.add(BALL, x + k * 5 - 8, 62 + cr() * 2, z + cr() * 4, 9 + cr() * 7, 4, 7, "#ffffff"); }
  const cloudM = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .85, emissive: 0x556070 }), cloud = clouds.mesh(cloudM); scene.add(cloud);
  const n = touch ? 600 : 1500, drops = new Float32Array(n * 3); for (let i = 0; i < n; i++) drops.set([rand(-40, 40), rand(0, 30), rand(-40, 40)], i * 3);
  const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.BufferAttribute(drops, 3));
  const rain = new THREE.Points(rg, new THREE.PointsMaterial({ color: 0xbfd8ff, size: .16, transparent: true, opacity: .7 })); rain.visible = false; scene.add(rain);
  const LEN = 420;  /* one full day, in seconds; everyone sees the same hour and weather */
  return {
    hour: 12, raining: false,
    update(dt, focus, forced) {
      const t = forced !== undefined ? forced : (Date.now() / 1000 % LEN) / LEN, a = t * Math.PI * 2 - Math.PI / 2, up = Math.sin(a), light = clamp(up * 2.2 + .35, 0, 1), glow = clamp(1 - Math.abs(up) * 3.2, 0, 1);
      this.hour = (t * 24) % 24;
      this.raining = forced === undefined && Math.floor(Date.now() / 150000) % 5 === 3;
      sky.copy(night).lerp(day, light).lerp(dusk, glow * .65); if (this.raining) sky.multiplyScalar(.7);
      scene.fog.color.copy(sky); sun.intensity = (.25 + light * 2.1) * (this.raining ? .6 : 1); sun.color.setHSL(.1, .5, .75 - glow * .15); hemi.intensity = .55 + light * .85;
      sun.position.set(focus.x + Math.cos(a) * 40, 20 + Math.abs(up) * 40, focus.z + 18); sun.target.position.copy(focus);
      disc.position.set(focus.x + Math.cos(a) * 240, Math.sin(a) * 200, focus.z - 120); starM.opacity = 1 - light; cloudM.opacity = .35 + light * .5; cloud.position.x = (Date.now() / 900 % 200) - 100;
      for (const m of world.walls) m.emissiveIntensity = (1 - light) * 1.25; world.lampGlow.color.setScalar(.35 + (1 - light) * .65);
      rain.visible = this.raining;
      if (this.raining) { for (let i = 0; i < n; i++) { let y = drops[i * 3 + 1] - dt * 26; if (y < 0) y += 30; drops[i * 3 + 1] = y; } rg.attributes.position.needsUpdate = true; rain.position.set(focus.x, 0, focus.z); }
    }
  };
}

/* ---------- traffic ---------- */
function carGeo(color, van) {
  const b = new Batch();
  b.add(BOX, 0, .72, 0, 1.9, .7, van ? 4.4 : 3.9, color); b.add(BOX, 0, 1.38, van ? -.25 : -.3, 1.75, .66, van ? 3 : 2, color); b.add(BOX, 0, 1.42, van ? -.25 : -.3, 1.79, .42, van ? 2.7 : 1.75, "#1d2a3a"); b.add(BOX, 0, 1.42, van ? 1.22 : .68, 1.55, .42, .08, "#9fd8ff");
  for (const x of [-.98, .98]) for (const z of [-1.3, 1.3]) { b.add(CYL, x, .42, z, .84, .3, .84, "#14151a", 0, 0, Math.PI / 2); b.add(CYL, x * 1.04, .42, z, .4, .3, .4, "#c7ccd4", 0, 0, Math.PI / 2); }
  for (const x of [-.6, .6]) { b.add(BOX, x, .8, (van ? 2.22 : 1.97), .42, .2, .06, "#fff6c8"); b.add(BOX, x, .8, -(van ? 2.22 : 1.97), .42, .2, .06, "#ff3b30"); }
  return b;
}
export function makeTraffic(scene, touch) {
  const cars = [], group = new THREE.Group(); scene.add(group); const colors = ["#d63a31", "#2468d8", "#f2f2f2", "#222831", "#e8a317", "#2f9e57", "#8e44ad", "#17a2b8"];
  const lights = new Batch(), green = new THREE.MeshBasicMaterial({ color: 0x35e06f }), red = new THREE.MeshBasicMaterial({ color: 0xff3b30 }), bulbsA = [], bulbsB = [];
  for (const gx of [5, 7]) for (const gz of [5, 7]) { const x = -HALF + gx * CELL, z = -HALF + gz * CELL; lights.add(BOX, x + 4.1, 1.8, z + 4.1, .18, 3.6, .18, "#333a46"); lights.add(BOX, x + 4.1, 3.9, z + 4.1, .5, .9, .5, "#222831");
    const a = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 6), green), b = new THREE.Mesh(a.geometry, red); a.position.set(x + 4.1, 4.15, z + 3.8); b.position.set(x + 3.8, 3.75, z + 4.1); group.add(a, b); bulbsA.push(a); bulbsB.push(b); }
  group.add(lights.mesh(vmat));
  const n = touch ? 22 : 38;
  for (let i = 0; i < n; i++) {
    const r = seeded(300 + i), color = colors[i % colors.length], van = i % 7 === 3, mesh = carGeo(color, van).mesh(vmat, !touch); group.add(mesh);
    const alongZ = i % 2 === 0, line = 1 + ((i * 5) % (GRID - 1)), dir = (i % 4 < 2) ? 1 : -1;
    cars.push({ mesh, alongZ, lane: -HALF + line * CELL - dir * 1.8 * (alongZ ? 1 : -1), dir, s: r() * HALF * 2 - HALF, speed: 0, max: 8 + r() * 5, driven: false, heading: 0 });
  }
  const place = c => { if (c.alongZ) { c.mesh.position.set(c.lane, 0, c.s); c.mesh.rotation.y = c.dir > 0 ? 0 : Math.PI; } else { c.mesh.position.set(c.s, 0, c.lane); c.mesh.rotation.y = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2; } };
  cars.forEach(place);
  return {
    cars, group,
    update(dt, player) {
      const zGreen = Math.floor(Date.now() / 7000) % 2 === 0;  /* lights switch every 7 seconds */
      bulbsA.forEach(m => { m.material = zGreen ? green : red; }); bulbsB.forEach(m => { m.material = zGreen ? red : green; });
      for (const c of cars) {
        if (c.driven || c.parked) continue;
        let want = c.max;
        const ahead = (x, z, reach) => { const d = ((c.alongZ ? z : x) - c.s) * c.dir, side = Math.abs((c.alongZ ? x : z) - c.lane); return d > 0 && d < reach && side < 2; };
        if (player && ahead(player.x, player.z, 7) && player.y < 2) want = 0;
        for (const o of cars) if (o !== c && ahead(o.mesh.position.x, o.mesh.position.z, 6)) { want = 0; break; }
        const rel = (c.s + HALF) * 1, toNext = c.dir > 0 ? CELL - (rel % CELL) : rel % CELL, node = Math.round((c.s + c.dir * toNext + HALF) / CELL);
        const lit = (node === 5 || node === 7) && [5, 7].includes(Math.round((c.lane + HALF) / CELL));
        if (lit && c.alongZ !== zGreen && toNext > 4 && toNext < 7.5) want = 0;
        c.speed += clamp(want - c.speed, -22 * dt, 6 * dt); c.s += c.speed * c.dir * dt;
        if (c.s > HALF) c.s -= HALF * 2; if (c.s < -HALF) c.s += HALF * 2;
        place(c);
      }
    }
  };
}

/* ---------- animals ---------- */
const BODIES = {
  dog: c => { const b = new Batch(); b.add(BOX, 0, .55, 0, .42, .42, .9, c); b.add(BOX, 0, .9, .52, .38, .36, .38, c); b.add(BOX, 0, .84, .76, .2, .18, .18, "#3a2c22"); for (const x of [-.14, .14]) { b.add(BOX, x, 1.14, .46, .1, .18, .08, "#5b3a27"); b.add(BOX, x, .2, .3, .12, .4, .12, c); b.add(BOX, x, .2, -.3, .12, .4, .12, c); } b.add(BOX, 0, .82, -.52, .08, .36, .08, c, 0, -.7); return b; },
  cat: c => { const b = new Batch(); b.add(BOX, 0, .36, 0, .3, .28, .64, c); b.add(BALL, 0, .62, .36, .36, .32, .32, c); for (const x of [-.1, .1]) { b.add(CONE, x, .82, .36, .12, .18, .1, c); b.add(BOX, x, .13, .22, .08, .26, .08, c); b.add(BOX, x, .13, -.22, .08, .26, .08, c); } b.add(BOX, 0, .68, -.36, .07, .55, .07, c, 0, -.35); return b; },
  duck: () => { const b = new Batch(); b.add(BALL, 0, .3, 0, .55, .4, .75, "#f4f4ee"); b.add(BALL, 0, .65, .3, .32, .32, .32, "#f4f4ee"); b.add(BOX, 0, .62, .52, .14, .08, .18, "#f39c12"); return b; },
  deer: () => { const b = new Batch(); b.add(BOX, 0, 1.15, 0, .55, .6, 1.3, "#a9713f"); b.add(BOX, 0, 1.65, .68, .24, .75, .24, "#a9713f", 0, .4); b.add(BOX, 0, 2.05, .92, .32, .3, .48, "#a9713f"); for (const x of [-.2, .2]) { b.add(BOX, x, 2.4, .82, .07, .5, .07, "#e8dcc0", 0, 0, x); b.add(BOX, x, .45, .48, .12, .9, .12, "#8a5a32"); b.add(BOX, x, .45, -.48, .12, .9, .12, "#8a5a32"); } return b; },
  bird: () => { const b = new Batch(); b.add(BALL, 0, 0, 0, .22, .18, .5, "#2c3440"); b.add(BOX, 0, .02, 0, 1.2, .04, .22, "#455063"); return b; },
  horse: () => { const b = new Batch(); b.add(BOX, 0, 1.4, 0, .7, .8, 1.6, "#5a3a24"); b.add(BOX, 0, 2, .8, .34, .95, .34, "#5a3a24", 0, .45); b.add(BOX, 0, 2.45, 1.15, .34, .36, .66, "#5a3a24"); b.add(BOX, 0, 2.2, .62, .12, .8, .3, "#1e1410", 0, .45); for (const x of [-.24, .24]) for (const z of [-.6, .6]) b.add(BOX, x, .5, z, .16, 1.05, .16, "#3d2617"); return b; }
};
export function makeAnimals(scene, world) {
  const list = [], dyn = new THREE.Group(); scene.add(dyn);
  const put = (kind, x, z, radius, color) => { const mesh = BODIES[kind](color).mesh(vmat); mesh.position.set(x, 0, z); dyn.add(mesh); const a = { kind, mesh, home: { x, z }, radius, to: { x, z }, wait: rand(0, 3), phase: rand(0, 6), follow: false }; list.push(a); return a; };
  const coat = ["#c98a4b", "#6b4a32", "#e9e2d0", "#2f2f34", "#d9a15b"];
  of("houses").slice(0, 14).forEach((b, i) => put(i % 2 ? "cat" : "dog", b.x + 5, b.z + 5.8, 3, coat[i % coat.length]));
  of("park").forEach((b, i) => { put("dog", b.x + 2, b.z - 2, 5, coat[i % 5]); put("cat", b.x - 2, b.z + 2, 5, coat[(i + 2) % 5]); });
  world.lakes.forEach(l => { for (let i = 0; i < 3; i++) put("duck", l.x + rand(-2, 2), l.z + rand(-2, 2), 3).swim = l; });
  of("forest").filter((b, i) => i % 4 === 0).forEach(b => put("deer", b.x, b.z, 5));
  of("farm").slice(0, 3).forEach(b => put("horse", b.x - 2, b.z + 4, 3));
  const flock = []; for (let i = 0; i < 18; i++) { const m = BODIES.bird().mesh(vmat); dyn.add(m); flock.push({ mesh: m, r: rand(14, 60), a: rand(0, 7), h: rand(14, 26), v: rand(.12, .3) }); }
  return {
    list, group: dyn, add: put,
    update(dt, player, time) {
      for (const a of list) {
        const m = a.mesh; m.visible = Math.hypot(m.position.x - player.x, m.position.z - player.z) < 80; if (!m.visible && !a.follow) continue;
        let tx = a.to.x, tz = a.to.z, v = a.kind === "deer" || a.kind === "horse" ? 1.4 : 1.1;
        if (a.follow) { tx = player.x - 1.2; tz = player.z - 1.2; v = Math.min(11, Math.hypot(tx - m.position.x, tz - m.position.z) * 2.5); if (Math.hypot(tx - m.position.x, tz - m.position.z) > 40) m.position.set(tx, 0, tz); }
        else { if (a.kind === "deer" && Math.hypot(player.x - m.position.x, player.z - m.position.z) < 6) { tx = m.position.x * 2 - player.x; tz = m.position.z * 2 - player.z; tx = clamp(tx, a.home.x - 7, a.home.x + 7); tz = clamp(tz, a.home.z - 7, a.home.z + 7); v = 6; }
          a.wait -= dt; if (a.wait <= 0) { a.wait = rand(2, 6); a.to = { x: a.home.x + rand(-a.radius, a.radius) * .8, z: a.home.z + rand(-a.radius, a.radius) * .8 }; } }
        const dx = tx - m.position.x, dz = tz - m.position.z, d = Math.hypot(dx, dz);
        if (d > (a.follow ? 1 : .3)) { m.position.x += dx / d * v * dt; m.position.z += dz / d * v * dt; m.rotation.y = Math.atan2(dx, dz); a.phase += dt * v * 5; m.position.y = a.swim ? .05 : Math.abs(Math.sin(a.phase)) * .09; }
        else m.position.y = a.swim ? .05 + Math.sin(time * 2 + a.phase) * .03 : 0;
      }
      for (const b of flock) { b.a += b.v * dt; const m = b.mesh; m.position.set(Math.cos(b.a) * b.r + player.x * .6, b.h + Math.sin(time * 3 + b.r) * .6, Math.sin(b.a) * b.r + player.z * .6); m.rotation.y = -b.a; m.rotation.z = Math.sin(time * 9 + b.r) * .35; }
    }
  };
}

/* ---------- working people ---------- */
export const ROLES = {
  vendor: { hat: 0xc0392b, job: "market" }, builder: { hat: 0xf1c40f, job: null }, gardener: { hat: 0x27ae60, job: "garden" }, farmer: { hat: 0xd4a017, job: "harvest" },
  police: { hat: 0x1f3a93, job: null }, postman: { hat: 0xe67e22, job: "courier" }, driver: { hat: 0x222831, job: "taxi" }, cleaner: { hat: 0x16a085, job: "clean" },
  vet: { hat: 0xffffff, job: "rescue" }, musician: { hat: 0x8e44ad, job: null }, chef: { hat: 0xfafafa, job: null }, fisher: { hat: 0x2471a3, job: null }
};
export function makeWorkers(scene, humanoid, mats) {
  const list = [], dyn = new THREE.Group(); scene.add(dyn);
  const hatGeo = new THREE.CylinderGeometry(.26, .4, .24, 12), brim = new THREE.CylinderGeometry(.5, .5, .05, 14), tool = new THREE.BoxGeometry(.1, .7, .1);
  const b = t => of(t)[0] || blocks[0];
  function put(role, x, z, act, face) {
    const def = ROLES[role], mesh = humanoid(mats.shirt(def.hat), mats.head, .95), hat = new THREE.Mesh(hatGeo, mats.shirt(def.hat)), rim = new THREE.Mesh(brim, mats.shirt(def.hat)); hat.position.y = 2.36; rim.position.y = 2.25; mesh.userData.inner.add(hat, rim);
    if (act === "work") { const t = new THREE.Mesh(tool, mats.shirt(0x8a5a36)); t.position.set(0, -.75, .2); t.rotation.x = 1.3; mesh.userData.arms[1].add(t); }
    mesh.position.set(x, 0, z); mesh.rotation.y = face || 0; dyn.add(mesh);
    const w = { role, job: def.job, mesh, act, home: { x, z }, phase: rand(0, 6), dir: 1 }; list.push(w); return w;
  }
  const mk = b("market"); put("vendor", mk.x - 3.5, mk.z - 4.4, "wave"); put("chef", mk.x + 3.5, mk.z - 4.4, "work"); put("vendor", mk.x - 3.5, mk.z + 1.7, "wave");
  const st = b("site"); put("builder", st.x - 4.6, st.z + 2, "work", 1.6); put("builder", st.x + 4.6, st.z - 1, "work", -1.6); put("builder", st.x, st.z + 4.6, "work", 3.14);
  of("park").forEach((p, i) => put(i % 2 ? "musician" : "gardener", p.x + 1.5, p.z + 4.5, i % 2 ? "play" : "work"));
  of("farm").slice(0, 3).forEach(f => put("farmer", f.x - 4, f.z - 4, "work"));
  put("postman", 8, 7, "wave", -2.3); put("driver", -8, 7, "wave", 2.3); put("cleaner", -7, -8, "work", .8); put("vet", 8, -7, "wave", -.8);
  for (const [x, z] of [[-30, -30], [30, 30], [30, -30]]) put("police", x + 3.9, z - 3.9, "patrol");
  for (const l of of("lake").slice(0, 2)) put("fisher", l.x, l.z + 5.4, "work", Math.PI);
  return {
    list, group: dyn,
    update(dt, player, time, animate) {
      for (const w of list) {
        const m = w.mesh, u = m.userData; m.visible = Math.hypot(m.position.x - player.x, m.position.z - player.z) < 75; if (!m.visible) continue;
        if (w.act === "patrol") { m.position.x += w.dir * 1.6 * dt; if (Math.abs(m.position.x - w.home.x) > 6) w.dir = m.position.x > w.home.x ? -1 : 1; m.rotation.y = w.dir * Math.PI / 2; animate(m, 2.5, dt, false); continue; }
        animate(m, 0, dt, false);
        if (w.act === "work") u.arms[1].rotation.x = -1.1 - Math.abs(Math.sin(time * 4 + w.phase)) * 1.1;
        else if (w.act === "wave") u.arms[1].rotation.x = Math.sin(time * 1.3 + w.phase) > .6 ? -2.6 + Math.sin(time * 9) * .3 : 0;
        else { u.arms[0].rotation.x = -1.2 + Math.sin(time * 8) * .25; u.arms[1].rotation.x = -1.2 - Math.sin(time * 8) * .25; u.inner.rotation.z = Math.sin(time * 2) * .06; }
      }
    }
  };
}

/* ---------- jobs ---------- */
export const JOBS = {
  courier: { pay: 60, time: 90 }, taxi: { pay: 90, time: 100 }, garden: { pay: 45, time: 90 }, harvest: { pay: 55, time: 90 }, clean: { pay: 50, time: 100 }, rescue: { pay: 80, time: 120 }, market: { pay: 40, time: 80 }
};
/* builds the list of places a job sends you to */
export function jobTargets(type, from, animals) {
  const line = i => -HALF + i * CELL, road = (minD, maxD) => { for (let i = 0; i < 80; i++) { const x = line(3 + Math.floor(Math.random() * 8)), z = line(3 + Math.floor(Math.random() * 8)), d = Math.hypot(x - from.x, z - from.z); if (d > minD && d < maxD) return { x, z }; } return { x: line(6), z: line(8) }; };
  const near = (type, n, spread) => { const b = of(type).slice().sort((a, c) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(c.x - from.x, c.z - from.z))[0], out = []; for (let i = 0; i < n; i++) out.push({ x: b.x + rand(-spread, spread), z: b.z + rand(-spread, spread) }); return out; };
  if (type === "courier") return [road(30, 70)];
  if (type === "taxi") return [road(25, 55), road(60, 130)];
  if (type === "garden") return near("park", 5, 5);
  if (type === "harvest") return near("farm", 6, 5);
  if (type === "clean") return Array.from({ length: 7 }, () => { const a = Math.random() * 7, d = rand(8, 28); return { x: clamp(from.x + Math.cos(a) * d, -HALF, HALF), z: line(Math.round((from.z + Math.sin(a) * d + HALF) / CELL)) }; });
  if (type === "rescue") return [road(35, 80), { x: from.x, z: from.z }];
  return [{ x: -20 + rand(-2, 2), z: -10 }, { x: from.x, z: from.z }, { x: -10, z: 10 }];
}

/* ---------- shop ---------- */
export const SHOP = [
  { id: "gold", kind: "color", value: 0xe8b422, price: 120 }, { id: "crimson", kind: "color", value: 0xc0392b, price: 80 }, { id: "emerald", kind: "color", value: 0x1e9e5a, price: 80 }, { id: "violet", kind: "color", value: 0x8e44ad, price: 80 },
  { id: "cap", kind: "hat", price: 100 }, { id: "headphones", kind: "hat", price: 150 }, { id: "crown", kind: "hat", price: 600 },
  { id: "dog", kind: "pet", price: 250 }, { id: "cat", kind: "pet", price: 250 }
];
export function hatMesh(id, mat) {
  const g = new THREE.Group();
  const add = (geo, color, x, y, z, rx) => { const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); if (rx) m.rotation.x = rx; g.add(m); };
  if (id === "cap") { add(new THREE.SphereGeometry(.4, 14, 8, 0, 7, 0, 1.6), 0xc0392b, 0, 2.12, 0); add(new THREE.BoxGeometry(.5, .06, .4), 0xc0392b, 0, 2.14, .45); }
  if (id === "headphones") { add(new THREE.TorusGeometry(.44, .05, 6, 18, Math.PI), 0x222831, 0, 1.98, 0); add(new THREE.SphereGeometry(.16, 10, 8), 0xff4fd8, -.44, 1.94, 0); add(new THREE.SphereGeometry(.16, 10, 8), 0xff4fd8, .44, 1.94, 0); }
  if (id === "crown") { add(new THREE.CylinderGeometry(.3, .34, .22, 12), 0xffd24a, 0, 2.4, 0); for (let i = 0; i < 6; i++) add(new THREE.ConeGeometry(.07, .2, 6), 0xffd24a, Math.cos(i) * .28, 2.6, Math.sin(i) * .28); }
  return g;
}
