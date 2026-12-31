// Monte-Carlo balance check for Card Duel. Mirrors the rules in js/cards.js (gDuel).
// Run: node tools/sim-duel.cjs
global.window = {}; require('../js/content-battle.js'); require('../js/content-cards.js'); require('../js/cardart.js');
const B = window.NPCME_BATTLE, ST = window.NPCME_CARD_STATS;
function mult(a, d) { const ta = B.types[a], td = B.types[d]; if (ta && ta.beats === d) return 2; if (td && td.beats === a) return -1; return 1; }
function roll(d) { if (d <= 0) return 0; let v = d * (0.85 + Math.random() * 0.3); if (Math.random() < B.critChance) v *= 1.5; return Math.max(5, Math.round(v / 5) * 5); }
function side(st) { return { st, hp: st.hp, max: st.hp, en: 0, weak: 0, stun: false }; }
function act(A, D, m) {
  A.en -= m.cost; const fx = m.fx || {}; let bonus = 0;
  if (fx.stun && Math.random() < .5) D.stun = true;
  if (fx.surge && Math.random() < .5) bonus = fx.surge;
  let dmg = m.dmg + bonus - A.weak; A.weak = 0; const k = mult(A.st.type, D.st.type);
  dmg = roll(dmg); if (k === 2) dmg = Math.round(dmg * B.weakMult / 5) * 5; if (k === -1) dmg -= B.resist; D.hp -= Math.max(0, dmg);
  if (fx.heal) A.hp = Math.min(A.max, A.hp + fx.heal); if (fx.drain) D.en = Math.max(0, D.en - fx.drain);
  if (fx.weaken) D.weak = fx.weaken; if (fx.recoil) A.hp -= fx.recoil;
}
function ai(S, smart) {
  const aff = S.st.moves.filter(m => m.cost <= S.en).sort((a, b) => b.dmg - a.dmg);
  const big = S.st.moves.slice().sort((a, b) => b.dmg - a.dmg)[0];
  if (!aff.length) return null;
  if (aff[0] !== big && S.en + 1 >= big.cost && Math.random() < (smart ? .6 : .45) && S.hp > S.max * .3) return null;
  return aff[0];
}
function fight(pst, est) {
  const P = side(pst), X = side(est);
  for (let turn = 0; turn < 60; turn++) {
    for (const [A, D, smart] of [[P, X, true], [X, P, false]]) {
      if (A.stun) { A.stun = false; continue; }
      A.en = Math.min(5, A.en + 1); const m = ai(A, smart); if (m) act(A, D, m);
      if (X.hp <= 0) return 1; if (P.hp <= 0) return 0;
    }
  }
  return 0;
}
const N = 4000, ids = Object.keys(B.stats), rows = [];
for (const tier of [1, 2, 4]) for (const id of ids) {
  const r = { card: id + ' T' + tier };
  B.enemies.forEach((e, i) => { const est = ST(null, 1, Object.assign({ no: 0, retreat: 2, flavor: {} }, e)); let w = 0; for (let k = 0; k < N; k++) w += fight(ST(id, tier), est); r['A' + (i + 1)] = Math.round(w / N * 100); });
  rows.push(r);
}
console.table(rows);
