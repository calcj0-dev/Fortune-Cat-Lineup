// 入口：data を確かめる → 上の帯（版・日英・音）→ タイトル／対局の画面
import './style.css';
import { initAnalytics } from './analytics';
import { isSoundOn, setSound, unlockAudio } from './audio';
import type { Player } from './core/rules';
import { dataErrors, seo } from './data';
import { getLocale, initLocale, t } from './i18n';
import type { Mode } from './share/share';
import { esc } from './ui/about';
import { CAT_DEFS } from './ui/art';
import { confirmDialog } from './ui/dialogs';
import { startGame, type GameHandle } from './ui/game';
import { renderTitle } from './ui/title';
import { APP_VERSION, formatVersion } from './version';

const app = document.getElementById('app')!;
initLocale();
const errors = dataErrors();
if (errors.length) {
  console.error(errors);
  app.innerHTML = `<main class="screen"><p class="ask">${esc(t('dataError'))}</p></main>`;
} else boot();

function boot(): void {
  initAnalytics();
  const other = getLocale() === 'ja' ? 'en' : 'ja';
  const href = seo.pages[other].path;
  app.innerHTML =
    `<svg class="defs" width="0" height="0" aria-hidden="true">${CAT_DEFS}</svg>` +
    `<header class="top"><span class="ver">${esc(formatVersion(APP_VERSION))}</span><span class="top-r">` +
    `<a class="pill" id="lang" href="${esc(href)}" hreflang="${other}" lang="${other}">${esc(t('langLink'))}</a><button class="pill" id="snd"></button></span></header><div id="screen"></div>`;
  const screen = document.getElementById('screen')!;
  let game: GameHandle | null = null;

  const snd = document.getElementById('snd')!;
  const label = () => (snd.textContent = t(isSoundOn() ? 'soundOn' : 'soundOff'));
  label();
  snd.addEventListener('click', () => {
    setSound(!isSoundOn());
    label();
  });
  document.addEventListener('pointerdown', unlockAudio, { passive: true });
  document.addEventListener('keydown', unlockAudio);

  document.getElementById('lang')!.addEventListener('click', async (e) => {
    if (!game) return;
    e.preventDefault();
    if (await confirmDialog(t('langConfirm'))) location.href = href;
  });

  const title = () => {
    game?.stop();
    game = null;
    document.body.classList.remove('playing');
    renderTitle(screen, (mode, sq) => play(mode, sq, null));
    scrollTo(0, 0);
  };
  const play = (mode: Mode, sq: boolean, first: Player | null) => {
    game?.stop();
    document.body.classList.add('playing');
    game = startGame(screen, mode, sq, first, { again: (next) => play(mode, sq, next), title });
    scrollTo(0, 0);
  };
  title();
}
