/* The New World: what is underneath the Matrix. Opens after mission 30. A peaceful game of its own:
   gather light seeds, plant a forest, befriend new creatures and awaken the old stones. Saved on this device. */
import * as THREE from "three";
const rand = (a, b) => a + Math.random() * (b - a);
const flat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .7, flatShading: true }, o || {}));
const lit = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .75, flatShading: true });
export const GOALS = { friends: 12, plants: 20, stones: 5 };

export function makeNewWorld(scene, store, fx) {
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const solids = [], pads = [], creatures = [], orbs = [], plants = [], stones = [];
  const put = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); (parent || root).add(m); return m; };
  let built = false, seeds = 0, time = 0;

  function build() {
    if (built) return; built = true;
    const ground = put(new THREE.CircleGeometry(135, 48), flat(0x1f6f66), 0, 0, 0); ground.rotation.x = -Math.PI / 2;
    const blob = new THREE.IcosahedronGeometry(1, 1), soil = flat(0x2a8a74);
    for (let i = 0; i < 70; i++) { const a = rand(0, 7), d = rand(18, 130), s = put(blob, soil, Math.cos(a) * d, -.6, Math.sin(a) * d); s.scale.set(rand(3, 9), rand(.8, 1.8), rand(3, 9)); }
    /* giant mushrooms: bounce pads at the stem, caps you can stand on */
    const caps = [0xff6fb5, 0x7c5cff, 0xffa94d, 0x4dd0ff];
    [[14, 12, 5], [-18, 20, 5], [30, -16, 5], [-34, -28, 5], [52, 30, 5], [-60, 14, 5], [8, -56, 5], [64, -48, 5], [-26, 64, 5], [40, 72, 5]].forEach((p, i) => {
      const h = p[2], w = 3.4;
      put(new THREE.CylinderGeometry(.8, 1.2, h, 9), flat(0xf1e9d8), p[0], h / 2, p[1]);
      const cap = put(new THREE.SphereGeometry(w + .6, 16, 10, 0, 7, 0, Math.PI / 2), lit(caps[i % 4]), p[0], h - 1.2, p[1]); cap.scale.y = .42;
      solids.push({ x: p[0], z: p[1], w, h: h });
      const pad = { x: p[0] + w + 2.4, z: p[1] }; pads.push(pad); const ring = put(new THREE.TorusGeometry(1.1, .14, 8, 22), lit(0x8affc1), pad.x, .16, pad.z); ring.rotation.x = Math.PI / 2;
    });
    /* crystal groves */
    const shard = new THREE.ConeGeometry(.6, 1, 5);
    for (let i = 0; i < 110; i++) { const a = rand(0, 7), d = rand(16, 128), c = put(shard, lit([0x7df9ff, 0xb39dff, 0xff9ed8, 0x9dffb0][i % 4]), Math.cos(a) * d, 0, Math.sin(a) * d), h = rand(1.2, 6); c.scale.set(rand(.6, 1.5), h, rand(.6, 1.5)); c.position.y = h / 2; c.rotation.z = rand(-.25, .25); }
    /* floating islands far above */
    for (let i = 0; i < 14; i++) { const g = new THREE.Group(); put(new THREE.ConeGeometry(rand(4, 9), rand(6, 12), 7), flat(0x5a4a78), 0, -4, 0, g).rotation.x = Math.PI; put(new THREE.CylinderGeometry(6, 6, 1, 7), flat(0x3fae7a), 0, 2, 0, g); put(shard, lit(0x7df9ff), 1, 4.5, 0, g).scale.set(2, 4, 2); g.position.set(rand(-150, 150), rand(28, 60), rand(-150, 150)); root.add(g); creatures.push({ kind: "island", mesh: g, base: g.position.y, phase: rand(0, 7) }); }
    /* new life */
    for (let i = 0; i < 26; i++) { const g = new THREE.Group(), c = [0xfff08a, 0x8affc1, 0xff9ed8, 0x9fd0ff][i % 4]; put(new THREE.IcosahedronGeometry(.55, 1), lit(c), 0, .6, 0, g); for (const x of [-.18, .18]) put(new THREE.SphereGeometry(.09, 8, 6), flat(0x14151a), x, .72, .5, g); put(new THREE.ConeGeometry(.09, .5, 5), lit(c), 0, 1.3, 0, g); const a = rand(0, 7), d = rand(10, 100); g.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); root.add(g); creatures.push({ kind: "glowling", mesh: g, home: g.position.clone(), to: g.position.clone(), wait: rand(0, 3), phase: rand(0, 7), friend: false }); }
    for (let i = 0; i < 8; i++) { const g = new THREE.Group(); put(new THREE.SphereGeometry(.9, 10, 8), flat(0x3a2f6b, { metalness: .5 }), 0, .7, 0, g).scale.set(1, .7, 1.4); for (const x of [-.8, .8]) for (const z of [-.7, 0, .7]) put(new THREE.BoxGeometry(.5, .1, .12), flat(0x14151a), x, .3, z, g); for (const x of [-.25, .25]) put(new THREE.ConeGeometry(.1, .8, 5), lit(0xffd24a), x, 1.3, 1.1, g).rotation.x = .6; const a = rand(0, 7), d = rand(30, 110); g.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); root.add(g); creatures.push({ kind: "beetle", mesh: g, home: g.position.clone(), to: g.position.clone(), wait: rand(0, 3), phase: rand(0, 7), friend: false }); }
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(), m = flat(0x6f8cff, { emissive: 0x223377 }); put(new THREE.SphereGeometry(3, 14, 10), m, 0, 0, 0, g).scale.set(1, .8, 2.6); const tail = put(new THREE.ConeGeometry(2.4, 5, 4), m, 0, 0, -9.5, g); tail.rotation.x = Math.PI / 2; tail.scale.set(1.4, 1, .25); for (const x of [-4.4, 4.4]) put(new THREE.BoxGeometry(4, .25, 1.8), m, x, -.4, 1, g); root.add(g); creatures.push({ kind: "whale", mesh: g, r: 45 + i * 22, a: i * 1.7, h: 24 + i * 5, v: .07 - i * .008 }); }
    for (let i = 0; i < 3; i++) { const g = new THREE.Group(), m = flat(0x8d7bb5); for (const x of [-1.6, 1.6]) for (const z of [-1.4, 1.4]) put(new THREE.CylinderGeometry(.35, .5, 6, 6), m, x, 3, z, g); put(new THREE.DodecahedronGeometry(2.8), m, 0, 7, 0, g); put(new THREE.SphereGeometry(.6, 10, 8), lit(0x7df9ff), 0, 7.6, 2.7, g); g.position.set(rand(-80, 80), 0, rand(-80, 80)); root.add(g); creatures.push({ kind: "guardian", mesh: g, home: g.position.clone(), to: g.position.clone(), wait: 0, phase: rand(0, 7) }); }
    [[0, 34], [-46, -6], [44, 8], [-8, -80], [16, 96]].forEach((p, i) => { const g = new THREE.Group(); put(new THREE.BoxGeometry(1.6, 4, .8), flat(0x7b8794), 0, 2, 0, g); const eye = put(new THREE.OctahedronGeometry(.5), flat(0x3a4250), 0, 3.4, .55, g); g.position.set(p[0], 0, p[1]); root.add(g); stones.push({ i, x: p[0], z: p[1], eye, on: false }); });
    for (let i = 0; i < 30; i++) orbs.push({ mesh: put(new THREE.SphereGeometry(.3, 10, 8), lit(0xfff08a), 0, 1, 0), wait: 0 });
    orbs.forEach((o, i) => moveOrb(o, i < 8 ? 14 : 100));
    const s = store.get().nw || {}; seeds = s.seeds || 0; (s.plants || []).forEach(p => grow(p[0], p[1], 1)); (s.stones || []).forEach(i => light(stones[i]));
    creatures.filter(c => c.friend === false).slice(0, s.friends || 0).forEach(c => { c.friend = true; });
  }
  function moveOrb(o, reach) { const a = rand(0, 7), d = rand(5, reach); o.mesh.position.set(Math.cos(a) * d, 1, Math.sin(a) * d); }
  function grow(x, z, start) {
    const g = new THREE.Group(), c = [0x8affc1, 0xff9ed8, 0x9fd0ff, 0xfff08a][plants.length % 4];
    put(new THREE.CylinderGeometry(.18, .3, 2.2, 6), flat(0xcdb89a), 0, 1.1, 0, g); put(new THREE.IcosahedronGeometry(1.2, 0), lit(c), 0, 2.9, 0, g); put(new THREE.IcosahedronGeometry(.7, 0), lit(c), .8, 2.2, .3, g);
    g.position.set(x, 0, z); g.scale.setScalar(start || .12); root.add(g); plants.push({ x, z, mesh: g });
  }
  function light(s) { if (!s || s.on) return; s.on = true; s.eye.material = lit(0x7df9ff); const beam = put(new THREE.CylinderGeometry(.25, .25, 60, 6), new THREE.MeshBasicMaterial({ color: 0x7df9ff, transparent: true, opacity: .3 }), s.x, 30, s.z); beam.name = "beam"; }
  const progress = () => ({ seeds, plants: plants.length, friends: creatures.filter(c => c.friend).length, stones: stones.filter(s => s.on).length });
  function save() {
    const p = progress(), d = store.get(), was = d.nw && d.nw.done;
    d.nw = { seeds, plants: plants.map(x => [Math.round(x.x * 10) / 10, Math.round(x.z * 10) / 10]), friends: p.friends, stones: stones.filter(s => s.on).map(s => s.i), done: was };
    if (!was && p.friends >= GOALS.friends && p.plants >= GOALS.plants && p.stones >= GOALS.stones) { d.nw.done = true; store.set(d); fx.complete(); return; }
    store.set(d);
  }
  return {
    group: root, solids, pads, build, progress,
    stones: () => stones, creatures: () => creatures, orbs: () => orbs.map(o => o.mesh.position),
    /* what the Use button would do here */
    context(pos) {
      const s = stones.find(x => !x.on && Math.hypot(x.x - pos.x, x.z - pos.z) < 3.5); if (s) return { key: "nw.stone", run: () => { light(s); fx.sound("tierup"); save(); } };
      const c = creatures.find(x => x.friend === false && Math.hypot(x.mesh.position.x - pos.x, x.mesh.position.z - pos.z) < 2.8); if (c) return { key: "nw.befriend", run: () => { c.friend = true; fx.burst(c.mesh.position, 0xff4f8b); fx.sound("rare"); save(); } };
      if (seeds > 0 && pos.y < .4 && plants.length < 60 && !plants.some(x => Math.hypot(x.x - pos.x, x.z - pos.z) < 3)) return { key: "nw.plant", run: () => { seeds--; grow(pos.x + .01, pos.z + 1.4); fx.sound("energy"); save(); } };
      return null;
    },
    update(dt, player) {
      time += dt;
      for (const o of orbs) { o.mesh.position.y = (o.mesh.position.y > 2 ? o.mesh.position.y : 1) + Math.sin(time * 3 + o.mesh.position.x) * .004;
        if (Math.hypot(o.mesh.position.x - player.x, o.mesh.position.z - player.z) < 1.6 && player.y < 2.5) { fx.burst(o.mesh.position, 0xfff08a); fx.sound("click"); seeds++; moveOrb(o, 100); save(); } }
      for (const p of plants) { const s = p.mesh.scale.x; if (s < 1) p.mesh.scale.setScalar(Math.min(1, s + dt * .18)); }
      let followers = 0;
      for (const c of creatures) {
        const m = c.mesh;
        if (c.kind === "island") { m.position.y = c.base + Math.sin(time * .4 + c.phase) * 1.6; m.rotation.y += dt * .03; continue; }
        if (c.kind === "whale") { c.a += c.v * dt; m.position.set(Math.cos(c.a) * c.r, c.h + Math.sin(time * .6 + c.a) * 2, Math.sin(c.a) * c.r); m.rotation.y = -c.a; continue; }
        let tx = c.to.x, tz = c.to.z, v = c.kind === "guardian" ? 1.2 : 1.6;
        if (c.friend) { const k = followers++; tx = player.x + Math.cos(k * 1.3) * (2.2 + k * .22); tz = player.z + Math.sin(k * 1.3) * (2.2 + k * .22); v = Math.min(11, Math.hypot(tx - m.position.x, tz - m.position.z) * 2.2); }
        else { c.wait -= dt; if (c.wait <= 0) { c.wait = rand(3, 8); c.to.set(c.home.x + rand(-8, 8), 0, c.home.z + rand(-8, 8)); } }
        const dx = tx - m.position.x, dz = tz - m.position.z, d = Math.hypot(dx, dz);
        if (d > .4) { m.position.x += dx / d * v * dt; m.position.z += dz / d * v * dt; m.rotation.y = Math.atan2(dx, dz); c.phase += dt * v * 3; m.position.y = c.kind === "glowling" ? Math.abs(Math.sin(c.phase)) * .6 : 0; }
      }
    }
  };
}
