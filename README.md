# MuscleLab

面向重度健身爱好者的纯前端离线工作台，集成 **双语肌群解剖图谱**、**周训练容量与恢复热力图** 及 **健身饮食宏量配比与备餐缩放** 三大核心模块，支持 PWA 添加至手机主屏与全量 JSON 本地备份。

## 核心功能

1. **交互式双语肌群图谱（Anatomy & Naming Lab）**
   - 手绘前/背面交互式可缩放 SVG 人体图，覆盖 **32 个关键肌群与细分子束**。
   - 完整收录中文名、英文常用名、拉丁解剖名、美式 IPA 音标、关节动作功能、常见易错点、推荐复合/孤立动作及周最佳容量建议。
   - 内置 **肌群闪卡测验**（看高亮肌群选英文名 / 看动作选主发力肌群 / 看功能反推目标肌群），自动记录连对数与错题复习队列。
   - 语音朗读采用可插拔 `ttsService` 封装，预留 Azure Neural TTS 与 Edge TTS 代理配置，未配置时友好提示且不强行触发机械音。

2. **训练动作库与周容量热力图（Workout & Volume Tracker）**
   - 内置 **52 个训练动作**（杠铃/哑铃/绳索/固定器械/自重），精确映射主发力肌群（权重 `1.0`）与协同肌群（权重 `0.5`）。
   - 支持快速记录今日训练、增删组数/重量/次数/RIR，内置组间休息倒计时器，自动计算 Epley 估计 1RM 与历史 PR。
   - **周容量与恢复仪表盘**：将近 7 天有效组数映射回前/背面 SVG 图谱，以 5 档语义色阶（未练 / 偏低 / 最佳 / 恢复中 / 超负荷）直观呈现，并标出本周最易忽视的弱势肌群。

3. **健身饮食宏量与备餐缩放（Macro & Meal Prep）**
   - 基于 Mifflin-St Jeor 方程的 TDEE 计算器，支持增肌（`+12%`）/ 维持（`0%`）/ 减脂（`-18%`）三档目标及自定义蛋白质系数与脂肪占比。
   - 内置 **44 种健身食材营养库**，自带生熟转换系数（如大米 `2.5x`、鸡胸肉 `0.75x`、燕麦 `3.0x`），支持生/熟克重一键换算。
   - 支持按 **总份数** 或 **目标总蛋白质克数** 一键等比例缩放全部食材克重，并导出标准 `musclelab.recipe.v1` JSON 配方文件，便于对接外部桌面菜谱应用。

4. **本地离线存储与跨设备自动同步**
   - 数据同步持久化至 `localStorage` 与 `IndexedDB`（`MuscleLabDB`），支持全量 JSON 导入导出。
   - 内置 **GitHub 私有 Gist 跨设备自动同步**：在「设置 / 同步」中填入仅含 `gist` 权限的 Token，即可在电脑、iPad、手机间自动同步训练日志、PR、错题队列与备餐食谱（支持启动自动拉取、修改 2.5 秒防抖推送与断网重连补传）。
   - 首次打开自动预置 **2 周示例训练日志** 与 **3 套健身食谱**，可在右上角「设置 / 同步」中一键清空或随时恢复示例数据。

---

## 本地运行与构建

需要 Node.js 18+。

```bash
# 安装依赖
npm install

# 启动本地开发服务器
npm run dev

# TypeScript 类型检查
npm run typecheck

# 生产环境构建（输出至 dist/）
npm run build

# 本地预览生产构建
npm run preview
```

---

## 部署到 GitHub Pages

`vite.config.ts` 默认使用相对路径 `base: process.env.VITE_BASE_PATH || './'`，因此直接将 `dist/` 部署到任意仓库子路径（`https://<username>.github.io/<repo>/`）或自定义域名均可正常加载静态资源与 PWA Manifest。

如使用 GitHub Actions 自动部署，可在仓库中新增 `.github/workflows/deploy.yml`：

```yaml
name: Deploy MuscleLab to GitHub Pages

on:
  push:
    branches: [main]

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run build
        env:
          VITE_BASE_PATH: "./"
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
      - uses: actions/deploy-pages@v4
```

### 手机主屏 PWA 安装
- **iOS Safari**：打开部署后的 HTTPS 页面 -> 点击底部「分享」-> 选择「添加到主屏幕」。
- **Android Chrome / Edge**：打开页面后点击地址栏右侧「安装应用」或菜单中的「添加到主屏幕」。

---

## 接入 Azure Neural TTS / Edge TTS

语音服务封装在 `src/services/ttsService.ts`，无需修改代码即可在应用内配置：

1. 点击右上角 **「设置 / 备份」** -> 找到 **「英语解剖朗读引擎」**。
2. 选择 **Azure Neural TTS**：
   - 填入 Azure Speech 资源的 `Subscription Key`（仅保存在本地 `localStorage`，导出 JSON 备份时会自动脱敏置空）。
   - 填入 `Region`（如 `eastus`、`japaneast`、`southeastasia`）。
   - 填入 `Voice`（推荐 `en-US-AndrewMultilingualNeural` 或 `en-US-JennyNeural`）。
3. 如使用自建 **Edge TTS 代理**（例如 Cloudflare Worker），选择 **Edge TTS 代理接口** 并填入接受 `POST { text, voice }` 并返回音频流（`audio/mpeg`）的 Endpoint URL。
4. 若暂不配置云端语音，可勾选「允许自动回退到浏览器本地 SpeechSynthesis」以启用离线朗读。
