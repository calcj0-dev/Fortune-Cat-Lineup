// シェアしたときの絵 public/og.png（1200×630）とアイコンを作る。絵は src/ui/art.ts（自作の SVG。AI 画像なし）
// 使い方：node tools/og/build.mjs （画面なしの Edge を使う）
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CAT_DEFS, catSvg } from '../../src/ui/art.ts';
import { launch } from '../browser.mjs';

const root = new URL('../../', import.meta.url);
const pub = new URL('public/', root);
mkdirSync(pub, { recursive: true });
const title = (l) => JSON.parse(readFileSync(new URL(`src/data/i18n/${l}.json`, root), 'utf-8')).title;

// アイコン：赤い地に、小判を持った白い猫
const inner = catSvg(15, { standalone: 120 }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="26" fill="#c2302a"/><g transform="translate(9 9) scale(.85)">${inner}</g></svg>`;
writeFileSync(new URL('favicon.svg', pub), icon + '\n');

// 盤：大きい猫が横に4匹そろったところ
const board = [4, -1, 3, -1, 15, 10, 13, 8, -1, 1, -1, 6, 7, -1, 0, -1];
const og = `<!doctype html><html lang="ja"><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Kaisei+Decol:wght@700&display=swap" rel="stylesheet"><style>
body{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;font-family:'Kaisei Decol',serif;font-weight:700;color:#fff;background:radial-gradient(circle at 74% 50%,rgba(255,214,110,.75),transparent 46%),repeating-conic-gradient(from 0deg at 74% 50%,#c2302a 0 6deg,#ab211d 6deg 12deg)}
h1{position:absolute;left:58px;top:168px;margin:0;font-size:82px;line-height:1.2;white-space:nowrap;text-shadow:0 4px 0 #6d100d}
p{position:absolute;left:62px;top:312px;margin:0;font-size:44px;color:#ffe08a;text-shadow:0 3px 0 #6d100d;white-space:nowrap}
.b{position:absolute;right:42px;top:39px;width:552px;height:552px;box-sizing:border-box;padding:14px;border-radius:28px;background:linear-gradient(160deg,#a5622f,#5f3115);display:grid;grid-template-columns:repeat(4,1fr);gap:8px;box-shadow:0 10px 0 #42200c,0 24px 40px rgba(50,10,0,.5)}
.c{border-radius:14px;background:#d8aa6e;box-shadow:inset 0 3px 7px rgba(66,30,8,.5);padding:3px}.w{background:#ffe08a}.cat{display:block;width:100%;overflow:visible}
</style><svg width="0" height="0" style="position:absolute">${CAT_DEFS}</svg><h1>${title('ja')}</h1><p>${title('en')}</p>
<div class="b">${board.map((p, i) => `<div class="c${i >> 2 === 1 ? ' w' : ''}">${p < 0 ? '' : catSvg(p)}</div>`).join('')}</div></html>`;
const iconPage = (px) => `<!doctype html><style>body{margin:0;background:#c2302a}svg{display:block;width:${px}px;height:${px}px}</style>${icon}`;
const tmp = mkdtempSync(join(tmpdir(), 'fortune-cat-lineup-og-'));
const page = await launch(9353);
try {
  for (const [name, html, w, h] of [['og.png', og, 1200, 630], ['apple-touch-icon.png', iconPage(180), 180, 180]]) {
    const file = join(tmp, `${name}.html`);
    writeFileSync(file, html);
    await page.size(w, h);
    await page.goto(pathToFileURL(file).href);
    await page.eval('document.fonts.ready.then(() => new Promise((r) => setTimeout(() => r(true), 300)))');
    writeFileSync(new URL(name, pub), await page.shot(false));
    console.log(`書き出し：public/${name}`);
  }
} finally {
  page.close();
}
