<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import AppNav from "./components/AppNav.vue";

/**
 * 应用外壳：
 * - AppNav 全局常驻（不随路由重建），这样菜单高亮指示器才能在页面切换时平滑滑动
 * - router-view 外层包 Transition，实现页面切换的淡入 + 轻微位移过渡
 */
const route = useRoute();

// 历史详情页（/history/:taskId）需要"历史记录"保持高亮
const historyMatch = computed(() =>
  route.path.includes("/history") ? "includes" : "exact",
);
</script>

<template>
  <div id="app" class="app-bg">
    <AppNav :history-match="historyMatch" />

    <router-view v-slot="{ Component, route: currentRoute }">
      <Transition name="page" mode="out-in">
        <component :is="Component" :key="currentRoute.path" />
      </Transition>
    </router-view>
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
