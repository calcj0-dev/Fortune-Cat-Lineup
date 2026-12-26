// タイトル画面（F1）
import { sfx } from '../audio';
import { LEVELS } from '../core/cpu';
import { config, portalUrl, seo } from '../data';
import { getLocale, t } from '../i18n';
import type { Mode } from '../share/share';
import { load, save } from '../storage';
import { aboutHtml, esc } from './about';
import { catSvg } from './art';
import { rulesDialog } from './dialogs';
import { guideHtml } from './guide';

const MODES: readonly Mode[] = [...LEVELS, 'two'];

export function renderTitle(root: HTMLElement, onStart: (mode: Mode, sq: boolean) => void): void {
  const saved = load<Mode>('opp', 'normal');
  let mode: Mode = MODES.includes(saved) ? saved : 'normal';
  let sq = load<boolean>('sq', config.squareRuleDefault) === true;
  const seg = (name: string, items: [string, string][]) => `<div class="seg" data-seg="${name}">${items.map(([v, l]) => `<button data-set="${v}">${esc(l)}</button>`).join('')}</div>`;
  root.innerHTML =
    `<main class="screen title-screen"><h1>${esc(t('title'))}</h1>` +
    `<div class="hero" aria-hidden="true"><div class="hero-cats">${[5, 10, 15, 0].map((p) => catSvg(p)).join('')}</div></div>` +
    `<p class="lead">${esc(t('lead'))}</p>` +
    `<section class="panel"><h2 class="label">${esc(t('opponent'))}</h2>${seg('mode', MODES.map((m) => [m, t(m)]))}` +
    `<h2 class="label">${esc(t('squareRule'))}</h2>${seg('sq', [['off', t('off')], ['on', t('on')]])}` +
    `<button class="btn start" id="start">${esc(t('start'))}</button></section>` +
    `<div class="links"><button class="pill" id="rules">${esc(t('rules'))}</button><a href="${esc(portalUrl('title'))}">${esc(t('portal'))}</a></div>` +
    `${aboutHtml(seo.pages[getLocale()], guideHtml())}</main>`;
  const mark = () =>
    root.querySelectorAll<HTMLElement>('[data-set]').forEach((b) => {
      const v = b.dataset.set;
      b.setAttribute('aria-pressed', String(b.closest<HTMLElement>('.seg')!.dataset.seg === 'mode' ? v === mode : v === (sq ? 'on' : 'off')));
    });
  mark();
  root.querySelector('.panel')!.addEventListener('click', (e) => {
    const v = (e.target as HTMLElement).closest<HTMLElement>('[data-set]')?.dataset.set;
    if (!v) return;
    if (v === 'on' || v === 'off') save('sq', (sq = v === 'on'));
    else save('opp', (mode = v as Mode));
    sfx.tap();
    mark();
  });
  root.querySelector('#start')!.addEventListener('click', () => {
    sfx.tap();
    onStart(mode, sq);
  });
  root.querySelector('#rules')!.addEventListener('click', rulesDialog);
}
