// 招き猫の絵（自作の SVG。AI 画像なし）。つやのある陶器の置物風（2026-12-26 オーナー決定）。
// 番号の4ビット：8 大／4 白／2 右手（招き猫自身の右手＝画面で向かって左）／1 小判。特徴の記号は付けない（D4）。
// ほかのファイルを読み込まない（tools/ からもそのまま使うため）

const stop = (o: number, c: string, a = 1) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`;
const radial = (id: string, cx: number, cy: number, r: number, stops: string) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops}</radialGradient>`;
const linear = (id: string, stops: string, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops}</linearGradient>`;

/** 色とつや。ページに1回だけ入れる（1枚の絵として書き出すときは絵の中に入れる） */
export const CAT_DEFS =
  `<defs>` +
  radial('fcW', 0.36, 0.24, 0.86, stop(0, '#ffffff') + stop(0.42, '#fffaf0') + stop(0.74, '#f1e0c6') + stop(1, '#cfae86')) +
  radial('fcB', 0.36, 0.22, 0.86, stop(0, '#6d6472') + stop(0.3, '#3d3643') + stop(0.7, '#1e1a23') + stop(1, '#0c0a0f')) +
  linear('fcR', stop(0, '#ff7a66') + stop(0.4, '#d92f2a') + stop(1, '#8d1217')) +
  radial('fcG', 0.34, 0.26, 0.85, stop(0, '#fffbd6') + stop(0.32, '#ffdc5e') + stop(0.7, '#eda812') + stop(1, '#a86605')) +
  linear('fcK', stop(0, '#fff3ae') + stop(0.3, '#ffd446') + stop(0.52, '#f2b010') + stop(0.7, '#ffdf6b') + stop(1, '#c67f08'), 1, 1) +
  radial('fcE', 0.5, 0.35, 0.7, stop(0, '#ffe98a') + stop(0.6, '#f5b820') + stop(1, '#b96f08')) +
  linear('fcI', stop(0, '#ffb5ac') + stop(1, '#e9695f')) +
  radial('fcH', 0.5, 0.5, 0.5, stop(0, '#ffffff', 0.95) + stop(0.5, '#ffffff', 0.5) + stop(1, '#ffffff', 0)) +
  radial('fcS', 0.5, 0.5, 0.5, stop(0, '#2a1204', 0.5) + stop(0.6, '#2a1204', 0.28) + stop(1, '#2a1204', 0)) +
  radial('fcC', 0.5, 0.5, 0.5, stop(0, '#ff7d72', 0.62) + stop(1, '#ff7d72', 0)) +
  `</defs>`;

/** 「福」を線で描く（文字の書体が無い環境でも同じ形で出る） */
const FUKU = 'M4.5 1.5 L6 3.6 M1.6 5.4 H8 Q6.6 9 1.6 12 M5 8.6 V18.5 M6.2 10 L8 12 M10 2.4 H19 M11.3 5 H17.8 V8.6 H11.3Z M10.4 11 H18.7 V18.3 H10.4Z M14.5 11 V18.3 M10.4 14.6 H18.7';

export type CatOptions = { cls?: string; label?: string; standalone?: number };

export function catSvg(p: number, o: CatOptions = {}): string {
  const big = !!(p & 8), white = !!(p & 4), right = !!(p & 2), coin = !!(p & 1);
  const fill = white ? 'url(#fcW)' : 'url(#fcB)';
  const line = white ? '#8b6644' : '#08060a';
  const soft = white ? '#b08c66' : '#77707e'; // 指や足の細い線
  const face = white ? '#4a2c1c' : '#d9cfd9';
  const gloss = white ? 0.95 : 0.62;
  const st = `stroke="${line}" stroke-width="2" stroke-linejoin="round"`;
  // 腕としっぽは「左に上げる」形で描き、左手の猫は左右を裏返す
  const flip = right ? '' : ' transform="translate(120 0) scale(-1 1)"';
  const ear = (x: number, m: number) =>
    `<path d="M${x} 32 Q${x - 3 * m} 13 ${x + 1 * m} 5 Q${x + 3 * m} 2.5 ${x + 6 * m} 5 Q${x + 17 * m} 12 ${x + 23 * m} 23Z" fill="${fill}" ${st}/>` +
    `<path d="M${x + 4 * m} 26 Q${x + 2 * m} 16 ${x + 4.6 * m} 10.5 Q${x + 12 * m} 15 ${x + 16 * m} 22Z" fill="url(#fcI)"/>`;
  const eye = (x: number) =>
    `<ellipse cx="${x}" cy="43" rx="6.6" ry="7.4" fill="url(#fcE)" stroke="${white ? '#4a2c1c' : '#050407'}" stroke-width="1.8"/>` +
    `<ellipse cx="${x}" cy="43.4" rx="3.7" ry="5.8" fill="#1a0f0c"/><circle cx="${x - 1.8}" cy="40.2" r="2.1" fill="#fff"/><circle cx="${x + 1.9}" cy="46.4" r="1" fill="#fff" opacity=".8"/>`;

  const tail = `<path d="M88 108 Q103 110 104 100" fill="none" stroke="${line}" stroke-width="11" stroke-linecap="round"/><path d="M88 108 Q103 110 104 100" fill="none" stroke="${white ? '#f3e3ca' : '#2c2630'}" stroke-width="7.4" stroke-linecap="round"/>`;
  const paw =
    `<g class="paw">` +
    `<path d="M41 92 Q22 88 14 62 Q8 44 7.5 28 Q7 10 19 9.5 Q31 9 31 25 Q31 47 40 62Z" fill="${fill}" ${st}/>` +
    `<path d="M12.5 38 Q14 55 20 68" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity="${gloss * 0.6}"/>` +
    `<path d="M12 27.5 Q12 21.5 19.2 21.5 Q26.4 21.5 26.4 27.5 Q26.4 32.5 19.2 32.5 Q12 32.5 12 27.5Z" fill="url(#fcI)"/>` +
    `<ellipse cx="12.4" cy="18.4" rx="2.3" ry="2.9" fill="url(#fcI)"/><ellipse cx="19.2" cy="15.6" rx="2.4" ry="3" fill="url(#fcI)"/><ellipse cx="26" cy="18.4" rx="2.3" ry="2.9" fill="url(#fcI)"/>` +
    `</g>`;
  const body =
    `<path d="M39 60 C25 74 20 96 25 107 Q29 115 60 115 Q91 115 95 107 C100 96 95 74 81 60Z" fill="${fill}" ${st}/>` +
    `<ellipse cx="36" cy="86" rx="5" ry="14" transform="rotate(14 36 86)" fill="url(#fcH)" opacity="${gloss}"/>` +
    [43, 77].map((x) => `<ellipse cx="${x}" cy="109" rx="14" ry="7.6" fill="${fill}" ${st}/><path d="M${x - 4.5} 110.5 v4.4 M${x + 4.5} 110.5 v4.4" stroke="${soft}" stroke-width="1.6" stroke-linecap="round"/>`).join('');
  const head =
    ear(31, 1) + ear(89, -1) +
    `<path d="M60 17 C81 17 95 28 95 45 C95 62 80 71 60 71 C40 71 25 62 25 45 C25 28 39 17 60 17Z" fill="${fill}" ${st}/>` +
    `<ellipse cx="45" cy="27" rx="13" ry="6.2" transform="rotate(-20 45 27)" fill="url(#fcH)" opacity="${gloss}"/>` +
    `<ellipse cx="35" cy="54.5" rx="7" ry="4.8" fill="url(#fcC)"/><ellipse cx="85" cy="54.5" rx="7" ry="4.8" fill="url(#fcC)"/>` +
    eye(46) + eye(74) +
    `<path d="M57 51.4 Q60 49.8 63 51.4 Q62.6 54.6 60 55.2 Q57.4 54.6 57 51.4Z" fill="#f0776d"/>` +
    `<path d="M60 55 V57 Q56.5 62 52.5 58.6 M60 57 Q63.5 62 67.5 58.6" fill="none" stroke="${face}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M36 49 L23.5 47 M36 53 L24.5 55 M84 49 L96.5 47 M84 53 L95.5 55" stroke="${face}" stroke-width="1.1" stroke-linecap="round" opacity=".75"/>`;
  const collar =
    `<path d="M36 65.5 Q60 80 84 65.5" fill="none" stroke="#6f0d12" stroke-width="8.4" stroke-linecap="round"/><path d="M36 65 Q60 79 84 65" fill="none" stroke="url(#fcR)" stroke-width="6" stroke-linecap="round"/><path d="M40 65.6 Q60 76 80 65.6" fill="none" stroke="#ffb3a4" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>` +
    `<circle cx="60" cy="76.5" r="6" fill="url(#fcG)" stroke="#8a5204" stroke-width="1.5"/><path d="M55 77 H65 M60 78.6 V81.4" stroke="#7a4703" stroke-width="1.5" stroke-linecap="round"/>`;
  const koban =
    `<g class="coin"><g transform="rotate(-7 58 97)"><ellipse cx="58" cy="98.3" rx="15.4" ry="17.6" fill="#7d4a03"/><ellipse cx="58" cy="97" rx="15.4" ry="17.4" fill="url(#fcK)" stroke="#8f5804" stroke-width="1.5"/>` +
    `<ellipse cx="58" cy="97" rx="12.2" ry="14.2" fill="none" stroke="#b57508" stroke-width="1.1"/>` +
    `<path d="${FUKU}" transform="translate(48.4 87.2) scale(.95)" fill="none" stroke="#6b3d02" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M46 91 Q48.5 83.5 55 81.6" fill="none" stroke="#fffbe0" stroke-width="2" stroke-linecap="round"/></g></g>`;
  const lower =
    `<path d="M89 73 C97 84 95 97 84 101 Q74 104 71.5 98 Q70 92 78 88.5 Q82 86 82 80Z" fill="${fill}"/><path d="M91 77 C97 87 94 97 84 101 Q74 104 71.5 98 Q70 92 78 88.5 Q82 86.4 82.4 81" fill="none" ${st} stroke-linecap="round"/><path d="M74.6 95 l3.6 1.4 M76.4 91.6 l3.4 1.8" stroke="${soft}" stroke-width="1.5" stroke-linecap="round"/>`;

  const size = o.standalone;
  const root = size
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 120 120">${CAT_DEFS}`
    : `<svg class="cat ${o.cls ?? ''}" viewBox="0 0 120 120" ${o.label ? `role="img" aria-label="${o.label}"` : 'aria-hidden="true"'}>`;
  return (
    `${root}<g transform="translate(60 116) scale(${big ? 1 : 0.7}) translate(-60 -116)">` +
    `<ellipse cx="60" cy="114" rx="46" ry="6" fill="url(#fcS)"/>` +
    `<g${flip}>${tail}${paw}</g><g class="body">${body}${head}</g>${collar}${coin ? koban : ''}<g${flip}>${lower}</g></g></svg>`
  );
}
