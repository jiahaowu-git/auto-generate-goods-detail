<script setup>
import { computed, onMounted, onBeforeUnmount } from "vue";
import { useRoute } from "vue-router";
import AppNav from "./components/AppNav.vue";
import SceneBackground from "./components/ui/SceneBackground.vue";

/**
 * 应用外壳：
 * - SceneBackground：天空云山场景背景（最底层装饰）
 * - glass-stack：层叠玻璃面板，位于内容卡片后方营造纵深
 * - AppNav 全局常驻（不随路由重建），菜单高亮指示器才能在页面切换时平滑滑动
 * - router-view 外层包 Transition，实现页面切换的淡入 + 轻微位移过渡
 */
const route = useRoute();

// 历史详情页（/history/:taskId）需要"历史记录"保持高亮
const historyMatch = computed(() =>
  route.path.includes("/history") ? "includes" : "exact",
);

// 阻止把文件拖到上传区之外时浏览器直接打开该文件（会导致页面被替换）
function preventFileDrop(event) {
  event.preventDefault();
}

onMounted(() => {
  window.addEventListener("dragover", preventFileDrop);
  window.addEventListener("drop", preventFileDrop);
});

onBeforeUnmount(() => {
  window.removeEventListener("dragover", preventFileDrop);
  window.removeEventListener("drop", preventFileDrop);
});
</script>

<template>
  <div id="app" class="app-bg">
    <SceneBackground />

    <div class="glass-stack" aria-hidden="true">
      <span class="glass-panel glass-panel-1" />
      <span class="glass-panel glass-panel-2" />
    </div>

    <AppNav :history-match="historyMatch" />

    <router-view v-slot="{ Component, route: currentRoute }">
      <Transition name="page" mode="out-in">
        <component :is="Component" :key="currentRoute.path" />
      </Transition>
    </router-view>

    <div class="brand-watermark" aria-hidden="true">AI Product Studio</div>
  </div>
</template>

<style>
/* 页面切换过渡：淡入 + 轻微上浮（全局样式，非 scoped） */
.page-enter-active {
  transition:
    opacity 0.28s ease,
    transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.page-leave-active {
  transition:
    opacity 0.16s ease,
    transform 0.16s ease;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (prefers-reduced-motion: reduce) {
  .page-enter-active,
  .page-leave-active {
    transition: none;
  }
}
</style>
