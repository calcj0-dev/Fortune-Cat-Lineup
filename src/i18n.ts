// 画面の言葉（D9）。言語はページで決まる：/ が日本語、/en/ が英語（<html lang> をビルドで入れる）
import type { Bit, Feature } from './core/rules';
import { config, messages, type Locale, type Messages } from './data';

export type MsgKey = keyof Messages;
let locale: Locale = 'ja';

export function initLocale(lang = globalThis.document?.documentElement.lang): void {
  locale = lang === 'en' ? 'en' : 'ja';
}
export const getLocale = (): Locale => locale;

export function t(key: MsgKey, vars: Record<string, string | number> = {}, loc: Locale = locale): string {
  let s = messages[loc][key];
  for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}
const feature = (bit: Bit) => config.features.find((f) => f.bit === bit)!;
/** 「大・白・右手・小判あり」 */
export const catName = (p: number, loc: Locale = locale): string => config.features.map((f) => f.name[loc][p & f.bit ? 0 : 1]!).join(loc === 'ja' ? '・' : ', ');
/** 「大きい＆白い」 */
export const featurePhrase = (fs: readonly Feature[], loc: Locale = locale): string => fs.map(([b, has]) => feature(b)[loc][has ? 0 : 1]!).join(loc === 'ja' ? '＆' : ' & ');
