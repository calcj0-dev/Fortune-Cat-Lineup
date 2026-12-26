// シェアの文（D7・設計書 7章）
import type { Level } from '../core/cpu';
import { wonFeatures, type State } from '../core/rules';
import { config, pageUrl, type Locale } from '../data';
import { featurePhrase, getLocale, t } from '../i18n';

export type Mode = Level | 'two';
export type Outcome = Pick<State, 'winner' | 'draw' | 'placed' | 'lines'>;

export function shareText(st: Outcome, mode: Mode, loc: Locale = getLocale()): string {
  const key =
    mode === 'two' ? (st.draw ? 'shareTwoDraw' : 'shareTwo')
    : st.draw ? 'shareDraw'
    : st.winner === 1 ? 'shareLose'
    : mode === 'strong' ? 'shareWinStrong' : 'shareWin';
  const text = t(key, { lv: t(mode, {}, loc), f: featurePhrase(wonFeatures(st), loc), n: st.placed }, loc);
  return [text, config.share.hashtag[loc]].filter(Boolean).join(' ');
}

export const xIntentUrl = (text: string, loc: Locale = getLocale()): string =>
  `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(pageUrl(loc))}`;

const file = (blob: Blob) => new File([blob], 'fortune-cat-lineup.png', { type: 'image/png' });
export function canShareImage(blob: Blob): boolean {
  try {
    return navigator.canShare?.({ files: [file(blob)] }) ?? false;
  } catch {
    return false;
  }
}
export async function shareWithImage(text: string, blob: Blob): Promise<void> {
  try {
    await navigator.share({ files: [file(blob)], text: `${text} ${pageUrl(getLocale())}` });
  } catch {
    // 閉じただけのときも来る。何もしない
  }
}
