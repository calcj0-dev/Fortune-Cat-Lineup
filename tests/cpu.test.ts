// テストケース.md 6・7章
import { describe, expect, it } from 'vitest';
import { cpuGive, cpuPlace, playCpuGame, type Level } from '../src/core/cpu';
import { mulberry32 } from '../src/core/rng';
import { empties, give, newGame, place, type State } from '../src/core/rules';

const board = Array<number>(16).fill(-1);
[board[0], board[1], board[2]] = [12, 10, 9]; // 大が3匹
const placing = (seed: number) => ({ board, hand: 8, avail: [0, 1, 2, 4, 15], sq: false, rnd: mulberry32(seed) });
const giving = (seed: number) => ({ board, avail: [15, 0, 1], sq: false, rnd: mulberry32(seed) });
const seeds = Array.from({ length: 300 }, (_, i) => i + 1);

describe('6 CPU の基本', () => {
  it.each(['normal', 'strong'] as Level[])('%s は勝てる場所に必ず置き、相手が勝てる猫を渡さない', (lv) => {
    for (const s of seeds.slice(0, 40)) {
      expect(cpuPlace(placing(s), lv)[0]).toBe(3);
      expect(cpuGive(giving(s), lv)).not.toBe(15);
    }
  });
  it('やさしいの見落としと渡しまちがいが参照実装と同じ回数（162回・35回）', () => {
    expect(seeds.filter((s) => cpuPlace(placing(s), 'easy')[0] === 3)).toHaveLength(162);
    expect(seeds.filter((s) => cpuGive(giving(s), 'easy') === 15)).toHaveLength(35);
  });
  it('考えるときに盤を書きかえない', () => {
    const before = board.slice();
    for (const lv of ['easy', 'normal', 'strong'] as Level[]) cpuPlace({ ...placing(1), hand: 0 }, lv);
    expect(board).toEqual(before);
  });
});

// 参照用の素直な全探索（空き6マス以下で、速い読み切りの答えを確かめる）
function value(st: State): number {
  if (st.phase === 'over') return st.draw ? 0 : 1; // 直前に置いた人から見た値
  let best = -1;
  for (const g of st.avail) {
    const a = { ...st, board: st.board.slice() };
    give(a, g);
    let opp = -1;
    for (const c of empties(a.board)) {
      const b = { ...a, board: a.board.slice() };
      place(b, c);
      opp = Math.max(opp, value(b));
      if (opp === 1) break;
    }
    best = Math.max(best, -opp);
    if (best === 1) break;
  }
  return best;
}

describe('7 つよいの読み切り', () => {
  it('空き6マスの局面で、選んだ手がいつも最善（素直な全探索と同じ値）', { timeout: 60000 }, () => {
    let checked = 0;
    for (let s = 1; checked < 12 && s < 200; s++) {
      const st = newGame(s);
      while (st.phase !== 'over' && !(st.phase === 'place' && st.placed === 10)) {
        if (st.phase === 'give') give(st, cpuGive(st, 'normal'));
        else place(st, cpuPlace(st, 'normal')[0]);
      }
      if (st.phase === 'over') continue;
      const after = (c: number): State => {
        const x = { ...st, board: st.board.slice() };
        place(x, c);
        return x;
      };
      const best = Math.max(...empties(st.board).map((c) => value(after(c))));
      const [c, planned] = cpuPlace(st, 'strong');
      const x = after(c);
      expect(value(x)).toBe(best);
      if (planned !== null && x.phase === 'give') expect(value({ ...x, avail: x.avail })).toBe(best);
      checked++;
    }
    expect(checked).toBe(12);
  });
  it('1手は1秒未満', { timeout: 60000 }, () => {
    let worst = 0;
    for (let s = 0; s < 12; s++) worst = Math.max(worst, playCpuGame(['strong', 'strong'], 5000 + s, s % 2 === 1).worstMs);
    console.log(`つよいの1手 最大 ${worst.toFixed(0)}ms`);
    expect(worst).toBeLessThan(1000);
  });
});
