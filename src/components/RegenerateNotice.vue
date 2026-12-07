<script setup>
/**
 * RegenerateNotice
 * 「再次生成」回填提示条：告知用户表单与图片已从历史记录恢复，可修改后重新生成。
 *
 * Props:
 * - message: 提示文案，为空时不渲染
 *
 * 事件：
 * - close: 用户点击关闭
 */
import AppIcon from "./ui/AppIcon.vue";
import BaseIconButton from "./ui/BaseIconButton.vue";

defineProps({
  message: {
    type: String,
    default: "",
  },
});

defineEmits(["close"]);
</script>

<template>
  <div v-if="message" class="notice notice-info mb-6">
    <AppIcon name="history" :size="18" />
    <p class="flex-1">{{ message }}</p>
    <BaseIconButton
      variant="ghost"
      size="sm"
      label="关闭提示"
      @click="$emit('close')"
    />
  </div>
</template>
