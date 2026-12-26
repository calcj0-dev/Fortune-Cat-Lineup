// シェア画像 1200×630（設計書 7章）：左に名前・結果・何でそろったか・手数・URL、右に最後の盤面
import { wonFeatures, type State } from '../core/rules';
import { pageUrl } from '../data';
import { featurePhrase, getLocale, t } from '../i18n';
import { catSvg } from '../ui/art';

const loadCat = (p: number): Promise<HTMLImageElement> =>
  new Promise((ok, ng) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = ng;
    im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(catSvg(p, { standalone: 240 }))}`;
  });

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, lh: number): number {
  // 日本語は「が」「＆」のあとで改行する（「そろっ／た！」のように切らない）
  const parts = getLocale() === 'ja' ? text.split(/(?<=[が＆、])/).flatMap((s) => (g.measureText(s).width > w ? [...s] : [s])) : text.split(/(?<= )/);
  let line = '';
  for (const ch of parts) {
    if (line && g.measureText(line + ch).width > w) {
      g.fillText(line, x, y);
      y += lh;
      line = '';
    }
    line += ch;
  }
  g.fillText(line, x, y);
  return y;
}

export async function resultImage(st: State, heading: string): Promise<Blob> {
  const cats = await Promise.all(st.board.map((p) => (p < 0 ? null : loadCat(p))));
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 630;
  const g = c.getContext('2d')!;
  const head = (s: number) => `700 ${s}px "Kaisei Decol","Yu Mincho",serif`;
  const body = (s: number) => `700 ${s}px "Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif`;
  const box = (x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) => {
    g.fillStyle = fill;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  };
  g.fillStyle = '#f8eeda';
  g.fillRect(0, 0, 1200, 630);
  g.fillStyle = '#b3261f';
  g.fillRect(0, 0, 18, 630);
  g.fillStyle = '#e2a91c';
  g.fillRect(18, 0, 5, 630);

  g.fillStyle = '#b3261f';
  g.font = head(46);
  g.fillText(t('title'), 66, 108);
  g.fillStyle = '#3a2114';
  g.font = head(68);
  let y = wrap(g, heading, 66, 230, 540, 78);
  g.font = body(34);
  y = wrap(g, st.draw ? t('drawBanner') : t('lineBanner', { f: featurePhrase(wonFeatures(st)) }), 66, y + 76, 530, 48);
  g.fillStyle = '#7a5b3f';
  g.fillText(t('moveN', { n: st.placed }), 66, y + 54);
  g.font = body(25);
  g.fillText(pageUrl(getLocale()).replace(/^https:\/\/|\/$/g, ''), 66, 576);

  const wood = g.createLinearGradient(0, 40, 0, 600);
  wood.addColorStop(0, '#9a5a2b');
  wood.addColorStop(1, '#6d3a18');
  box(626, 36, 558, 558, 28, wood);
  const won = new Set(st.lines.flatMap(([l]) => l));
  const at = (i: number): [number, number] => [646 + (i % 4) * 131, 56 + Math.floor(i / 4) * 131];
  st.board.forEach((_, i) => {
    const [x, cy] = at(i);
    box(x, cy, 125, 125, 14, won.has(i) ? '#ffe08a' : '#d8aa6e');
  });
  g.lineCap = 'round';
  for (const [l] of st.lines) {
    // 四角でそろったときは囲む。それ以外は両端を結ぶ
    const path = l[3]! - l[0]! === 5 ? [l[0]!, l[1]!, l[3]!, l[2]!, l[0]!] : [l[0]!, l[3]!];
    for (const [color, w] of [['#fff6da', 38], ['#c2302a', 26]] as const) {
      g.strokeStyle = color;
      g.lineWidth = w;
      g.lineJoin = 'round';
      g.beginPath();
      path.forEach((i, k) => {
        const [x, cy] = at(i);
        g[k ? 'lineTo' : 'moveTo'](x + 62, cy + 62);
      });
      g.stroke();
    }
  }
  // 線は猫の後ろを通す（顔を隠さない）
  cats.forEach((im, i) => {
    const [x, cy] = at(i);
    if (im) g.drawImage(im, x + 4, cy + 2, 117, 117);
  });
  return new Promise((ok, ng) => c.toBlob((b) => (b ? ok(b) : ng(new Error('画像を作れませんでした'))), 'image/png'));
}
