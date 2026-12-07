<script setup>
/**
 * BaseIconButton
 * 圆形图标按钮（删除图片、删除记录、关闭等场景）。
 *
 * Props:
 * - variant: 'danger'（实心红色，用于图片角标等强语义场景）
 *          | 'ghost'（无背景，悬停变红，用于列表项操作）
 *          | 'solid'（白底 + 阴影，用于浮层/工具条）
 * - size: 'sm'（26px）| 'md'（30px）
 * - icon: AppIcon 图标名，默认 'x'
 * - label: 无障碍标签（aria-label / title），默认 '删除'
 * - disabled
 *
 * 用法：
 *   <BaseIconButton
 *     class="absolute top-2 right-2"
 *     variant="danger"
 *     label="移除图片"
 *     @click="removeImage(index)"
 *   />
 */
import AppIcon from "./AppIcon.vue";

defineProps({
  variant: {
    type: String,
    default: "danger",
    validator: (value) => ["danger", "ghost", "solid"].includes(value),
  },
  size: {
    type: String,
    default: "sm",
    validator: (value) => ["sm", "md"].includes(value),
  },
  icon: {
    type: String,
    default: "x",
  },
  label: {
    type: String,
    default: "删除",
  },
  disabled: {
    type: Boolean,
    default: false,
  },
});
</script>

<template>
  <button
    type="button"
    :class="['icon-btn', `icon-btn-${variant}`, `icon-btn-${size}`]"
    :aria-label="label"
    :title="label"
    :disabled="disabled"
  >
    <AppIcon :name="icon" :size="size === 'sm' ? 14 : 16" />
  </button>
</template>

<style scoped>
.icon-btn {
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 9999px;
  cursor: pointer;
  user-select: none;
  transition:
    transform 0.18s cubic-bezier(0.22, 1, 0.36, 1),
    background-color 0.18s ease,
    color 0.18s ease,
    box-shadow 0.18s ease,
    opacity 0.18s ease;
}

.icon-btn:active:not(:disabled) {
  transform: scale(0.92);
}

.icon-btn:focus-visible {
  outline: 2px solid var(--brand-500);
  outline-offset: 2px;
}

.icon-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.icon-btn-sm {
  width: 26px;
  height: 26px;
}

.icon-btn-md {
  width: 30px;
  height: 30px;
}

/* 实心红色：图片角标上的删除 */
.icon-btn-danger {
  color: #fff;
  background: linear-gradient(135deg, #fb7185, #ef4444);
  box-shadow:
    0 6px 12px -6px rgba(239, 68, 68, 0.85),
    inset 0 0 0 1px rgba(255, 255, 255, 0.22);
}

.icon-btn-danger:hover:not(:disabled) {
  transform: scale(1.1);
  background: linear-gradient(135deg, #f43f5e, #dc2626);
  box-shadow:
    0 10px 18px -8px rgba(220, 38, 38, 0.9),
    inset 0 0 0 1px rgba(255, 255, 255, 0.28);
}

/* 幽灵态：列表项里的删除，悬停才变红 */
.icon-btn-ghost {
  color: #94a3b8;
  background: transparent;
}

.icon-btn-ghost:hover:not(:disabled) {
  color: #dc2626;
  background: #fef2f2;
  transform: scale(1.06);
}

/* 白底 + 阴影：浮层 / 工具条 */
.icon-btn-solid {
  color: #475569;
  background: #fff;
  box-shadow: var(--shadow-sm);
}

.icon-btn-solid:hover:not(:disabled) {
  color: #1e293b;
  background: #f8fafc;
  box-shadow: var(--shadow-md);
  transform: scale(1.06);
}
</style>
