import { describe, expect, it } from 'vitest';
import { config, cpuParams, dataErrors, messages, portalUrl, seo, validateData } from '../src/data';
import { DEFAULT_PARAMS } from '../src/core/cpu';
import { catName, featurePhrase } from '../src/i18n';
import { shareText, type Outcome } from '../src/share/share';
import { shared } from '../src/core/rules';
import { catSvg } from '../src/ui/art';
import { EXAMPLE, PAIRS } from '../src/ui/guide';

const over = (winner: 0 | 1 | null): Outcome =>
  winner === null ? { winner, draw: true, placed: 16, lines: [] } : { winner, draw: false, placed: 9, lines: [[[0, 1, 2, 3], [[8, 1], [4, 1]]]] };

describe('data', () => {
  it('中身に問題がない', () => expect(dataErrors()).toEqual([]));
  it('こわれた data を見つける', () => {
    expect(validateData({ ...config, features: config.features.slice(1) }, messages, seo)).not.toEqual([]);
    expect(validateData(config, { ja: messages.ja, en: { ...messages.en, start: '' } }, seo)).toContain('i18n.en.start が空');
    const { start: _, ...rest } = messages.en;
    expect(validateData(config, { ja: messages.ja, en: rest }, seo)).toContain('i18n.en に start が無い');
  });
  it('CPU の数字が、照合したものと同じ', () => expect(cpuParams).toEqual(DEFAULT_PARAMS));
  it('まとめサイトのリンク', () => expect(portalUrl('title')).toBe('https://app-lab-rust.vercel.app/?utm_source=fortune-cat-lineup&utm_medium=referral&utm_campaign=title'));
  it('日英で差しこむ印がそろっている', () => {
    const marks = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();
    for (const k of Object.keys(messages.ja) as (keyof typeof messages.ja)[]) expect(marks(messages.en[k]), k).toEqual(marks(messages.ja[k]));
  });
});

describe('シェアの文（D7）', () => {
  it.each([
    ['strong', 0, '福ねこならべで「つよい」CPU に勝った！ 決め手は大きい＆白い招き猫4匹（9手目） #福ねこならべ'],
    ['easy', 0, '福ねこならべで「やさしい」CPU に勝った！ 大きい＆白い招き猫が4匹そろった（9手目） #福ねこならべ'],
    ['normal', 1, '福ねこならべで、うっかり大きい＆白い招き猫を渡して負けた…（「ふつう」CPU、9手目） #福ねこならべ'],
    ['normal', null, '福ねこならべで「ふつう」CPU と16匹ならべて引き分け！ #福ねこならべ'],
    ['two', 1, '福ねこならべで2人対戦。大きい＆白い招き猫4匹で決着（9手目） #福ねこならべ'],
    ['two', null, '福ねこならべで2人対戦。16匹ならべて引き分け！ #福ねこならべ'],
  ] as const)('%s %s', (mode, winner, want) => expect(shareText(over(winner), mode, 'ja')).toBe(want));
  it('英語はハッシュタグなし', () => expect(shareText(over(0), 'strong', 'en')).toBe('Beat the Strong CPU in Fortune Cat Lineup! Won with four big & white cats (move 9)'));
});

describe('招き猫の絵と言葉', () => {
  it('遊び方の絵：2匹はその特徴だけが違い、例の4匹は小判だけが同じ', () => {
    expect(PAIRS.map(({ cats: [a, b] }) => a ^ b)).toEqual([8, 4, 2, 1]);
    expect(PAIRS.map(({ cats: [a, b] }) => a - b)).toEqual([8, 4, 2, 1]);
    expect(shared(EXAMPLE)).toEqual([[1, 1]]);
  });
  it('16匹の絵と名前がすべて違う', () => {
    const all = Array.from({ length: 16 }, (_, p) => p);
    expect(new Set(all.map((p) => catSvg(p))).size).toBe(16);
    expect(new Set(all.map((p) => catName(p, 'ja'))).size).toBe(16);
    expect(catName(15, 'ja')).toBe('大・白・右手・小判あり');
    expect(featurePhrase([[2, 0], [1, 0]], 'ja')).toBe('左手を上げた＆小判なしの');
  });
  it('右手の猫は画面の左、左手の猫は裏返し。小判ありだけ小判がある', () => {
    expect(catSvg(2)).not.toContain('scale(-1 1)');
    expect(catSvg(0)).toContain('scale(-1 1)');
    expect(catSvg(1)).toContain('class="coin"');
    expect(catSvg(0)).not.toContain('class="coin"');
  });
});
