// 照合（設計書 6章）：sim/crosscheck.py と同じ 120局を回し、sim/rules.py の答えと比べる
import { describe, expect, it } from 'vitest';
import { playCpuGame, type Level } from '../src/core/cpu';
import cases from './fixtures/crosscheck-120.json';

describe('照合：rules.py と同じ結果', () => {
  it('120局：置いた順・渡した猫・勝ち負け・そろった列の食い違いが 0 件', { timeout: 60000 }, () => {
    expect(cases).toHaveLength(120);
    const bad = cases.filter((c) => {
      const { st, log } = playCpuGame(c.lv as [Level, Level], c.seed, c.sq);
      return JSON.stringify([log, st.winner, st.draw, st.lines]) !== JSON.stringify([c.log, c.winner, c.draw, c.lines]);
    });
    expect(bad.map((c) => c.seed)).toEqual([]);
  });
});
