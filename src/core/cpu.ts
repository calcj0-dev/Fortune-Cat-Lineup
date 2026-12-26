// CPU（やさしい・ふつう・つよい。設計書 5章）。乱数を使う順番も sim/core.js と同じ。
// 「渡すと相手が勝てる猫」を 16 ビットの集合で持ち、読み切りを速くしている（選ぶ手は参照実装と同じ。照合 120局で確認）
import { pick, type Rng } from './rng';
import { empties, give, linesOf, newGame, place, winAt, type Piece, type Player, type State } from './rules';

export type Level = 'easy' | 'normal' | 'strong';
export const LEVELS: readonly Level[] = ['easy', 'normal', 'strong'];
export type CpuParams = { easy: { missWin: number; badGift: number }; strong: { exactEmpty: number; nodeLimit: number } };
export const DEFAULT_PARAMS: CpuParams = { easy: { missWin: 0.5, badGift: 1 / 3 }, strong: { exactEmpty: 9, nodeLimit: 300000 } };
/** 置くマスと、次に渡すつもりの猫（つよいだけ） */
export type Move = [cell: number, planned: Piece | null];
export type CpuView = Pick<State, 'board' | 'hand' | 'avail' | 'sq' | 'rnd'>;

// HIT[a*16+n]：全部が持つ特徴 a か、全部が持たない特徴 n のどれかに当てはまる猫の集合
const HIT = new Int32Array(256);
for (let a = 0; a < 16; a++) for (let n = 0; n < 16; n++) for (let g = 0; g < 16; g++) if (g & a || ~g & n & 15) HIT[a * 16 + n]! |= 1 << g;
const FLAT = { plain: Uint8Array.from(linesOf(false).flat()), square: Uint8Array.from(linesOf(true).flat()) };

/** いまの盤で、置けば勝てる猫の集合（＝渡すと危ない猫） */
export function dangerMask(b: ArrayLike<number>, sq: boolean): number {
  const L = sq ? FLAT.square : FLAT.plain;
  let mask = 0;
  for (let i = 0; i < L.length; i += 4) {
    let and = 15, none = 15, k = 0;
    for (let j = i; j < i + 4; j++) {
      const p = b[L[j]!]!;
      if (p < 0) continue;
      and &= p;
      none &= ~p;
      k++;
    }
    if (k === 3) mask |= HIT[and * 16 + (none & 15)]!;
  }
  return mask;
}

const maskOf = (ps: readonly Piece[]): number => ps.reduce((m, p) => m | (1 << p), 0);
const countBits = (m: number): number => {
  let n = 0;
  for (; m; m &= m - 1) n++;
  return n;
};
const safeGifts = (b: number[], av: readonly Piece[], sq: boolean): Piece[] => {
  const d = dangerMask(b, sq);
  return av.filter((g) => !(d & (1 << g)));
};
function winCells(b: number[], p: Piece, sq: boolean): number[] {
  return empties(b).filter((c) => {
    b[c] = p;
    const w = winAt(b, c, sq);
    b[c] = -1;
    return w;
  });
}

class Abort extends Error {}
const POW32 = Array.from({ length: 9 }, (_, i) => 32 ** i);

/** 最後まで読む。1=置く人の勝ち、0=引き分け、-1=負け。上限を超えたら Abort */
function makeSolver(b: number[], sq: boolean, limit: number) {
  const cells = empties(b); // 空き9マス以下なので、盤の違いは 9×5 ビットで表せる
  const tt = new Map<number, number>();
  let nodes = 0;
  return function solve(hand: Piece, av: number, key: number): number {
    if (++nodes > limit) throw new Abort();
    if (dangerMask(b, sq) & (1 << hand)) return 1;
    if (!av) return 0;
    const k = key * 16 + hand;
    const known = tt.get(k);
    if (known !== undefined) return known;
    let best = -1;
    for (let i = 0; i < cells.length && best < 1; i++) {
      const c = cells[i]!;
      if (b[c] !== -1) continue;
      b[c] = hand;
      const nk = key + (hand + 1) * POW32[i]!;
      for (let rest = av & ~dangerMask(b, sq); rest; rest &= rest - 1) {
        const low = rest & -rest;
        const r = -solve(31 - Math.clz32(low), av & ~low, nk);
        if (r > best) best = r;
        if (best === 1) break;
      }
      b[c] = -1;
    }
    tt.set(k, best);
    return best;
  };
}

