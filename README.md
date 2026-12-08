# 自动生成产品详情页

> 基于 RunningHub AI 工作流的产品详情页批量生成工具。支持详情页生成、无文字详情页生成、单图生成、单图编辑（带遮罩）、多图编辑、移除背景六种模式，并提供完整的历史记录（分页浏览）与设置管理。

## 项目简介

本工具对接 [RunningHub](https://www.runninghub.ai) 的 AI 工作流能力，帮助运营/设计人员：

- **生成详情页**：上传 1-6 张白底产品图 + 填写产品信息，AI 自动生成详情页图片
- **生成详情图场景**：与详情页生成使用相同表单，但调用"无文字"工作流，输出无文字叠加的详情图
- **单图生成**：基于 1-6 张参考图与提示词生成单张 AI 图片
- **单图编辑**：上传单张图片 + 文字描述，支持画笔遮罩局部重绘
- **多图编辑**：与单图生成同一套流程（1-6 张参考图 + 提示词 + 比例），仅调用不同的工作流
- **移除背景**：上传单张图片 + 输入英文主体关键词（如 `human`），调用"移除背景"工作流输出透明背景图

所有任务自动持久化到本地，任务状态实时轮询，结果图片可一键打包下载。

## 功能特性

- 🎨 **六种生成模式**：详情页生成 / 无文字详情页 / 单图生成 / 单图编辑（带遮罩编辑器）/ 多图编辑 / 移除背景
- 🖌️ **遮罩编辑器**：圆形/方形画笔、透明度/颜色/大小可调、支持撤销（Ctrl+Z）
- 📦 **批量管理**：最多 6 张图片、详情页字段齐全（品牌、人群、主题、风格等）
- 🖱️ **拖拽上传**：所有上传区都支持点击选择或直接把图片拖进来，拖入时上传区高亮；拖到上传区外不会导致浏览器打开该文件
- 📥 **一键下载**：将生成结果打包为 ZIP 下载
- 📋 **历史记录**：所有任务自动保存，可查看状态、重新进入详情、删除/清空、按 taskType 分类显示；列表每页 9 条并提供分页导航，顶部统计卡片与任务类型分布条基于全部记录
- 🔁 **再次生成**：历史详情页点「再次生成」会跳到对应生成页，并**自动回填该任务的全部原始输入**（提示词 / 修改内容 / 产品信息 / 比例 / 数量 / 已上传图片），改完即可重新提交
- 🏔️ **场景视觉**：天空云山场景背景（多层滚动视差）+ 毛玻璃卡片 + 层叠玻璃面板 + 品牌水印，导航高亮指示器与页面切换均带过渡动效
- 💾 **本地存储**：配置存 localStorage、历史存 IndexedDB（GB 级容量）
- 🧩 **组件化架构**：顶部导航栏（`AppNav`）、确认弹窗（`ConfirmModal`）、全局加载遮罩（`LoadingOverlay`）、基础 UI 组件（`BaseButton` / `BaseInput` / `BaseRadio` / `BaseCard` / `BaseIconButton`）、图标（`AppIcon`）、品牌标识（`AppLogo`）、场景背景（`SceneBackground`）等可复用组件
- 🌐 **多站点支持**：可在 Settings 切换国内站 / 国际站，影响所有后续 API 请求的 base_url
- 🔔 **统一提示**：所有用户提示均走 `useAlertModal` + `ConfirmModal`，无浏览器原生 alert/confirm

## 技术栈

| 类别 | 技术 |
|---|---|
| 框架 | Vue 3（Composition API + `<script setup>`） |
| 路由 | Vue Router 4 |
| 状态管理 | Pinia 2 |
| 构建工具 | Vite 5 |
| 样式 | UnoCSS + 原生 CSS |
| 持久化 | localStorage + IndexedDB |
| HTTP | Fetch API |
| 工具库 | file-saver（下载）、JSZip（打包） |

## 快速开始

### 环境要求

- Node.js ≥ 18
- npm ≥ 9（或 yarn / pnpm）

### 安装

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

默认启动 `http://localhost:5173`。

### 生产构建

```bash
npm run build
```

产物输出至 `dist/` 目录。

### 本地预览构建产物

```bash
npm run preview
```

## 项目结构

```
auto-generate-goods-detail/
├── docs/
│   ├── APP_NAV.md              # AppNav 顶部导航栏组件文档
│   └── STORAGE.md              # 客户端存储方案详细文档
├── public/                     # 静态资源（favicon、logo）
├── src/
│   ├── components/             # 通用组件
│   │   ├── ui/                 # 基础 UI 组件（BaseButton / BaseInput / BaseSelect / BaseTextarea / BaseRadio / BaseCard / BaseModal / BaseIconButton / LoadingSpinner / AppIcon / AppLogo / SceneBackground / imgFallback）
│   │   ├── AppNav.vue          # 顶部导航栏公共组件（吸顶 + 路由高亮）
│   │   ├── ConfirmModal.vue    # 通用确认/提示弹窗
│   │   ├── RegenerateNotice.vue # 「再次生成」回填提示条
│   │   └── LoadingOverlay.vue  # 全局加载遮罩
│   ├── composables/
│   │   ├── useAlertModal.js     # 提示弹窗状态 composable
│   │   ├── useRegenerateDraft.js # 「再次生成」跨路由草稿容器
│   │   └── useFileDrop.js       # 拖拽上传通用逻辑
│   ├── router/
│   │   └── index.js            # 路由表
│   ├── services/
│   │   ├── db.js               # IndexedDB 封装（Promise API）
│   │   ├── migration.js        # localStorage → IndexedDB 迁移
│   │   ├── queue.js            # 队列容量检查
│   │   └── runninghub.js       # RunningHub API 客户端
│   ├── stores/
│   │   └── settings.js         # 配置（localStorage，含 rh_id 站点选择）+ 历史（IndexedDB）
│   ├── styles/
│   │   └── common.css          # 设计系统：设计令牌 + 全局样式 + 语义化组件类
│   ├── views/                  # 页面组件
│   │   ├── GenerateView.vue            # 详情页生成
│   │   ├── GenerateWithoutTextView.vue # 无文字详情页生成
│   │   ├── SingleImageGenerateView.vue # 单图生成
│   │   ├── MultiImageEditView.vue      # 多图编辑
│   │   ├── EditImageView.vue           # 单图编辑（含遮罩）
│   │   ├── BackgroundRemoval.vue       # 移除背景
│   │   ├── HistoryListView.vue         # 历史列表
│   │   ├── HistoryDetailView.vue       # 历史详情（含轮询 + 失败恢复）
│   │   └── SettingsView.vue            # 配置（含站点选择）
│   ├── App.vue
│   └── main.js                 # 入口：openDB → migrate → mount
├── index.html
├── package.json
├── vite.config.js
└── uno.config.ts
```

## 路由表

| 路径 | 组件 | 说明 |
|---|---|---|
| `/` | GenerateView | 详情页生成页 |
| `/generate-without-text` | GenerateWithoutTextView | 无文字详情页生成页 |
| `/single-image-generate` | SingleImageGenerateView | 单图生成 |
| `/multi-image-edit` | MultiImageEditView | 多图编辑 |
| `/edit-image` | EditImageView | 单图编辑（含遮罩） |
| `/background-removal` | BackgroundRemoval | 移除背景 |
| `/history` | HistoryListView | 历史记录列表 |
| `/history/:taskId` | HistoryDetailView | 历史详情（实时轮询） |
| `/settings` | SettingsView | API 配置 |

## 首次使用配置

1. 打开应用
2. 进入 **设置** 页面，先选择**站点**（国内站 / 国际站，默认国内站 `runninghub.cn`），再填写：
   - **RunningHub API Key**（必填，存 localStorage）
   - **商品详情 Workflow ID**（默认 `2064943518187085825`）
   - **无文字商品详情 Workflow ID**（默认 `2065355371576913922`）
   - **单图编辑 Workflow ID**（默认 `2064943629881405441`）
   - **单图生成 Workflow ID**（默认 `2064943676937297921`）
   - **多图编辑 Workflow ID**（默认 `2129805180794400769`）
   - **移除背景 Workflow ID**（默认 `2080116051123204098`）
3. 点击 **保存配置**（写入 localStorage）
4. 返回首页即可开始生成

> 站点选择影响所有 API 请求的 base_url（持久化为 `rh_id`，值 `cn` / `ai`）。切换立即生效，无需刷新页面。Workflow ID 提供默认值（首次启动可开箱即用），可在设置页修改。API Key 必须由用户手动填写。三者均在 [RunningHub](https://www.runninghub.ai) 平台获取。

### 站点选择（rh_id / rhSites）

| ID | 中文名 | base_url |
|---|---|---|
| `cn` | 国内站 | `https://www.runninghub.cn` |
| `ai` | 国际站 | `https://www.runninghub.ai` |

- 默认值：`cn`（国内站）
- 持久化：`localStorage["rh_id"]`
- 兼容性：旧版本若曾存 `"AI"` / `"CN"`（大写），store 初始化时会自动归一化为小写
- 所有 API 客户端通过 `useSettingsStore().getCurrentBaseUrl()` 派生当前 base_url

### 任务类型（taskType）分类

提交任务时会将 `taskType` 一并写入历史记录，用于在历史列表 / 详情页中按类型显示与按类型"再次生成"：

| taskType | 中文名 | 颜色 | 重新生成路由 | 来源视图 |
|---|---|---|---|---|
| `generate` | 生成详情页 | indigo | `/` | GenerateView |
| `generate-without-text` | 生成详情场景 | cyan | `/generate-without-text` | GenerateWithoutTextView |
| `single-image-generate` | 单图生成 | emerald | `/single-image-generate` | SingleImageGenerateView |
| `multi-image-edit` | 多图编辑 | teal | `/multi-image-edit` | MultiImageEditView |
| `image-edit` | 单图编辑 | purple | `/edit-image` | EditImageView |
| `background-removal` | 移除背景 | pink | `/background-removal` | BackgroundRemoval |

> 历史详情页通过 `taskId` 在 store 中查找任务。`route.params.taskId` 是 string，而 RunningHub 返回的 taskId 可能是 number，因此 `getHistoryByTaskIdSync` 在比较时会统一 `String(...)`，避免类型不匹配导致"未找到该任务记录"。

## 工作流节点说明

### 详情页生成（[GenerateView.vue](src/views/GenerateView.vue) `buildNodeInfoList`）

- **必填节点 57-64**：产品信息（产品名、品牌、人群、主题、风格、卖点、比例、数量）
- **图片节点 129-134**：按上传数量填入
  - 1 张图 → 仅 129
  - 2 张图 → 129、130
  - ……
  - 6 张图 → 129、130、131、132、133、134 全部

### 无文字详情页生成（[GenerateWithoutTextView.vue](src/views/GenerateWithoutTextView.vue)）

与"详情页生成"共用同一份 `buildNodeInfoList`（节点 57-64 + 129-134），仅 `Workflow ID` 不同（由 `goodsDetailWithoutTextWorkflowId` 提供）。taskType 标记为 `generate-without-text`，便于历史分类与"再次生成"。

### 单图生成（[SingleImageGenerateView.vue](src/views/SingleImageGenerateView.vue) `buildSingleImageNodeInfoList`）

- 节点 2：图像比例
- 节点 3：用户提示词
- 节点 5、6、11、12、13、14：图片 URL（按上传数量填入）

### 多图编辑（[MultiImageEditView.vue](src/views/MultiImageEditView.vue) `buildMultiImageEditNodeInfoList`）

与"单图生成"逻辑完全一致（节点 2 / 3 / 5、6、11、12、13、14），仅 `Workflow ID` 不同（由 `multiImageEditWorkflowId` 提供）。taskType 标记为 `multi-image-edit`。

### 单图编辑（[EditImageView.vue](src/views/EditImageView.vue) `startEdit`）

- 节点 2：原图 URL
- 节点 5：修改内容文本

### 移除背景（[BackgroundRemoval.vue](src/views/BackgroundRemoval.vue) `buildNodeInfoList`）

- 节点 3：原图 URL（`fieldName: "url"`）
- 节点 10：主体/产品英文关键词（`fieldName: "value"`）

## 客户端存储

| 数据 | 存储 | 大小限制 | 跨标签页 |
|---|---|---|---|
| API Key / Workflow ID | `localStorage` | ~5MB | ✓ |
| 任务历史 | `IndexedDB` | GB 级 | ✗ |

历史数据从 localStorage 自动迁移到 IndexedDB 的逻辑详见 [docs/STORAGE.md](docs/STORAGE.md)。

## 开发约定

- **组件**：单文件 SFC + `<script setup>`，避免 Options API
- **状态管理**：跨页面共享状态用 Pinia store，组件本地状态用 `ref`/`reactive`
- **异步**：所有 IndexedDB 操作是 Promise；store 暴露 `isReady` / `loadError` 状态供 UI 渲染加载/错误态
- **IndexedDB 写入**：db.js 层用 `toPlain()` 防御性深克隆，剥离 Vue 响应式 Proxy，避免 `DataCloneError`
- **跳转前 await**：所有"提交任务后跳转详情页"流程必须 `await store.addHistory()`，否则会因 IDB 写入未完成导致详情页查询失败
- **统一提示**：业务中**禁止**使用浏览器原生 `alert` / `confirm`；必须使用 `ConfirmModal`（确认/询问）或 `useAlertModal` composable（信息提示），见 `src/composables/useAlertModal.js` 与 `src/components/ConfirmModal.vue`
- 顶部导航栏：`<AppNav />`（`src/components/AppNav.vue`）由 `src/App.vue` 全局渲染一次，**禁止**在 view 中引入或复制导航栏代码。`App.vue` 会根据路由自动传 `history-match`，`/history/:taskId` 等子路由自动保持"历史记录"高亮
- 基础 UI 组件：所有页面统一使用 `src/components/ui/` 下的 `BaseButton` / `BaseInput` / `BaseRadio` / `BaseCard` / `BaseSelect` / `BaseTextarea` / `BaseIconButton`。**禁止**在 view 中散写 `<button>` / `<input class="...">` / 自制 radio 等，已有的旧实现应渐进迁移
- **设计系统**：颜色 / 圆角 / 阴影 / 动效统一走 `src/styles/common.css` 的 CSS 变量与语义化 class（`.page` / `.surface` / `.control` / `.btn` / `.badge` / `.notice` / `.dropzone` / `.stat` / `.meter` / `.empty` 等），视图层优先用语义 class，避免散写长串原子类
- **视觉风格**：天空云山场景背景（`SceneBackground.vue`，纯 SVG、无滤镜）+ 毛玻璃卡片（`.surface`）+ 层叠玻璃面板（`App.vue` 的 `.glass-stack`）+ 右下角品牌水印。**场景背景禁止使用 SVG 滤镜（feGaussianBlur 等）**——全屏滤镜叠加 `backdrop-filter` 会导致渲染卡顿，云雾一律用径向渐变实现
- **背景视差**：场景拆成天空/云/远山/中山/近山 5 个图层，`SceneBackground` 监听 `scroll`（`passive` + `requestAnimationFrame`）把饱和曲线 `1 - exp(-scrollY / 420)` 写入根元素的 `--parallax`（0~1，有上限，长页面滚到底山峦不会被推出视口），各图层用 `translate3d(0, calc(var(--parallax) * Npx), 0)` 做不同位移（越近位移越大），层叠玻璃面板同样跟随。开启系统「减少动态效果」时视差自动关闭
- **图标**：统一使用 `<AppIcon name="xxx" :size="18" />`（内联 SVG，离线可用，见 `src/components/ui/AppIcon.vue`），**禁止**再引入 `@iconify/vue` 等联网图标库；品牌标识用 `<AppLogo />`
- **历史列表分页**：每页固定 9 条（`HistoryListView.vue` 的 `PAGE_SIZE`），记录数超过一页时在列表下方显示分页导航（首页/上一页/页码窗口/下一页/末页，页码窗口最多 5 个并随当前页滑动）。翻页后自动回到页面顶部；删除或清空记录导致总页数减少时，`watch(totalPages)` 会把越界的当前页修正到最后一页。统计卡片与类型分布始终基于**全部**记录，不受分页影响
- **再次生成回填**：历史详情页 `regenerate()` 先用 `setRegenerateDraft()` 把原始输入（表单字段 + `imageUrls`）写进 `src/composables/useRegenerateDraft.js` 的模块级草稿，再 `router.push` 到对应生成页；生成页 `onMounted` 用 `consumeRegenerateDraft(taskType)` 取出并回填（取出即清空，二次进入不会重复回填）。图片用 `createPlaceholderFiles()` 生成占位 File 以满足"已上传"校验与计数，提交时仍使用 `imageUrls`。**跨路由传数据不要拼 query**（图片 URL 很长易被截断）
- **圆形图标按钮**：删除图片 / 删除记录等场景统一用 `<BaseIconButton variant="danger|ghost|solid" size="sm|md" label="..." />`，**禁止**在 view 中散写圆形图标按钮
- **图片兜底**：渲染外部图片（历史记录的上传图 / 结果图）时统一加 `@error="handleImageError"`（见 `src/components/ui/imgFallback.js`），避免链接失效出现破图图标
- **拖拽上传**：上传区统一用 `src/composables/useFileDrop.js`（`isDragging` + 4 个拖拽处理函数），上传逻辑收敛到各页的 `handleFiles(files)`，`input` 的 `change` 与拖拽 `drop` 共用同一入口；只接受 `image/*` 文件，非图片走 `onReject` 提示。`App.vue` 已在 `window` 上阻止默认的 `dragover` / `drop`，避免文件拖到上传区外时浏览器直接打开文件。新增上传区时记得接入
- API 基址：所有 HTTP 请求必须通过 `useSettingsStore().getCurrentBaseUrl()` 获取当前 base_url，**禁止**在 service 文件中再定义 `const BASE_URL = ...` 常量。这样用户切换站点后所有调用立即跟随
- **历史详情失败恢复**：当主任务 `status === "FAILED"` 但 `taskUsageList` 中存在 `SUCCESS` 的子任务时，详情页会自动遍历子任务尝试恢复部分结果图（不替换 FAILED 状态，仅追加图片）。三条 FAILED 入口路径（`onMounted` 进入详情页 / 轮询中状态变更 / 轮询中 API 抛出 `apiCode` 业务错误）均已覆盖恢复逻辑

## 常见问题

**Q: 跳转后提示"未找到该任务记录"？**
A: 该 bug 已在 `addHistory` 处修复，确保跳转前 await。如再现，检查 `EditImageView / GenerateView / SingleImageGenerateView` 的 `startEdit / startGeneration` 是否正确 await。

**Q: 任务状态更新报 `DataCloneError`？**
A: Vue 响应式 Proxy 无法被 IndexedDB 克隆。db.js 已在所有 put/add 路径应用 `toPlain` 深克隆修复。如再现，确认写入路径是否走 db.js 封装。

**Q: 修改 API Key 后不生效？**
A: Pinia store 监听 ref 变化自动写入 localStorage。修改后刷新页面即可。

**Q: 如何清空历史记录？**
A: 历史列表页右上角"清空全部"按钮，或在浏览器 DevTools → Application → IndexedDB → `auto-generate-goods-detail` → `tasks` 中手动清空。

## 更新记录

### v0.4.0

- **UI 全面重设计**：天空云山场景背景 + 毛玻璃卡片 + 层叠玻璃面板 + 品牌水印；设计系统统一到 `src/styles/common.css` 的语义类
- **场景背景滚动视差**：天空 / 云 / 远山 / 中山 / 近山 5 个图层按远近位移，开启系统「减少动态效果」时自动关闭
- **导航与页面过渡**：菜单高亮指示器在菜单项之间平滑滑动；页面切换淡入 + 轻微位移
- **图标体系**：新增 `AppIcon`（内联 SVG，离线可用）与 `AppLogo`，替换 `@iconify/vue` 并**移除该依赖**；圆形图标按钮统一封装为 `BaseIconButton`
- **历史记录分页**：每页 9 条，含首页 / 上一页 / 页码窗口 / 下一页 / 末页；统计卡片与任务类型分布始终基于全部记录
- **再次生成回填**：历史详情页「再次生成」跳转到对应生成页并自动回填全部原始输入（提示词 / 修改内容 / 产品信息 / 比例 / 数量 / 已上传图片）
- **拖拽上传**：6 个上传区均支持点击选择或直接拖入图片，拖入时上传区高亮；只接受图片文件，拖到上传区外不会导致浏览器打开该文件
- **细节修复**：提示条图标与文字垂直对齐、加载图标旋转动效、历史图片链接失效时的占位兜底

## 作者与许可

- 作者：jiahaowu-git（[GitHub](https://github.com/jiahaowu-git)）
- 当前版本：`0.4.0`（见 [package.json](package.json) `version` 字段）
