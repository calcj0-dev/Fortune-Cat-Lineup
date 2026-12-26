// 強さの確認：CPU どうしの自動対戦（先手後手を入れ替えて N 局ずつ）。使い方：node sim/strength.js [N] [sq]
const R = require('./core.js'); const N = +process.argv[2] || 200, sq = process.argv[3] === 'sq';
const pairs = [['easy','easy'],['normal','easy'],['strong','easy'],['strong','normal'],['strong','strong'],['normal','normal']];
const out = [];
for (const [a, b] of pairs) {
  let wa = 0, wb = 0, d = 0;
  for (let i = 0; i < N; i++) { const lv = i % 2 ? [a, b] : [b, a]; const st = R.playCpuGame(lv, 1000 + i, sq); if (st.draw) d++; else if (lv[st.winner] === a && (a !== b || st.winner === (i % 2 ? 0 : 1))) wa++; else wb++; }
  out.push({ a, b, wa, wb, d });
}
let worst = 0;
for (let i = 0; i < 40; i++) { const st = R.newGame(5000 + i, sq); let planned = null; const lv = ['strong', 'strong'];
  while (st.phase !== 'over') { if (st.phase === 'give') { R.give(st, R.cpuGive(st, 'strong', planned)); planned = null; } else { const t = Date.now(); const [c, p] = R.cpuPlace(st, 'strong'); worst = Math.max(worst, Date.now() - t); planned = p; R.place(st, c); } } }
console.log(JSON.stringify({ N, sq, out, worstStrongMoveMs: worst }));
