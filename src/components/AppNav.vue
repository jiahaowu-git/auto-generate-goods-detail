<script setup>
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from "vue";
import { useRoute } from "vue-router";
import AppLogo from "./ui/AppLogo.vue";
import AppIcon from "./ui/AppIcon.vue";

/**
 * 应用顶部导航栏公共组件（始终吸顶）。
 *
 * 详细使用文档见 docs/APP_NAV.md。
 *
 * Props:
 * - historyMatch: 历史记录链接的匹配模式
 *   - 'exact'（默认）：精确匹配 /history
 *   - 'includes'：包含 /history，用于 /history/:taskId 等子路由
 */
const props = defineProps({
  historyMatch: {
    type: String,
    default: "exact",
    validator: (value) => ["exact", "includes"].includes(value),
  },
});

const route = useRoute();

const links = [
  { to: "/", label: "生成详情页", icon: "layers" },
  { to: "/generate-without-text", label: "生成详情页-无字", icon: "file-text" },
  { to: "/single-image-generate", label: "单图生成", icon: "sparkles" },
  { to: "/edit-image", label: "单图编辑", icon: "brush" },
  { to: "/multi-image-edit", label: "多图编辑", icon: "images" },
  { to: "/background-removal", label: "移除背景", icon: "eraser" },
  { to: "/history", label: "历史记录", icon: "history" },
  { to: "/settings", label: "设置", icon: "settings" },
];

function isActive(to) {
  if (to === "/history" && props.historyMatch === "includes") {
    return route.path.includes("/history");
  }
  return route.path === to;
}

/* ---------------- 滑动指示器（纯展示） ----------------
   测量当前激活链接的位置，驱动一个绝对定位的胶囊在菜单项之间平滑滑动。 */
const navRef = ref(null);
const indicator = ref({ left: 0, top: 0, width: 0, height: 0, ready: false });

function updateIndicator() {
  const nav = navRef.value;
  if (!nav) return;
  const activeEl = nav.querySelector(".nav-link-active");
  if (!activeEl) {
    indicator.value = { ...indicator.value, ready: false };
    return;
  }
  indicator.value = {
    left: activeEl.offsetLeft,
    top: activeEl.offsetTop,
    width: activeEl.offsetWidth,
    height: activeEl.offsetHeight,
    ready: true,
  };
}

onMounted(() => {
  nextTick(updateIndicator);
  window.addEventListener("resize", updateIndicator);
  // 字体加载完成后尺寸会变化，需要重新测量一次
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(updateIndicator);
  }
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", updateIndicator);
});

watch(
  () => route.fullPath,
  () => nextTick(updateIndicator),
);
</script>

<template>
  <header class="app-nav">
    <div class="app-nav-inner">
      <router-link to="/" class="brand">
        <AppLogo :size="34" />
        <span class="brand-text">
          <strong>自动生成产品详情页</strong>
          <small>AI Product Studio</small>
        </span>
      </router-link>

      <nav ref="navRef" class="nav-links">
        <span
          class="nav-indicator"
          :style="{
            transform: `translate(${indicator.left}px, ${indicator.top}px)`,
            width: `${indicator.width}px`,
            height: `${indicator.height}px`,
            opacity: indicator.ready ? 1 : 0,
          }"
        />
        <router-link
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="nav-link"
          :class="{ 'nav-link-active': isActive(link.to) }"
        >
          <AppIcon :name="link.icon" :size="16" />
          <span>{{ link.label }}</span>
        </router-link>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.app-nav {
  position: sticky;
  top: 0;
  z-index: 30;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.72),
    rgba(255, 255, 255, 0.52)
  );
  backdrop-filter: saturate(180%) blur(20px);
  -webkit-backdrop-filter: saturate(180%) blur(20px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.7);
  box-shadow: 0 1px 2px rgba(49, 46, 129, 0.05);
}

.app-nav-inner {
  display: flex;
  align-items: center;
  gap: 20px;
  max-width: 1180px;
  margin: 0 auto;
  padding: 12px 20px;
  flex-wrap: wrap;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: inherit;
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}

.brand-text strong {
  font-size: 15.5px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: #0f172a;
}

.brand-text small {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #94a3b8;
}

.nav-links {
  position: relative;
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  padding: 4px;
  border-radius: 9999px;
  background: rgba(241, 245, 249, 0.9);
  box-shadow: inset 0 0 0 1px rgba(226, 232, 240, 0.9);
  flex-wrap: wrap;
}

/* 滑动指示器：在菜单项之间平滑移动的渐变胶囊 */
.nav-indicator {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 0;
  border-radius: 9999px;
  background: linear-gradient(135deg, #4f46e5, #7c3aed);
  box-shadow: 0 6px 14px -6px rgba(79, 70, 229, 0.65);
  pointer-events: none;
  transition:
    transform 0.34s cubic-bezier(0.22, 1, 0.36, 1),
    width 0.34s cubic-bezier(0.22, 1, 0.36, 1),
    height 0.34s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.2s ease;
}

.nav-link {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 13px;
  border-radius: 9999px;
  font-size: 13px;
  font-weight: 600;
  color: #475569;
  text-decoration: none;
  white-space: nowrap;
  transition:
    color 0.28s ease,
    background-color 0.2s ease,
    transform 0.2s ease;
}

.nav-link:hover {
  color: #1e293b;
  background: rgba(255, 255, 255, 0.85);
}

.nav-link:active {
  transform: scale(0.97);
}

.nav-link-active,
.nav-link-active:hover {
  color: #fff;
  background: transparent;
}

@media (max-width: 900px) {
  .nav-links {
    margin-left: 0;
    width: 100%;
    border-radius: 16px;
    justify-content: flex-start;
  }

  .nav-indicator {
    border-radius: 12px;
  }

  .brand-text small {
    display: none;
  }
}
</style>
