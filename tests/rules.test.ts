// テストケース.md 1〜5章
import { describe, expect, it } from 'vitest';
import { BITS, give, LINES, newGame, place, shared, SQUARES, winAt, winLines, wonFeatures } from '../src/core/rules';

const boardWith = (line: readonly number[], ps: number[]): number[] => {
  const b = Array<number>(16).fill(-1);
  line.forEach((c, i) => (b[c] = ps[i]!));
  return b;
};
const DRAW = [7, 9, 3, 8, 10, 2, 11, 13, 15, 5, 12, 0, 1, 14, 4, 6];

describe('1 はじめ', () => {
  it('16匹・空き16マス・渡すから・四角ルールは初期なし', () => {
    const st = newGame(1);
    expect(new Set(st.avail).size).toBe(16);
    expect(st.board).toEqual(Array(16).fill(-1));
    expect(st.phase).toBe('give');
    expect(st.sq).toBe(false);
  });
  it('先手はランダムで、参照実装と同じ 496/1000。指定もできる', () => {
    let n = 0;
    for (let s = 1; s <= 1000; s++) n += newGame(s).first;
    expect(n).toBe(496);
    expect(newGame(1, false, 1).first).toBe(1);
    expect(newGame(1, false, 0).first).toBe(0);
  });
});

describe('2 勝ち判定', () => {
  const cases = BITS.flatMap((bit) => ([1, 0] as const).flatMap((has) => LINES.map((line) => ({ bit, has, line }))));
  it('80通りある', () => expect(cases).toHaveLength(80));
  it.each(cases)('特徴 $bit=$has を $line で共有', ({ bit, has, line }) => {
    const [x, y, z] = BITS.filter((b) => b !== bit) as [number, number, number];
    const base = has ? bit : 0;
    const ps = [base | x | y, base | z, base | x, base | y | z];
    expect(winAt(boardWith(line, ps), line[3]!, false)).toBe(true);
    expect(shared(ps)).toEqual([[bit, has]]);
  });
  it('共有する特徴がなければそろわない', () => {
    const ps = [12, 3, 10, 5];
    expect(shared(ps)).toEqual([]);
    expect(winAt(boardWith(LINES[0]!, ps), 3, false)).toBe(false);
  });
  it('2つの特徴で同時にそろうと両方を返す', () => expect(shared([14, 12, 13, 15])).toEqual([[8, 1], [4, 1]]));
  it('3匹だけではそろわない', () => expect(winAt(boardWith([0, 1, 2], [15, 14, 13]), 2, false)).toBe(false));
});

describe('3 四角ルール', () => {
  it('9か所ある', () => expect(SQUARES).toHaveLength(9));
  it.each(SQUARES.map((s) => [s]))('%s は「あり」だけ勝ち', (s) => {
    const b = boardWith(s, [12, 10, 9, 8]);
    expect(winAt(b, s[3]!, true)).toBe(true);
    expect(winAt(b, s[3]!, false)).toBe(false);
  });
});

describe('4 流れ', () => {
  it('渡す→相手が置く→同じ人が渡す。使った猫・埋まったマスはだめ', () => {
    const st = newGame(7, false, 0);
    give(st, 5);
    expect([st.cur, st.phase, st.hand, st.avail.includes(5)]).toEqual([1, 'place', 5, false]);
    place(st, 0);
    expect([st.cur, st.phase, st.board[0], st.placed]).toEqual([1, 'give', 5, 1]);
    expect(() => give(st, 5)).toThrow();
    give(st, 6);
    expect(() => place(st, 0)).toThrow();
  });
  it('そろえた人の勝ち', () => {
    const st = newGame(7, false, 0);
    for (const [i, p] of [12, 10, 9, 8].entries()) {
      give(st, p);
      place(st, i);
    }
    expect([st.phase, st.winner]).toEqual(['over', 0]);
    expect(st.lines).toEqual([[[0, 1, 2, 3], [[8, 1]]]]);
  });
  it('2本の列が同じ特徴でそろっても、特徴は1回だけ数える', () => {
    expect(wonFeatures({ lines: [[[0, 1, 2, 3], [[8, 1]]], [[0, 4, 8, 12], [[8, 1], [1, 0]]]] })).toEqual([[8, 1], [1, 0]]);
  });
});

describe('5 引き分け', () => {
  it('16匹置いてそろわなければ引き分け', () => {
    const st = newGame(1, false, 0);
    DRAW.forEach((p, c) => {
      give(st, p);
      place(st, c);
    });
    expect([st.draw, st.winner, st.phase, st.placed]).toEqual([true, null, 'over', 16]);
  });
  it('同じ並べ方でも四角ルール「あり」だとそろう', () => expect(winLines(DRAW, true).length).toBeGreaterThan(0));
});
