<script setup>
/**
 * SceneBackground
 * 全局场景背景：天空渐变 + 柔光 + 云层 + 三层山峦（纯 SVG，离线可用）。
 *
 * 视差：把场景拆成多个图层，滚动时按 --parallax（0~1 的饱和曲线）给各层
 * 不同的位移量，形成"越近移动越多"的纵深感。位移量有上限，长页面滚到底部
 * 山峦也不会被推出视口。
 *
 * - 作为 .app-bg 的最底层装饰，固定铺满视口，不拦截鼠标事件
 * - 不使用 SVG 滤镜（feGaussianBlur 等），云雾用径向渐变实现，避免渲染卡顿
 * - 尊重 prefers-reduced-motion：开启后视差关闭
 */
import { onMounted, onBeforeUnmount } from "vue";

let rafId = 0;
let motionQuery = null;
let enabled = true;

function apply() {
  rafId = 0;
  const y = window.scrollY || window.pageYOffset || 0;
  // 饱和曲线：滚动 0 → 1 逐渐逼近上限，避免长页面位移过大
  const t = 1 - Math.exp(-y / 420);
  document.documentElement.style.setProperty("--parallax", t.toFixed(4));
}

function onScroll() {
  if (!enabled || rafId) return;
  rafId = requestAnimationFrame(apply);
}

function onMotionChange(event) {
  enabled = !event.matches;
  if (!enabled) {
    document.documentElement.style.setProperty("--parallax", "0");
  } else {
    apply();
  }
}

onMounted(() => {
  motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  enabled = !motionQuery.matches;
  apply();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  if (motionQuery.addEventListener) {
    motionQuery.addEventListener("change", onMotionChange);
  }
});

onBeforeUnmount(() => {
  window.removeEventListener("scroll", onScroll);
  window.removeEventListener("resize", onScroll);
  if (motionQuery && motionQuery.removeEventListener) {
    motionQuery.removeEventListener("change", onMotionChange);
  }
  if (rafId) cancelAnimationFrame(rafId);
  document.documentElement.style.removeProperty("--parallax");
});
</script>

