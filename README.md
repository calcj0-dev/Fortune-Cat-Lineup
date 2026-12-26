# 福ねこならべ（Fortune Cat Lineup）

4×4の盤に16匹の招き猫をならべ、同じ特徴の猫を4匹そろえたら勝ち。ただし、置く猫は相手が選んで渡す。CPU 対戦（3段階）と、1台で向かい合う2人対戦ができるブラウザゲーム。

- 日本語：`/`　英語：`/en/`
- まとめサイト：https://app-lab-rust.vercel.app

## 開発

```sh
npm install
npm run dev        # 手元で動かす
npm test           # ルール・照合・CPU・自動対戦・data・SEO・使ってはいけない言葉
npm run build      # dist/ に日英2ページを作る
node tools/screens.mjs [写真のフォルダ]   # 画面のテスト（ビルドのあと。最後まで遊ぶ）
node tools/og/build.mjs                  # og.png とアイコンを作り直す
python sim/make_fixtures.py              # 照合の答えを作り直す（sim/rules.py を直したとき）
```

- ルールの正しさの基準は `sim/rules.py`。直すときは先にこれとテストを直し、照合が 0 件になってから `src/core/` に移す
- 版は `package.json` だけに書く
- 画面の言葉は `src/data/i18n/`、題名・説明文・遊び方は `src/data/seo.json`、CPU の数字は `src/data/config.json`
- 絵はすべて SVG のコードで描いている（`src/ui/art.ts`）。AI で作った画像は使っていない
- URL に `?time` を付けると、対局画面に「つよい」が考えた時間が出る（スマホで測る用）
- Windows で、小文字の `c:` のフォルダからテストを動かすと起動に失敗する。`C:` で開き直す
- 進み具合は [docs/ロードマップ.md](docs/ロードマップ.md)
