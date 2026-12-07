# AppNav 顶部导航栏组件

应用统一的顶部菜单栏公共组件，始终吸顶显示。

## 渲染位置（重要）

`<AppNav />` 由 **`src/App.vue` 全局渲染一次**，位于 `<router-view>` 之上：

```vue
<!-- src/App.vue -->
<template>
  <div id="app" class="app-bg">
    <AppNav :history-match="historyMatch" />
    <router-view v-slot="{ Component, route }">
      <Transition name="page" mode="out-in">
        <component :is="Component" :key="route.path" />
      </Transition>
    </router-view>
  </div>
</template>
```

因此：

- **view 中不要再引入或渲染 `<AppNav />`**，否则会出现两个导航栏。
- 导航常驻、不随路由重建，菜单高亮指示器才能在页面切换时平滑滑动（见下方「高亮指示器」）。
- `history-match` 由 `App.vue` 根据 `route.path` 自动计算：`/history` 及其子路由（含 `/history/:taskId`）用 `includes`，其余用 `exact`。

## 可用属性

| 属性名 | 类型 | 默认值 | 必填 | 说明 |
|---|---|---|---|---|
| `historyMatch` | `'exact'` \| `'includes'` | `'exact'` | 否 | 历史记录链接的匹配模式。`exact` 仅在 `/history` 路径时高亮；`includes` 在路径包含 `/history` 时高亮（用于 `/history/:taskId` 等子路由） |

## 高亮指示器

导航内部维护一个绝对定位的渐变胶囊（`.nav-indicator`），通过测量当前激活链接的 `offsetLeft / offsetTop / offsetWidth / offsetHeight` 定位，并使用 `transform` + `width / height` 过渡在菜单项之间平滑滑动。

测量时机：

- `onMounted` 后 `nextTick`
- 路由变化（`watch(() => route.fullPath)`）
- 窗口 `resize`（窄屏下菜单会换行）
- `document.fonts.ready`（字体加载完成后尺寸会变）

新增菜单项只需修改 `src/components/AppNav.vue` 中的 `links` 数组，无需改动调用方。

## 吸顶行为

组件 header 始终应用 `sticky top-0 z-30` + 毛玻璃背景，滚动时固定在视口顶部。

## 响应式设计

组件内置 `flex-wrap` 响应式布局：

- 桌面端：Logo 与导航在同一行，导航靠右
- 窄屏（≤ 900px）：Logo 与导航自动换行，导航按钮组占满整行并继续按内容换行；指示器圆角相应缩小

无需调用方额外处理。

## 扩展建议

如需新增匹配模式（如正则匹配、命名路由匹配），扩展 `isActive(to)` 函数并相应增加 `historyMatch` 的 validator。
