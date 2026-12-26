// 遊び方の絵：4つの特徴を2匹ずつ見比べる図と、そろった例（2026-12-26 オーナーの希望）
import { config } from '../data';
import { getLocale, t } from '../i18n';
import { esc } from './about';
import { catSvg } from './art';

/** その特徴だけが違う2匹。ほかの3つは同じ（大・白・右手・小判なし） */
export const PAIRS = config.features.map((f) => ({ names: f.name, cats: [14 | f.bit, (14 | f.bit) & ~f.bit] as const }));
/** 小判だけが同じ4匹 */
export const EXAMPLE = [15, 3, 9, 5] as const;

export function guideHtml(): string {
  const loc = getLocale();
  const cat = (p: number, name = '') => `<span class="g-cat"><span class="g-tile">${catSvg(p)}</span>${name && `<b>${esc(name)}</b>`}</span>`;
  return (
    `<div class="guide"><h3>${esc(t('guideTraits'))}</h3>` +
    `<div class="g-pairs">${PAIRS.map((x) => `<div class="g-pair">${x.cats.map((p, i) => cat(p, x.names[loc][i]!)).join('')}</div>`).join('')}</div>` +
    `<h3>${esc(t('guideExample'))}</h3><div class="g-line">${EXAMPLE.map((p) => cat(p)).join('')}</div><p>${esc(t('guideExampleNote'))}</p></div>`
  );
}
