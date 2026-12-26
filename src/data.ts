// data（config・i18n・seo）。ビルドに組み込み、起動のときに中身を確かめる。
// おかしければ main.ts が「データの読み込みに失敗しました」と出して止める
import type { CpuParams } from './core/cpu';
import { BITS } from './core/rules';
import configJson from './data/config.json';
import enJson from './data/i18n/en.json';
import jaJson from './data/i18n/ja.json';
import seoJson from './data/seo.json';

export type Config = typeof configJson;
export type Messages = typeof jaJson;
export type Seo = typeof seoJson;
export type Locale = 'ja' | 'en';
export const LOCALES: readonly Locale[] = ['ja', 'en'];

export const config: Config = configJson;
export const messages: Record<Locale, Messages> = { ja: jaJson, en: enJson };
export const seo: Seo = seoJson;
/** config の 0.3333 は「3分の1」。照合と同じ数にそろえる */
export const cpuParams: CpuParams = {
  easy: { missWin: config.cpu.easy.missWin, badGift: config.cpu.easy.badGift === 0.3333 ? 1 / 3 : config.cpu.easy.badGift },
  strong: { exactEmpty: config.cpu.strong.exactEmpty, nodeLimit: config.cpu.strong.nodeLimit },
};

const isNum = (x: unknown, lo: number, hi: number) => typeof x === 'number' && x >= lo && x <= hi;
const isStr = (x: unknown) => typeof x === 'string' && x.trim().length > 0;

/** 中身を確かめ、問題の一覧を返す（空なら OK） */
export function validateData(c: Config, msgs: Record<Locale, Record<string, unknown>>, s: Seo): string[] {
  const e: string[] = [];
  if (c.board !== 4 || c.pieces !== 16) e.push('config の盤・招き猫の数がルールと違う');
  if (c.features?.length !== 4 || c.features.some((f, i) => f.bit !== BITS[i])) e.push('config.features が4つの特徴（8・4・2・1）でない');
  else for (const f of c.features) for (const l of LOCALES) if (![f[l], f.name[l]].every((x) => x?.length === 2 && x.every(isStr))) e.push(`特徴 ${f.bit} の言葉（${l}）がおかしい`);
  if (!isNum(c.cpu?.easy?.missWin, 0, 1) || !isNum(c.cpu?.easy?.badGift, 0, 1)) e.push('config.cpu.easy の割合がおかしい');
  if (!isNum(c.cpu?.strong?.exactEmpty, 0, 9) || !isNum(c.cpu?.strong?.nodeLimit, 1, 1e7)) e.push('config.cpu.strong の数字がおかしい');
  if (!isNum(c.cpuDelayMs, 0, 5000)) e.push('config.cpuDelayMs がおかしい');
  if (c.squareRuleDefault !== false) e.push('四角ルールの初期は「なし」');
  if (!isStr(c.portal) || !c.portal.includes('{title|result}')) e.push('config.portal がおかしい');
  for (const [a, b] of [['ja', 'en'], ['en', 'ja']] as const)
    for (const [k, v] of Object.entries(msgs[a])) {
      if (!isStr(v)) e.push(`i18n.${a}.${k} が空`);
      if (!(k in msgs[b])) e.push(`i18n.${b} に ${k} が無い`);
    }
  if (!/^https:\/\/[^/]+$/.test(s.baseUrl)) e.push('seo.baseUrl がおかしい（最後の / は付けない）');
  for (const l of LOCALES) {
    const pg = s.pages?.[l];
    if (!pg || ![pg.title, pg.description, pg.path].every(isStr) || !pg.intro?.p?.length || pg.rules?.length !== 5 || !pg.faq?.length) e.push(`seo.pages.${l} がおかしい`);
  }
  return e;
}
export const dataErrors = (): string[] => validateData(config, messages, seo);

/** ページの URL（最後の / つき） */
export const pageUrl = (loc: Locale): string => seo.baseUrl + seo.pages[loc].path;
export const portalUrl = (where: 'title' | 'result'): string => config.portal.replace('{title|result}', where);
