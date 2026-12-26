// テストケース.md 8章：自動対戦の表と同じ数字になるか（sim/strength.js と同じ種・順番）。
// 組み合わせごとにファイルを分け、同時に動かして時間を縮めている
import { expect, it } from 'vitest';
import { playCpuGame, type Level } from '../../src/core/cpu';

/** a が勝った数・b が勝った数・引き分け */
export type Row = [a: Level, b: Level, wins: [number, number, number]];

export function strengthTests(sq: boolean, rows: Row[]): void {
  const n = sq ? 100 : 200;
  it.each(rows)(`四角${sq ? 'あり' : 'なし'} ${n}局 %s 対 %s`, { timeout: 120000 }, (a, b, want) => {
    const got = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const lv: [Level, Level] = i % 2 ? [a, b] : [b, a];
      const { st } = playCpuGame(lv, 1000 + i, sq);
      got[st.draw ? 2 : st.winner === (i % 2 ? 0 : 1) ? 0 : 1]!++;
    }
    expect(got).toEqual(want);
  });
}