<template>
  <div class="scene" aria-hidden="true">
    <!-- 所有渐变定义集中在这里，供各图层引用 -->
    <svg class="scene-defs" width="0" height="0" aria-hidden="true">
      <defs>
        <linearGradient id="scene-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#bcd8ff" />
          <stop offset="0.42" stop-color="#dbe7ff" />
          <stop offset="0.72" stop-color="#ece9ff" />
          <stop offset="1" stop-color="#f6f0ff" />
        </linearGradient>
        <radialGradient id="scene-sun" cx="0.82" cy="0.12" r="0.55">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0.95" />
          <stop offset="0.45" stop-color="#ffffff" stop-opacity="0.35" />
          <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="scene-glow" cx="0.08" cy="0.92" r="0.6">
          <stop offset="0" stop-color="#a78bfa" stop-opacity="0.45" />
          <stop offset="1" stop-color="#a78bfa" stop-opacity="0" />
        </radialGradient>
        <!-- 云朵 / 雾气：径向渐变实现柔边 -->
        <radialGradient id="scene-cloud" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0.95" />
          <stop offset="0.55" stop-color="#ffffff" stop-opacity="0.5" />
          <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="scene-mtn-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#d6defe" />
          <stop offset="1" stop-color="#e9e7ff" />
        </linearGradient>
        <linearGradient id="scene-mtn-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#a9b6fb" />
          <stop offset="1" stop-color="#d5d3fd" />
        </linearGradient>
        <linearGradient id="scene-mtn-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#6f7cf3" />
          <stop offset="1" stop-color="#b9b4fb" />
        </linearGradient>
      </defs>
    </svg>

    <!-- 图层 1：天空（静止） -->
    <div class="layer layer-sky">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">
        <rect width="1600" height="900" fill="url(#scene-sky)" />
        <rect width="1600" height="900" fill="url(#scene-sun)" />
        <rect width="1600" height="900" fill="url(#scene-glow)" />
      </svg>
    </div>

    <!-- 图层 2：云层（视差最小） -->
    <div class="layer layer-clouds">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">
        <g fill="url(#scene-cloud)">
          <ellipse cx="240" cy="150" rx="320" ry="110" opacity="0.95" />
          <ellipse cx="560" cy="110" rx="260" ry="95" opacity="0.8" />
          <ellipse cx="1280" cy="170" rx="360" ry="120" opacity="0.95" />
          <ellipse cx="1010" cy="105" rx="220" ry="85" opacity="0.75" />
          <ellipse cx="140" cy="400" rx="330" ry="110" opacity="0.6" />
          <ellipse cx="1470" cy="380" rx="310" ry="105" opacity="0.6" />
        </g>
      </svg>
    </div>

    <!-- 图层 3：远山 + 山间薄雾 -->
    <div class="layer layer-far">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">
        <path
          d="M0 610 L130 500 L250 575 L390 455 L545 590 L690 485 L850 600 L1000 465 L1170 585 L1310 505 L1470 600 L1600 545 L1600 900 L0 900 Z"
          fill="url(#scene-mtn-far)"
        />
        <g fill="url(#scene-cloud)">
          <ellipse cx="420" cy="610" rx="620" ry="80" opacity="0.85" />
          <ellipse cx="1220" cy="600" rx="620" ry="80" opacity="0.8" />
        </g>
      </svg>
    </div>

    <!-- 图层 4：中山 -->
    <div class="layer layer-mid">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">
        <path
          d="M0 700 L170 585 L320 680 L510 545 L690 705 L890 575 L1090 715 L1290 595 L1470 705 L1600 650 L1600 900 L0 900 Z"
          fill="url(#scene-mtn-mid)"
        />
        <g fill="#ffffff" opacity="0.85">
          <path d="M510 545 L470 590 L495 580 L512 600 L530 578 L552 592 Z" />
          <path d="M890 575 L855 615 L878 606 L893 624 L910 604 L930 616 Z" />
          <path d="M170 585 L140 622 L160 614 L172 630 L186 612 L202 624 Z" />
          <path d="M1290 595 L1258 632 L1278 624 L1292 640 L1306 622 L1322 634 Z" />
        </g>
        <g fill="#4338ca" opacity="0.12">
          <path d="M510 545 L690 705 L580 705 Z" />
          <path d="M890 575 L1090 715 L980 715 Z" />
        </g>
      </svg>
    </div>

    <!-- 图层 5：近山（视差最大） -->
    <div class="layer layer-near">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">
        <path
          d="M0 810 L210 690 L410 790 L630 680 L850 805 L1070 690 L1290 800 L1600 720 L1600 900 L0 900 Z"
          fill="url(#scene-mtn-near)"
        />
        <g fill="#ffffff" opacity="0.9">
          <path d="M630 680 L588 730 L614 718 L634 742 L654 716 L676 732 Z" />
          <path d="M1070 690 L1030 738 L1054 726 L1072 748 L1090 724 L1112 738 Z" />
          <path d="M210 690 L172 736 L196 724 L212 746 L230 722 L250 736 Z" />
        </g>
        <g fill="#4f46e5" opacity="0.16">
          <path d="M630 680 L850 805 L700 805 Z" />
          <path d="M1070 690 L1290 800 L1150 800 Z" />
          <path d="M210 690 L410 790 L290 790 Z" />
        </g>
      </svg>
    </div>
  </div>
</template>

<style scoped>
.scene {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
}

.scene-defs {
  position: absolute;
}

.layer {
  position: absolute;
  inset: 0;
  will-change: transform;
}

.layer svg {
  display: block;
  width: 100%;
  height: 100%;
}

/* 视差：--parallax 由滚动位置驱动（0 → 1 饱和曲线），越近的图层位移越大 */
.layer-clouds {
  transform: translate3d(0, calc(var(--parallax, 0) * 44px), 0);
}

.layer-far {
  transform: translate3d(0, calc(var(--parallax, 0) * 72px), 0);
}

.layer-mid {
  transform: translate3d(0, calc(var(--parallax, 0) * 104px), 0);
}

.layer-near {
  transform: translate3d(0, calc(var(--parallax, 0) * 146px), 0);
}
</style>
