<script setup>
/**
 * SceneBackground
 * 全局场景背景：天空渐变 + 柔光 + 云层 + 三层山峦（纯 SVG，离线可用）。
 *
 * 作为 .app-bg 的最底层装饰，固定铺满视口，不拦截鼠标事件。
 */
</script>

<template>
  <div class="scene" aria-hidden="true">
    <svg
      class="scene-svg"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMax slice"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <!-- 天空 -->
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#bcd8ff" />
          <stop offset="0.42" stop-color="#dbe7ff" />
          <stop offset="0.72" stop-color="#ece9ff" />
          <stop offset="1" stop-color="#f6f0ff" />
        </linearGradient>

        <!-- 右上角柔光 -->
        <radialGradient id="sun" cx="0.82" cy="0.12" r="0.55">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0.95" />
          <stop offset="0.45" stop-color="#ffffff" stop-opacity="0.35" />
          <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
        </radialGradient>

        <!-- 左下角紫色辉光 -->
        <radialGradient id="glow" cx="0.08" cy="0.92" r="0.6">
          <stop offset="0" stop-color="#a78bfa" stop-opacity="0.45" />
          <stop offset="1" stop-color="#a78bfa" stop-opacity="0" />
        </radialGradient>

        <!-- 山体渐变：远 → 近 -->
        <linearGradient id="mtnFar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#d6defe" />
          <stop offset="1" stop-color="#e9e7ff" />
        </linearGradient>
        <linearGradient id="mtnMid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#a9b6fb" />
          <stop offset="1" stop-color="#d5d3fd" />
        </linearGradient>
        <linearGradient id="mtnNear" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#6f7cf3" />
          <stop offset="1" stop-color="#b9b4fb" />
        </linearGradient>

        <!-- 云朵 / 雾气：径向渐变实现柔边（不使用滤镜，避免全屏重绘开销） -->
        <radialGradient id="cloud" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0.95" />
          <stop offset="0.55" stop-color="#ffffff" stop-opacity="0.5" />
          <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
        </radialGradient>
      </defs>

      <rect width="1600" height="900" fill="url(#sky)" />
      <rect width="1600" height="900" fill="url(#sun)" />
      <rect width="1600" height="900" fill="url(#glow)" />

      <!-- 云层（远） -->
      <g fill="url(#cloud)">
        <ellipse cx="240" cy="150" rx="320" ry="110" opacity="0.95" />
        <ellipse cx="560" cy="110" rx="260" ry="95" opacity="0.8" />
        <ellipse cx="1280" cy="170" rx="360" ry="120" opacity="0.95" />
        <ellipse cx="1010" cy="105" rx="220" ry="85" opacity="0.75" />
        <ellipse cx="140" cy="400" rx="330" ry="110" opacity="0.6" />
        <ellipse cx="1470" cy="380" rx="310" ry="105" opacity="0.6" />
      </g>

      <!-- 远山 -->
      <path
        d="M0 610 L130 500 L250 575 L390 455 L545 590 L690 485 L850 600 L1000 465 L1170 585 L1310 505 L1470 600 L1600 545 L1600 900 L0 900 Z"
        fill="url(#mtnFar)"
      />

      <!-- 山间薄雾 -->
      <g fill="url(#cloud)">
        <ellipse cx="420" cy="610" rx="620" ry="80" opacity="0.85" />
        <ellipse cx="1220" cy="600" rx="620" ry="80" opacity="0.8" />
      </g>

      <!-- 中山 -->
      <path
        d="M0 700 L170 585 L320 680 L510 545 L690 705 L890 575 L1090 715 L1290 595 L1470 705 L1600 650 L1600 900 L0 900 Z"
        fill="url(#mtnMid)"
      />
      <!-- 中山雪顶 -->
      <g fill="#ffffff" opacity="0.85">
        <path d="M510 545 L470 590 L495 580 L512 600 L530 578 L552 592 Z" />
        <path d="M890 575 L855 615 L878 606 L893 624 L910 604 L930 616 Z" />
        <path d="M170 585 L140 622 L160 614 L172 630 L186 612 L202 624 Z" />
        <path d="M1290 595 L1258 632 L1278 624 L1292 640 L1306 622 L1322 634 Z" />
      </g>

      <!-- 近山 -->
      <path
        d="M0 810 L210 690 L410 790 L630 680 L850 805 L1070 690 L1290 800 L1600 720 L1600 900 L0 900 Z"
        fill="url(#mtnNear)"
      />
      <!-- 近山雪顶 -->
      <g fill="#ffffff" opacity="0.9">
        <path d="M630 680 L588 730 L614 718 L634 742 L654 716 L676 732 Z" />
        <path d="M1070 690 L1030 738 L1054 726 L1072 748 L1090 724 L1112 738 Z" />
        <path d="M210 690 L172 736 L196 724 L212 746 L230 722 L250 736 Z" />
      </g>

      <!-- 山体暗面：给近山/中山增加体积感 -->
      <g fill="#4f46e5" opacity="0.16">
        <path d="M630 680 L850 805 L700 805 Z" />
        <path d="M1070 690 L1290 800 L1150 800 Z" />
        <path d="M210 690 L410 790 L290 790 Z" />
      </g>
      <g fill="#4338ca" opacity="0.12">
        <path d="M510 545 L690 705 L580 705 Z" />
        <path d="M890 575 L1090 715 L980 715 Z" />
      </g>
    </svg>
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

.scene-svg {
  width: 100%;
  height: 100%;
  display: block;
}
</style>
