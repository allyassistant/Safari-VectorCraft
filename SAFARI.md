# VectorCraft for Safari (iPhone · iPad · Mac)

VectorCraft 官方 WebAssembly build，加一層 Safari / PWA 外殼。VectorCraft 本身一行 code 都冇改。

## 直接用

1. Safari 開網站
2. 等第一次載入（下載 65 MB，之後 cache 喺本機）
3. iPhone / iPad：撳「分享」→ **加入主畫面**
4. 由主畫面開：全螢幕、冇網址欄、離線都開得返

## 呢個 package 做咗咩

| 項目 | 說明 |
|---|---|
| wasm | 官方 177 MB 原檔超過 GitHub 單檔 100 MB 上限，改為 gzip 65 MB，瀏覽器即場解壓 |
| PWA | `manifest.json`、standalone、icons、`apple-mobile-web-app-*` |
| 離線 | `sw.js` 首次載入後 cache app、plug-in worker、字型 |
| 版面 | 官方已經有 safe-area／`touch-action` 設定，額外加全高、防縮放 |
| 渲染 | 有 WebGPU 用 WebGPU，冇就自動 WebGL2；`?webgl`、`?cpu` 可強制 |
| 進度 | 下載進度條；失敗有「用 WebGL2 重試 / 用 CPU 模式」 |
| 字型 | `fonts/` 內 14 個 TTF（阿拉伯文、泰文、日文等）照原樣提供 |

## 本機測試

```bash
./start-local.sh          # http://127.0.0.1:8770/
./share.sh                # 臨時公開 HTTPS（Cloudflare tunnel，唔使帳號）
```

`share.sh` 第一次會自動下載 `cloudflared`（唔會入 git）。

## 部署（GitHub Pages）

1. 將呢個資料夾推上 GitHub（記得保留 `.nojekyll`）
2. Settings → Pages → Deploy from a branch → `main` / `/ (root)`
3. 等 30–60 秒，開 `https://<user>.github.io/<repo>/`

> 所有路徑都係相對嘅，放喺 domain root 或者子目錄都行。

## 更新

1. 換新版 `vectorcraft-web-*.js` 同 `*_bg.wasm.gz`（`gzip -9 -c raw.wasm > raw.wasm.gz`）
2. 改 `index.html` 內兩個檔名、`sw.js` 的 `VERSION` 同 `APP` 清單
3. 如果官方更新 plug-in worker 或字型，記得同步 `vectorcraft-plugin-worker*` 同 `fonts/`
4. commit + push

## iPhone / iPad 貼士

- VectorCraft 官方已經針對 iPad 調過（唔會 page scroll／bounce／pinch zoom）。iPad 直向、橫向都夠位。
- iPhone 上面介面仍然係桌面式；**直向唔夠闊，請打橫用**。想直向都用得，可以：
  - `Window → Panels`（快捷鍵 Tab）收埋面板；再撳一次就出返嚟
  - `Window → Collapse Panels to Icons` 淨係收窄右邊面板
- 需要自動化／截圖，可以喺網址加 `?control`，之後 canvas 上面會有
  `window.vectorcraft`（`request()`、`execute()`、`docInspect()` 等）。

## 離線

第一次載入完成後，Service Worker 會 cache 起成個 app（`vectorcraftapp-` 前綴，唔會同其他 app 撞）：

- 主 wasm 由**頁面自己下載完之後交俾 Service Worker**（`STORE_FILE`），所以第一次只會用你 65 MB 數據，唔會偷偷下載第二次。
- 之後每次開都會叫 Service Worker 補齊缺失嘅檔案，deploy 中途見到 404 都唔會爛 cache。
- 測試過：熄咗 server 再 reload，一樣開得返、畫得、export 得。

## 已知限制

- 第一次要下載 65 MB、解壓後 177 MB；iPhone 上編譯需要幾秒，舊機可能要更多記憶體。
- **iPhone 直向（390 × 844）唔夠闊**：左邊工具列加右邊 Properties 面板之後，畫布闊度變 0。請**打橫用**（844 × 390，畫布正常），或者用 `Window → Panels` 收埋面板。iPad 直向 834 × 1194 冇問題。
- 需要 **iOS / iPadOS / macOS Safari 16.4+**（WebAssembly SIMD、`DecompressionStream`）。
- Web 版冇原生列印對話框；Save / Export 係瀏覽器下載。
- 冇 `fonts/` 資料夾 app 都行，但阿拉伯文等字型會顯示成方格。

## 授權

VectorCraft：MIT OR Apache-2.0。字型：OFL（見 `OFL-*.txt` 同 `fonts/*/OFL.txt`）。
原始碼：<https://github.com/storytold/vectorcraft>
