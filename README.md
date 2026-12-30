# 小宝的木刻工坊 · 裕华攻坚战

纯静态互动站：雕刻、滚墨、擦印、揭纸，动态版画，双手手势识别（浏览器本地运行，不上传画面）。
无数据库、无登录、无后端 API、无任何第三方 CDN 引用，全部资源自带。

## 结构

- `index.html` / `app.js` / `hands.js` / `style.css` — 页面与交互
- `art/` — 人物、背景、工具桌、版画图片，动态版画 MP4/WebM，毛笔字体
- `mp/` — MediaPipe 手势模型与 WASM（仅在用户开启摄像头后才加载）
- `_headers` — Cloudflare Pages 的缓存与 WASM 类型配置（其他平台忽略）
- `.nojekyll` — 让 GitHub Pages 原样发布所有文件（网页上传时漏掉它也不影响本站）

## 部署

- **GitHub Pages（国际）**：仓库 Settings → Pages → Build and deployment 的 Source 选
  “Deploy from a branch”，Branch 选 `main`、文件夹选 `/ (root)`，Save。
  之后每次往 `main` 提交，站点自动更新。
- **Cloudflare Pages（国际）**：连这个仓库，构建命令留空，输出目录填 `/`。
- **腾讯云 EdgeOne Pages（国内）**：导入这个仓库，构建命令留空，输出目录填 `./`；
  加速区域含中国大陆时需绑定已 ICP 备案的自有域名。

摄像头手势识别要求 HTTPS（以上三家自带）或本地服务器；不要直接双击 `index.html`。
