// ルール（sim/core.js を型付きにしたもの。画面のことは知らない）。正しさの基準は sim/rules.py
import { mulberry32, type Rng } from './rng';

/** 0〜15。8=大、4=白、2=右手、1=小判あり（0 ならその逆） */
export type Piece = number;
export type Player = 0 | 1;
export type Bit = 8 | 4 | 2 | 1;
export type Feature = [bit: Bit, has: 0 | 1];
export type WonLine = [cells: number[], features: Feature[]];
export type State = {
  board: number[]; // 16マス、左上から右へ。-1 は空き
  avail: Piece[]; // まだ渡していない招き猫（小さい番号順）
  hand: number; // 置く番の人が持っている招き猫。-1 はなし
  cur: Player;
  first: Player;
  phase: 'give' | 'place' | 'over';
  sq: boolean;
  placed: number;
  winner: Player | null;
  draw: boolean;
  lines: WonLine[];
  rnd: Rng;
};

export const BITS: readonly Bit[] = [8, 4, 2, 1];
export const LINES: readonly number[][] = [
  [0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15],
  [0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15],
  [0, 5, 10, 15], [3, 6, 9, 12],
];
export const SQUARES: readonly number[][] = [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => [r * 4 + c, r * 4 + c + 1, r * 4 + c + 4, r * 4 + c + 5]));
const ALL = [...LINES, ...SQUARES];
export const linesOf = (sq: boolean): readonly number[][] => (sq ? ALL : LINES);
const through = (sq: boolean) => Array.from({ length: 16 }, (_, c) => linesOf(sq).filter((l) => l.includes(c)));
const THROUGH = { plain: through(false), square: through(true) };

/** 招き猫たちが共有している特徴 */
export function shared(ps: readonly Piece[]): Feature[] {
  let and = 15;
  let or = 0;
  for (const p of ps) {
    and &= p;
    or |= p;
  }
  const out: Feature[] = [];
  for (const bit of BITS) {
    if (and & bit) out.push([bit, 1]);
    else if (!(or & bit)) out.push([bit, 0]);
  }
  return out;
}

/** マス c を通る列でそろったか */
export function winAt(b: readonly number[], c: number, sq: boolean): boolean {
  return (sq ? THROUGH.square : THROUGH.plain)[c]!.some((l) => {
    const ps = l.map((i) => b[i]!);
    return !ps.includes(-1) && shared(ps).length > 0;
  });
}

export function winLines(b: readonly number[], sq: boolean): WonLine[] {
  const out: WonLine[] = [];
  for (const l of linesOf(sq)) {
    const ps = l.map((i) => b[i]!);
    if (ps.includes(-1)) continue;
    const s = shared(ps);
    if (s.length) out.push([[...l], s]);
  }
  return out;
}

export function newGame(seed: number, squareRule = false, first: Player | null = null): State {
  const rnd = mulberry32(seed);
  const f: Player = first ?? (rnd() < 0.5 ? 0 : 1);
  return {
    board: Array<number>(16).fill(-1), avail: Array.from({ length: 16 }, (_, i) => i), hand: -1, cur: f, first: f,
    phase: 'give', sq: squareRule, placed: 0, winner: null, draw: false, lines: [], rnd,
  };
}

export function give(st: State, p: Piece): void {
  if (st.phase !== 'give' || !st.avail.includes(p)) throw new Error('その招き猫は渡せません');
  st.avail = st.avail.filter((x) => x !== p);
  st.hand = p;
  st.cur = st.cur === 0 ? 1 : 0;
  st.phase = 'place';
}

export function place(st: State, c: number): void {
  if (st.phase !== 'place' || st.board[c] !== -1) throw new Error('そのマスには置けません');
  st.board[c] = st.hand;
  st.hand = -1;
  st.placed++;
  if (winAt(st.board, c, st.sq)) {
    st.winner = st.cur;
    st.phase = 'over';
    st.lines = winLines(st.board, st.sq).filter(([l]) => l.includes(c));
  } else if (!st.avail.length) {
    st.draw = true;
    st.phase = 'over';
  } else st.phase = 'give';
}

export const empties = (b: readonly number[]): number[] => b.flatMap((p, i) => (p === -1 ? [i] : []));

/** 決着したときの、そろった特徴（列が2本でも同じ特徴は1回だけ） */
export function wonFeatures(st: Pick<State, 'lines'>): Feature[] {
  const all = st.lines.flatMap(([, f]) => f);
  return BITS.flatMap((b) => all.filter(([x]) => x === b).slice(0, 1));
}
