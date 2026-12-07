<script setup>
/**
 * AppLogo
 * 品牌标识：渐变圆角方块 + 星光（AI）+ 内容条（详情页）。
 *
 * Props:
 * - size: 标识边长（px），默认 36
 */
defineProps({
  size: {
    type: [Number, String],
    default: 36,
  },
});
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    class="shrink-0"
    role="img"
    aria-label="自动生成产品详情页"
  >
    <defs>
      <linearGradient id="app-logo-bg" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#4f46e5" />
        <stop offset="0.55" stop-color="#6d4bf0" />
        <stop offset="1" stop-color="#9333ea" />
      </linearGradient>
      <radialGradient id="app-logo-glow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(11 8) rotate(52) scale(26)">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.42" />
        <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
      </radialGradient>
    </defs>

    <rect width="40" height="40" rx="12" fill="url(#app-logo-bg)" />
    <rect width="40" height="40" rx="12" fill="url(#app-logo-glow)" />

    <!-- 星光：代表 AI 生成 -->
    <path
      d="M20 7.2c.44 0 .82.28.95.7l1.02 3.3a2.6 2.6 0 0 0 1.76 1.76l3.3 1.02a1 1 0 0 1 0 1.9l-3.3 1.02a2.6 2.6 0 0 0-1.76 1.76l-1.02 3.3a1 1 0 0 1-1.9 0l-1.02-3.3a2.6 2.6 0 0 0-1.76-1.76l-3.3-1.02a1 1 0 0 1 0-1.9l3.3-1.02a2.6 2.6 0 0 0 1.76-1.76l1.02-3.3c.13-.42.51-.7.95-.7Z"
      fill="#ffffff"
    />

    <!-- 内容条：代表详情页版块 -->
    <rect x="11" y="24.5" width="18" height="3" rx="1.5" fill="#ffffff" fill-opacity="0.95" />
    <rect x="11" y="29.5" width="11" height="3" rx="1.5" fill="#ffffff" fill-opacity="0.6" />
  </svg>
</template>
