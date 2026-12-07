<script setup>
import { ref, computed } from "vue";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  modelValue: {
    type: [String, Number],
    default: "",
  },
  type: {
    type: String,
    default: "text",
  },
  placeholder: {
    type: String,
    default: "",
  },
  label: {
    type: String,
    default: "",
  },
  icon: {
    type: String,
    default: "",
  },
  error: {
    type: String,
    default: "",
  },
  disabled: {
    type: Boolean,
    default: false,
  },
});

defineEmits(["update:modelValue"]);

// 密码可见性：仅 type === "password" 时使用
const isPasswordVisible = ref(false);

// 实际渲染的 input type：password 模式下在 password/text 之间切换，其他 type 原样
const actualType = computed(() => {
  if (props.type !== "password") return props.type;
  return isPasswordVisible.value ? "text" : "password";
});

const supportsPasswordToggle = computed(() => props.type === "password");

function togglePasswordVisibility() {
  isPasswordVisible.value = !isPasswordVisible.value;
}
</script>

<template>
  <div class="w-full">
    <label v-if="label" class="field-label">
      <AppIcon v-if="icon" :name="icon" :size="16" />{{ label }}
    </label>
    <div class="relative">
      <input
        :type="actualType"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="disabled"
        @input="$emit('update:modelValue', $event.target.value)"
        :class="[
          'control',
          { 'control-error': error },
          supportsPasswordToggle ? 'pr-11' : '',
        ]"
      />
      <button
        v-if="supportsPasswordToggle"
        type="button"
        @click="togglePasswordVisibility"
        tabindex="-1"
        :aria-label="isPasswordVisible ? '隐藏密码' : '显示密码'"
        class="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-0 p-0 cursor-pointer text-slate-400 hover:text-slate-600 leading-none"
      >
        <AppIcon :name="isPasswordVisible ? 'eye-off' : 'eye'" :size="18" />
      </button>
    </div>
    <p v-if="error" class="mt-1.5 text-xs text-red-600">{{ error }}</p>
    <slot name="helper" />
  </div>
</template>
