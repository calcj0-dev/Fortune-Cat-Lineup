// IDEA-068 福ねこならべ ルールと CPU（sim/rules.py と同じ動き。本番は src/core/*.ts）
const Rules = (() => {
  const FEATURES = [[8, 'big', 'small'], [4, 'white', 'black'], [2, 'right', 'left'], [1, 'coin', 'nocoin']];
  const LINES = [[0,1,2,3],[4,5,6,7],[8,9,10,11],[12,13,14,15],[0,4,8,12],[1,5,9,13],[2,6,10,14],[3,7,11,15],[0,5,10,15],[3,6,9,12]];
  const SQUARES = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) SQUARES.push([r*4+c, r*4+c+1, r*4+c+4, r*4+c+5]);
  const EXACT_EMPTY = 9, NODE_LIMIT = 300000;
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const linesOf = sq => sq ? LINES.concat(SQUARES) : LINES;
  const THROUGH = { false: [], true: [] };
  for (let c = 0; c < 16; c++) { THROUGH[false].push(LINES.filter(l => l.includes(c))); THROUGH[true].push(LINES.concat(SQUARES).filter(l => l.includes(c))); }
  function shared(ps) { let a = 15, o = 0; for (const p of ps) { a &= p; o |= p; } const out = []; for (const [bit] of FEATURES) { if (a & bit) out.push([bit, 1]); else if (!(o & bit)) out.push([bit, 0]); } return out; }
  function winAt(b, c, sq) {
    for (const l of THROUGH[!!sq][c]) { let a = 15, o = 0, full = true; for (const i of l) { const p = b[i]; if (p < 0) { full = false; break; } a &= p; o |= p; } if (full && (a || (~o & 15))) return true; }
    return false;
  }
  function winLines(b, sq) { const out = []; for (const l of linesOf(sq)) { const ps = l.map(i => b[i]); if (ps.includes(-1)) continue; const s = shared(ps); if (s.length) out.push([l, s]); } return out; }
  function newGame(seed, squareRule = false, first = null) {
    const rnd = mulberry32(seed); if (first === null) first = rnd() < 0.5 ? 0 : 1;
    return { board: Array(16).fill(-1), avail: [...Array(16).keys()], hand: -1, cur: first, first, phase: 'give', sq: !!squareRule, placed: 0, winner: null, draw: false, lines: [], lastGiftBy: null, _rnd: rnd };
  }
  function give(st, p) { if (st.phase !== 'give' || !st.avail.includes(p)) throw Error('give'); st.avail = st.avail.filter(x => x !== p); st.hand = p; st.lastGiftBy = st.cur; st.cur = 1 - st.cur; st.phase = 'place'; }
  function place(st, c) {
    if (st.phase !== 'place' || st.board[c] !== -1) throw Error('place');
    st.board[c] = st.hand; st.hand = -1; st.placed++;
    if (winAt(st.board, c, st.sq)) { st.winner = st.cur; st.phase = 'over'; st.lines = winLines(st.board, st.sq).filter(x => x[0].includes(c)); }
    else if (!st.avail.length) { st.draw = true; st.phase = 'over'; }
    else st.phase = 'give';
  }
  const empties = b => { const o = []; for (let i = 0; i < 16; i++) if (b[i] === -1) o.push(i); return o; };
  function winCells(b, p, sq) { const o = []; for (const c of empties(b)) { b[c] = p; const w = winAt(b, c, sq); b[c] = -1; if (w) o.push(c); } return o; }
  const isSafe = (b, g, sq) => winCells(b, g, sq).length === 0;
  const safeGifts = (b, av, sq) => av.filter(g => isSafe(b, g, sq));
  const pick = (rnd, xs) => xs[Math.floor(rnd() * xs.length)];
  const ABORT = {};
  function danger(b, sq) {
    const out = [];
    for (const l of linesOf(sq)) { let a = 15, n = 15, k = 0; for (const i of l) { const p = b[i]; if (p < 0) continue; a &= p; n &= ~p & 15; k++; } if (k === 3 && (a || n)) out.push(a, n); }
    return out;
  }
  function hits(D, g) { for (let i = 0; i < D.length; i += 2) if ((g & D[i]) || (~g & D[i + 1] & 15)) return true; return false; }
  function solve(b, hand, av, sq, tt, ctr) {
    if (++ctr.n > NODE_LIMIT) throw ABORT;
    if (hits(danger(b, sq), hand)) return 1;
    if (!av.length) return 0;
    const key = b.join(',') + '|' + hand;
    const hv = tt.get(key); if (hv !== undefined) return hv;
    let best = -1;
    for (let c = 0; c < 16 && best < 1; c++) {
      if (b[c] !== -1) continue;
      b[c] = hand; const D = danger(b, sq);
      for (const g of av) { if (hits(D, g)) continue; const r = -solve(b, g, av.filter(x => x !== g), sq, tt, ctr); if (r > best) best = r; if (best === 1) break; }
      b[c] = -1;
    }
    tt.set(key, best); return best;
  }
  function heuristicMoves(b, hand, av, sq) {
    const sc = [];
    for (const c of empties(b)) {
      b[c] = hand;
      for (const g of av) {
        if (!isSafe(b, g, sq)) continue;
        const rest = av.filter(x => x !== g); let worst = 0;
        for (const c2 of empties(b)) { b[c2] = g; const n = rest.length ? safeGifts(b, rest, sq).length : 1; b[c2] = -1; if (n > worst) worst = n; }
        sc.push([-worst, c, g]);
      }
      b[c] = -1;
    }
    return sc;
  }
  function cpuPlace(st, level) {
    const b = st.board, h = st.hand, sq = st.sq, rnd = st._rnd, av = st.avail;
    const wins = winCells(b, h, sq);
    if (level === 'easy') { if (wins.length && rnd() < 0.5) return [wins[0], null]; return [pick(rnd, empties(b)), null]; }
    if (wins.length) return [wins[0], null];
    if (level === 'normal') {
      let best = -1, cells = [];
      for (const c of empties(b)) { b[c] = h; const n = safeGifts(b, av, sq).length; b[c] = -1; if (n > best) { best = n; cells = [c]; } else if (n === best) cells.push(c); }
      return [pick(rnd, cells), null];
    }
    if (empties(b).length <= EXACT_EMPTY) {
      const bb = b.slice(), tt = new Map(), ctr = { n: 0 }, res = { 1: [], 0: [], '-1': [] };   // 盤の写しで読む
      try {
        for (const c of empties(bb)) {
          bb[c] = h; const D = danger(bb, sq);
          for (const g of av) { const v = hits(D, g) ? -1 : -solve(bb, g, av.filter(x => x !== g), sq, tt, ctr); if (v === 1) return [c, g]; res[v].push([c, g]); }
          bb[c] = -1;
        }
        for (const v of [1, 0, -1]) if (res[v].length) return pick(rnd, res[v]);
      } catch (e) { if (e !== ABORT) throw e; }
    }
    const sc = heuristicMoves(b, h, av, sq);
    if (!sc.length) return [pick(rnd, empties(b)), null];
    const top = Math.max(...sc.map(x => x[0]));
    return pick(rnd, sc.filter(x => x[0] === top).map(x => [x[1], x[2]]));
  }
  function cpuGive(st, level, planned = null) {
    const b = st.board, sq = st.sq, rnd = st._rnd, av = st.avail;
    if (planned !== null && av.includes(planned)) return planned;
    const safe = safeGifts(b, av, sq);
    if (level === 'easy') { if (rnd() < 1 / 3 || !safe.length) return pick(rnd, av); return pick(rnd, safe); }
    return safe.length ? pick(rnd, safe) : pick(rnd, av);
  }
  function playCpuGame(levels, seed, squareRule = false) {
    const st = newGame(seed, squareRule); let planned = null; const log = [];
    while (st.phase !== 'over') {
      const lv = levels[st.cur];
      if (st.phase === 'give') { const g = cpuGive(st, lv, planned); give(st, g); log.push('g' + g); planned = null; }
      else { const [c, p] = cpuPlace(st, lv); planned = p; place(st, c); log.push('p' + c); }
    }
    st.log = log; return st;
  }
  return { FEATURES, LINES, SQUARES, EXACT_EMPTY, NODE_LIMIT, danger, hits, mulberry32, shared, winAt, winLines, newGame, give, place, empties, winCells, safeGifts, solve, cpuPlace, cpuGive, playCpuGame };
})();
if (typeof module !== 'undefined') module.exports = Rules;
