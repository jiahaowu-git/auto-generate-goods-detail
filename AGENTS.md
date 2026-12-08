# AGENTS.md

> 给在本项目中协作的 AI 编码代理（agent）使用的规范与工作流说明。请在每次动手前通读本文档。

## 1. 项目概览

- **项目名**：`auto-generate-goods-detail`（自动生成产品详情页）
- **作者 / 仓库**：[jiahaowu-git](https://github.com/jiahaowu-git) / `auto-generate-goods-detail`
- **简介**：基于 Vue 3 + Vite + Pinia 的前端工具，对接 RunningHub AI 工作流，提供 6 种生成模式（详情页、无文字详情页、单图生成、单图编辑、多图编辑、移除背景）+ 历史记录（分页）+ 设置。
- **当前版本**：见 [package.json](package.json) `version` 字段。

技术栈：Vue 3（Composition API + `<script setup>`）、Vue Router 4、Pinia 2、Vite 5、UnoCSS、IndexedDB、file-saver、JSZip。详细结构、功能、路由、节点说明见 [README.md](README.md)。

## 2. 目录与关键文件

```
代码/
├── AGENTS.md                    # 本文件（agent 必读）
├── README.md                    # 用户向文档
├── docs/
│   ├── APP_NAV.md               # AppNav 组件说明
│   └── STORAGE.md               # 客户端存储方案
├── public/                      # 静态资源
├── src/
│   ├── components/              # 通用组件（AppNav / ConfirmModal / RegenerateNotice / LoadingOverlay + ui/ 基础组件）
│   ├── composables/             # useAlertModal / useRegenerateDraft / useFileDrop
│   ├── router/                  # 路由表
│   ├── services/                # db / queue / runninghub 客户端
│   ├── stores/                  # Pinia stores
│   ├── styles/                  # common.css 设计系统（令牌 + 语义类）
│   └── views/                   # 6 个业务页 + 历史（列表 / 详情）+ 设置
├── index.html
├── package.json
├── uno.config.ts
└── vite.config.js
```

## 3. 开发约定（必读）

1. **组件写法**：单文件 SFC + `<script setup>`，禁止使用 Options API。
2. **状态管理**：跨页面共享状态用 Pinia store；组件本地状态用 `ref` / `reactive`。
3. **异步**：所有 IndexedDB 操作均为 Promise；store 暴露 `isReady` / `loadError` 供 UI 渲染。
4. **IndexedDB 写入**：`db.js` 已用 `toPlain()` 防御性深克隆并剥离 Vue 响应式 Proxy，避免 `DataCloneError`。写入路径必须走 `db.js` 封装。
5. **跳转前 await**：所有"提交任务后跳转详情页"的流程必须 `await store.addHistory()`，否则 IDB 写入未完成会导致详情页查不到记录。
6. **统一提示**：业务代码 **禁止** 使用浏览器原生 `alert` / `confirm`，必须使用：
   - `ConfirmModal`（确认 / 询问）
   - `useAlertModal` composable（信息提示）
7. **顶部导航栏**：`<AppNav />`（`src/components/AppNav.vue`）由 `src/App.vue` **全局渲染一次**，view 中**禁止**再引入或复制导航栏代码。`App.vue` 会根据 `route.path` 自动传 `history-match`（`/history/:taskId` 等子路由自动用 `includes` 保持"历史记录"高亮）。导航常驻不随路由重建，因此菜单高亮指示器能在页面切换时平滑滑动。
8. **基础 UI 组件**：统一使用 `src/components/ui/` 下的 `BaseButton` / `BaseInput` / `BaseRadio` / `BaseCard` / `BaseSelect` / `BaseTextarea` / `BaseIconButton` 等。**禁止**在 view 中散写 `<button>` / `<input class="...">` / 自制 radio，已有的旧实现应渐进迁移。
9. **API 基址**：所有 HTTP 请求必须通过 `useSettingsStore().getCurrentBaseUrl()` 获取当前 base_url，**禁止**在 service 中定义 `const BASE_URL = ...` 常量，确保切换站点后所有调用立即跟随。
10. **历史详情失败恢复**：当主任务 `FAILED` 但 `taskUsageList` 中存在 `SUCCESS` 的子任务时，详情页会自动遍历子任务尝试恢复部分结果图。三条入口（`onMounted` / 轮询中状态变更 / 轮询中 API 抛出 `apiCode` 业务错误）均需覆盖恢复逻辑。
11. **节点 ID 修改**：任何修改工作流节点 ID（如 `nodeId: "37"` → `"42"`）的改动，必须确认对应的 `fieldName` / `fieldValue` 一并对齐，且提交信息需明确写出"哪个视图、哪个节点、为什么改"。
12. **设计系统**：颜色 / 圆角 / 阴影 / 动效统一走 `src/styles/common.css` 的 CSS 变量与语义化 class（`.page` / `.surface` / `.control` / `.btn` / `.badge` / `.notice` / `.dropzone` / `.stat` / `.meter` / `.empty` / `.field-label` 等）。视图层优先用语义 class，**禁止**散写长串原子类。
13. **视觉风格**：天空云山场景背景（`SceneBackground.vue`）+ 毛玻璃卡片（`.surface`）+ 层叠玻璃面板（`App.vue` 的 `.glass-stack`）+ 右下角水印。**场景背景禁止使用 SVG 滤镜（`feGaussianBlur` 等）**——全屏滤镜叠加 `backdrop-filter` 会导致渲染卡顿，云雾一律用径向渐变实现。
14. **图标与品牌**：统一使用 `<AppIcon name="xxx" :size="18" />`（内联 SVG，离线可用），**禁止**再引入 `@iconify/vue` 等联网图标库；品牌标识用 `<AppLogo />`；删除图片 / 删除记录等圆形图标按钮用 `<BaseIconButton>`。
15. **图片兜底**：渲染外部图片（历史记录的上传图 / 结果图）时统一加 `@error="handleImageError"`（`src/components/ui/imgFallback.js`），避免链接失效出现破图图标。
16. **背景视差**：`SceneBackground` 监听 `scroll`（`passive` + `rAF`）把 `1 - exp(-scrollY / 420)` 写入根元素 `--parallax`（0~1 有上限），各图层用 `translate3d(0, calc(var(--parallax) * Npx), 0)` 做不同位移。开启系统「减少动态效果」时视差必须关闭；新增图层时记得给 `--parallax` 位移。
17. **历史列表分页**：`HistoryListView.vue` 每页固定 9 条（`PAGE_SIZE`）。统计卡片与类型分布必须基于**全部**记录；删除 / 清空后由 `watch(totalPages)` 修正越界页码。
18. **动效无障碍**：`prefers-reduced-motion` 下降级装饰性动效，但**加载指示器（`.animate-spin`）必须保留**——它承载"任务进行中"的信息，停掉会让用户误以为页面卡死。
19. **再次生成回填**：历史详情页「再次生成」必须回填该任务的全部原始输入（提示词 / 修改内容 / 产品信息 / 比例 / 数量 / 已上传图片）。实现走 `src/composables/useRegenerateDraft.js`：`setRegenerateDraft()` 写入 → `router.push` → 目标页 `onMounted` 用 `consumeRegenerateDraft(taskType)` 取出并回填（取出即清空）。新增生成页时记得接入回填；**禁止**用路由 query 传图片 URL（过长易被截断）。
20. **拖拽上传**：上传区统一用 `src/composables/useFileDrop.js`，上传逻辑收敛到各页的 `handleFiles(files)`，`input` 的 `change` 与拖拽 `drop` 共用同一入口（**禁止**写两套上传逻辑）。只接受 `image/*` 文件，非图片走 `onReject` 提示；拖拽高亮用 `.dropzone-dragging`。`App.vue` 已在 `window` 上 `preventDefault` 掉 `dragover` / `drop`，避免文件拖到上传区外时浏览器直接打开文件。

## 4. 工作流节点索引（速查）

| 视图 | 节点 | 字段 | 说明 |
|---|---|---|---|
| GenerateView | 57-64 | 产品信息字段 | 品牌、人群、主题、风格、卖点、比例、数量等 |
| GenerateView | 129-134 | url | 上传图片 URL（按上传数量填） |
| SingleImageGenerateView | 2 | 比例 | 图像比例 |
| SingleImageGenerateView | 3 | text | 用户提示词 |
| SingleImageGenerateView | 5/6/11/12/13/14 | url | 参考图 URL（按上传数量填） |
| MultiImageEditView | 2 | 比例 | 图像比例（与单图生成一致，仅 Workflow ID 不同） |
| MultiImageEditView | 3 | text | 用户提示词 |
| MultiImageEditView | 5/6/11/12/13/14 | url | 参考图 URL（按上传数量填） |
| EditImageView | 2 | url | 原图 URL |
| EditImageView | 5 | text | 修改内容文本 |
| BackgroundRemoval | 3 | url | 原图 URL |
| BackgroundRemoval | 10 | value | 主体 / 产品英文关键词 |

## 5. Git 工作流（强约束）

### 5.1 每次修改都要提交并推送

任何代码、配置、文档的修改 **必须** 在完成时执行：

```bash
git add <具体文件>
git commit -m "<type>(<scope>): <description>"
git push
```

> 提交后必须 `git push` 到 `origin/main`（或当前跟踪分支），保持远端与本地一致。

**禁止**：

- 修改后只留在工作目录不提交
- 提交后不推送
- 使用 `git add -A` / `git add .` 一把梭（可能误把 `.env`、凭据、二进制大文件塞进去）
- 在 main 上做破坏性操作（`reset --hard` / `push --force` 等）除非用户明确要求

### 5.2 Commit 规范

遵循 Conventional Commits，推荐类型：

- `feat` 新功能
- `fix` 修 bug
- `refactor` 重构（既不是新增功能也不是修 bug）
- `perf` 性能优化
- `style` 样式 / 格式（不影响逻辑）
- `docs` 文档
- `chore` 杂项（依赖、配置、构建脚本）
- `test` 测试

示例：

```
fix(edit-image): 将任务提交节点 ID 由 37 改为 42
feat(generate-view): 新增节点 57-64 的字段校验
docs(readme): 更新 v0.4.0 工作流节点说明
```

中文 / 英文均可，但一个仓库内保持一致（当前仓库中文为主）。

### 5.3 撤销修改（从 Git 撤回）

如有撤销需求，**优先从 Git 历史撤回**，而不是手动覆盖文件：

- **撤回工作区的未提交修改（保留修改 → 还原）**：
  ```bash
  git restore <file>
  # 或丢弃所有未提交改动
  git restore .
  ```
- **撤回已 `git add` 但未提交**：
  ```bash
  git restore --staged <file>
  ```
- **修改最后一次提交（还没推送）**：
  ```bash
  git commit --amend --no-edit   # 仅改写内容
  git commit --amend -m "新消息" # 改写消息
  ```
- **撤回最近一次提交、保留改动回工作区**（最常用）：
  ```bash
  git reset --soft HEAD~1
  ```
- **撤回最近一次提交并丢弃改动**（慎用，**需用户明确同意**）：
  ```bash
  git reset --hard HEAD~1
  ```
- **已推送的提交需要回滚**（**严禁**直接 force push，需用户明确同意）：
  ```bash
  git revert <commit-sha>     # 生成一个新的反向提交，最安全
  git push
  ```

> 默认行为：优先用 `git restore` / `git reset --soft` / `git revert`，避免任何形式的 hard reset / force push。如需强制操作，**必须先向用户确认**。

### 5.4 推送前自检

`git push` 之前确认：

1. `git status` 无未追踪的敏感文件（.env、token 等）
2. `git diff --staged` 与 commit message 描述一致
3. 当前分支已设置 upstream（首次推送需 `git push -u origin <branch>`）
4. 不要直接 push 到 main 之外的受保护分支（除非用户授权）

## 6. agent 操作清单（速查）

每次任务开始前：

- [ ] 阅读本文件 + [README.md](README.md)
- [ ] 用 `LS` / `Glob` / `Grep` / `Read` 了解相关文件
- [ ] 复杂任务用 `TodoWrite` 建拆解

每次任务结束时：

- [ ] 用 `GetDiagnostics` 自检（如可用）
- [ ] `git status` 确认改动范围
- [ ] `git diff` 复核改动内容
- [ ] `git add <file>` 按文件精确暂存
- [ ] `git commit -m "..."` 用 Conventional Commits
- [ ] `git push` 推送到远端

## 7. 联系与许可

- 作者：[jiahaowu-git](https://github.com/jiahaowu-git)
- 仓库：https://github.com/jiahaowu-git/auto-generate-goods-detail
- 许可：见仓库 LICENSE（如未提供，默认私有）