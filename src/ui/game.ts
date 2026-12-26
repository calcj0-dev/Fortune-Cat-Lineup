// 対局（F2〜F6）。ルールの状態（State）と画面の状態を分ける
import { sfx } from '../audio';
import { cpuGive, type Move } from '../core/cpu';
import { give, newGame, place, wonFeatures, type Feature, type Player } from '../core/rules';
import { config, cpuParams } from '../data';
import { catName, featurePhrase, t } from '../i18n';
import type { Mode } from '../share/share';
import { esc } from './about';
import { catSvg } from './art';
import { rulesDialog } from './dialogs';
import { showResult } from './result';
import { think, worstThinkMs } from './thinker';

export type GameHandle = { stop: () => void };
const RESULT_DELAY = 2200;
const GLOW: Record<number, string> = { 8: 'hl-size', 4: 'hl-body', 2: 'hl-paw', 1: 'hl-coin' };
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function startGame(root: HTMLElement, mode: Mode, sq: boolean, first: Player | null, on: { again: (first: Player) => void; title: () => void }): GameHandle {
  const st = newGame((Date.now() % 2147483647) || 7, sq, first);
  let alive = true; // この対局が続いているか。やめた対局の予約はここで止まる（設計書 4章）
  let sel = -1;
  let last = -1;
  let planned: Move[1] = null;
  let ready = false; // 「先に渡すのは…」を見せ終わったか
  let resultOpen = false;

  const isCpu = (k: Player) => mode !== 'two' && k === 1;
  const nameOf = (k: Player) => (mode === 'two' ? t(k === 0 ? 'p1' : 'p2') : k === 0 ? t('you') : t('cpu', { lv: t(mode) }));
  const bar = (k: Player) =>
    `<div class="bar bar${k}${mode === 'two' && k === 1 ? ' flip' : ''}"><div class="hand"></div><div class="msg"><div class="who">${esc(nameOf(k))}</div><div class="say"></div></div></div>`;
  const slots = (cls: string, attr: string) => Array.from({ length: 16 }, (_, i) => `<button class="${cls}" ${attr}="${i}"></button>`).join('');
  root.innerHTML =
    `<main class="screen game${mode === 'two' ? ' two' : ''}">${bar(1)}` +
    `<div class="board" role="group" aria-label="${esc(t('boardLabel'))}">${slots('cell', 'data-c')}<svg class="lines" viewBox="0 0 100 100" aria-hidden="true"></svg></div>` +
    `<div class="banner" aria-live="polite">${esc(t('firstIs', { name: nameOf(st.first) }))}</div>${bar(0)}` +
    `<div class="pool" role="group" aria-label="${esc(t('poolLabel'))}">${slots('pc', 'data-p')}</div>` +
    `<div class="give-row"><button class="btn" id="give"></button></div>` +
    `<div class="give-row" id="after" hidden><button class="btn" id="again">${esc(t('again'))}</button><button class="btn plain" id="to-title">${esc(t('toTitle'))}</button></div>` +
    `<div class="links"><button class="pill" id="g-rules">${esc(t('rules'))}</button><button class="pill" id="quit">${esc(t('quit'))}</button><span class="think" hidden></span></div></main>`;
  const $ = <T extends HTMLElement = HTMLElement>(s: string): T => root.querySelector<T>(s)!;
  const cells = [...root.querySelectorAll<HTMLButtonElement>('.cell')];
  const pool = [...root.querySelectorAll<HTMLButtonElement>('.pc')];
  const banner = $('.banner');
  const giveBtn = $<HTMLButtonElement>('#give');
  const showTime = new URLSearchParams(location.search).has('time');
  pool.forEach((b, p) => {
    b.innerHTML = catSvg(p);
    b.setAttribute('aria-label', catName(p));
  });

  const human = (phase: 'give' | 'place') => alive && ready && st.phase === phase && !isCpu(st.cur);

  function render(): void {
    const over = st.phase === 'over';
    cells.forEach((b, i) => {
      const p = st.board[i]!;
      const can = p < 0 && human('place');
      b.classList.toggle('can', can);
      b.classList.toggle('last', i === last);
      b.tabIndex = can ? 0 : -1;
      b.setAttribute('aria-label', p < 0 ? t('empty') : catName(p));
      if (p >= 0 && !b.firstChild) b.innerHTML = catSvg(p);
    });
    for (const k of [0, 1] as const) {
      const el = $(`.bar${k}`);
      const turn = !over && st.cur === k;
      el.classList.toggle('on', turn);
      el.classList.toggle('won', st.winner === k);
      const hand = $(`.bar${k} .hand`);
      const show = turn && st.phase === 'place' ? String(st.hand) : '';
      if ((hand.dataset.p ?? '') !== show) {
        hand.dataset.p = show;
        hand.innerHTML = show ? catSvg(st.hand, { label: catName(st.hand) }) : '';
      }
      $(`.bar${k} .say`).textContent = over
        ? st.draw ? t('draw') : st.winner === k ? t('winMsg') : t('loseMsg')
        : !turn ? t('waiting')
        : isCpu(k) ? t('thinking')
        : st.phase === 'place' ? t('placeMsg')
        : t('giveMsg', { name: nameOf(k === 0 ? 1 : 0) });
    }
    const canGive = human('give');
    pool.forEach((b, p) => {
      const left = st.avail.includes(p);
      b.classList.toggle('used', !left);
      b.disabled = !left || !canGive;
      b.setAttribute('aria-pressed', String(sel === p));
    });
    $('.pool').classList.toggle('can', canGive);
    giveBtn.disabled = !canGive || sel < 0;
    giveBtn.innerHTML = canGive && sel >= 0 ? `${catSvg(sel)}<span>${esc(t('giveThis'))}</span>` : `<span>${esc(t(canGive ? 'give' : human('place') ? 'placeMsg' : 'waiting'))}</span>`;
    giveBtn.parentElement!.hidden = over;
    $('#after').hidden = !over || resultOpen;
    if (showTime) {
      $('.think').hidden = false;
      $('.think').textContent = t('thinkTime', { ms: worstThinkMs() });
    }
  }

  function doGive(p: number): void {
    give(st, p);
    sel = -1;
    sfx.give();
    banner.textContent = '';
    render();
    void cpuTurn();
  }
  function doPlace(c: number): void {
    last = c;
    place(st, c);
    sfx.place();
    banner.textContent = '';
    render();
    if (st.phase === 'over') void finish();
    else void cpuTurn();
  }

  /** CPU の番なら1つ動く（置いたら続けて渡す） */
  async function cpuTurn(): Promise<void> {
    if (st.phase === 'over' || mode === 'two' || !isCpu(st.cur)) return;
    if (st.phase === 'give') {
      await wait(config.cpuDelayMs + 350);
      if (!alive) return;
      const p = cpuGive(st, mode, planned, cpuParams);
      planned = null;
      doGive(p);
    } else {
      const [[c, next]] = await Promise.all([think(st, mode), wait(config.cpuDelayMs + 500)]);
      if (!alive) return;
      planned = next;
      doPlace(c);
    }
  }

  function showWin(): void {
    const glow = new Map<number, Set<string>>();
    for (const [line, fs] of st.lines) for (const c of line) for (const [b] of fs as Feature[]) glow.set(c, (glow.get(c) ?? new Set()).add(GLOW[b]!));
    for (const [c, cls] of glow) cells[c]!.classList.add('won', ...cls);
    const xy = (i: number) => `${(i % 4) * 25 + 12.5} ${Math.floor(i / 4) * 25 + 12.5}`;
    $('.lines').innerHTML = st.lines
      .map(([l]) => {
        const d = l[3]! - l[0]! === 5 ? `M${xy(l[0]!)} L${xy(l[1]!)} L${xy(l[3]!)} L${xy(l[2]!)}Z` : `M${xy(l[0]!)} L${xy(l[3]!)}`;
        return `<path class="under" d="${d}" pathLength="1"/><path d="${d}" pathLength="1"/>`;
      })
      .join('');
  }

  async function finish(): Promise<void> {
    if (st.draw) {
      banner.textContent = t('drawBanner');
      sfx.draw();
    } else {
      showWin();
      banner.textContent = t('lineBanner', { f: featurePhrase(wonFeatures(st)) });
      if (mode === 'two' || st.winner === 0) sfx.win();
      else sfx.lose();
    }
    await wait(RESULT_DELAY);
    if (!alive) return;
    const heading = st.draw ? t('draw') : mode === 'two' ? t('winnerIs', { name: nameOf(st.winner!) }) : t(st.winner === 0 ? 'youWin' : 'youLose');
    resultOpen = true;
    render();
    const act = await showResult(st, mode, heading);
    resultOpen = false;
    if (!alive) return;
    if (act === 'again') again();
    else if (act === 'title') leave();
    else render();
  }

  const again = () => {
    alive = false;
    sfx.tap();
    on.again(st.first === 0 ? 1 : 0); // 先手を交代（D1）
  };
  const leave = () => {
    alive = false;
    sfx.tap();
    on.title();
  };

  $('.board').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.cell');
    if (b && human('place') && st.board[Number(b.dataset.c)] === -1) doPlace(Number(b.dataset.c));
  });
  $('.pool').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.pc');
    if (!b || b.disabled) return;
    sel = Number(b.dataset.p);
    sfx.tap();
    render();
  });
  giveBtn.addEventListener('click', () => {
    if (human('give') && sel >= 0) doGive(sel);
  });
  $('#again').addEventListener('click', again);
  $('#to-title').addEventListener('click', leave);
  $('#quit').addEventListener('click', leave);
  $('#g-rules').addEventListener('click', rulesDialog);

  render();
  void wait(700).then(() => {
    if (!alive) return;
    ready = true;
    render();
    void cpuTurn();
  });
  return { stop: () => void (alive = false) };
}