/** 読み切り。上限を超えたら null */
function exactMove(v: CpuView, limit: number): Move | null {
  const b = v.board.slice();
  const cells = empties(b);
  const solve = makeSolver(b, v.sq, limit);
  const av = maskOf(v.avail);
  const draws: Move[] = [];
  const losses: Move[] = [];
  try {
    for (const [i, c] of cells.entries()) {
      b[c] = v.hand;
      const d = dangerMask(b, v.sq);
      for (const g of v.avail) {
        const r = d & (1 << g) ? -1 : -solve(g, av & ~(1 << g), (v.hand + 1) * POW32[i]!);
        if (r === 1) return [c, g];
        (r === 0 ? draws : losses).push([c, g]);
      }
      b[c] = -1;
    }
  } catch (e) {
    if (e instanceof Abort) return null;
    throw e;
  }
  const list = draws.length ? draws : losses;
  return list.length ? pick(v.rnd, list) : null;
}

/** 見積もり：相手がどこに置いても、相手に残る安全な猫がいちばん少なくなる組み合わせ */
function heuristicMove(v: CpuView): Move | null {
  const b = v.board.slice();
  const av = maskOf(v.avail);
  let best = Infinity;
  let list: Move[] = [];
  for (const c of empties(b)) {
    b[c] = v.hand;
    const d = dangerMask(b, v.sq);
    for (const g of v.avail) {
      if (d & (1 << g)) continue;
      const rest = av & ~(1 << g);
      let worst = 0;
      for (const c2 of empties(b)) {
        b[c2] = g;
        worst = Math.max(worst, rest ? countBits(rest & ~dangerMask(b, v.sq)) : 1);
        b[c2] = -1;
      }
      if (worst < best) {
        best = worst;
        list = [];
      }
      if (worst === best) list.push([c, g]);
    }
    b[c] = -1;
  }
  return list.length ? pick(v.rnd, list) : null;
}

export function cpuPlace(v: CpuView, level: Level, prm: CpuParams = DEFAULT_PARAMS): Move {
  const b = v.board.slice();
  const free = empties(b);
  const wins = winCells(b, v.hand, v.sq);
  if (level === 'easy') return [wins.length && v.rnd() < 1 - prm.easy.missWin ? wins[0]! : pick(v.rnd, free), null];
  if (wins.length) return [wins[0]!, null];
  if (level === 'normal') {
    let best = -1;
    let cells: number[] = [];
    for (const c of free) {
      b[c] = v.hand;
      const n = safeGifts(b, v.avail, v.sq).length;
      b[c] = -1;
      if (n > best) {
        best = n;
        cells = [];
      }
      if (n === best) cells.push(c);
    }
    return [pick(v.rnd, cells), null];
  }
  const exact = free.length <= prm.strong.exactEmpty ? exactMove(v, prm.strong.nodeLimit) : null;
  return exact ?? heuristicMove(v) ?? [pick(v.rnd, free), null];
}

export function cpuGive(v: Omit<CpuView, 'hand'>, level: Level, planned: Piece | null = null, prm: CpuParams = DEFAULT_PARAMS): Piece {
  if (planned !== null && v.avail.includes(planned)) return planned;
  const safe = safeGifts(v.board, v.avail, v.sq);
  if (level === 'easy' && v.rnd() < prm.easy.badGift) return pick(v.rnd, v.avail);
  return pick(v.rnd, safe.length ? safe : v.avail);
}

/** CPU どうしの対局（照合と自動対戦のテスト用） */
export function playCpuGame(levels: readonly [Level, Level], seed: number, sq = false, first: Player | null = null): { st: State; log: string[]; worstMs: number } {
  const st = newGame(seed, sq, first);
  const log: string[] = [];
  let planned: Piece | null = null;
  let worstMs = 0;
  while (st.phase !== 'over') {
    const lv = levels[st.cur];
    if (st.phase === 'give') {
      const g = cpuGive(st, lv, planned);
      planned = null;
      give(st, g);
      log.push(`g${g}`);
    } else {
      const t = performance.now();
      const [c, p] = cpuPlace(st, lv);
      worstMs = Math.max(worstMs, performance.now() - t);
      planned = p;
      place(st, c);
      log.push(`p${c}`);
    }
  }
  return { st, log, worstMs };
}

export type WorkerRequest = { id: number; board: number[]; hand: Piece; avail: Piece[]; sq: boolean; seed: number; level: Level; prm: CpuParams };
export type WorkerReply = { id: number; move: Move; ms: number };
export type { Rng };
