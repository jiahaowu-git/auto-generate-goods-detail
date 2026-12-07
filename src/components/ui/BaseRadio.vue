<script setup>
/**
 * BaseRadio
 * 通用单选组件（基于原生 <input type="radio">，v-model 友好）。
 *
 * 视觉：卡片式选项，选中态使用品牌渐变描边 + 实心圆点。
 * 整体布局与 BaseInput 对齐：label 在上，控件在中，helper slot 在下。
 *
 * Props:
 * - modelValue: 当前选中的 value（v-model 双向绑定）。
 * - options: 选项列表，项形如 { value, label, disabled? }。
 * - name: 表单分组名（同一组 name 内互斥）。
 * - label: 控件顶部说明。
 *
 * 插槽：
 * - #helper：控件底部的灰色提示文本。
 */
import { computed } from "vue";

const props = defineProps({
  modelValue: {
    type: [String, Number, Boolean],
    default: "",
  },
  options: {
    type: Array,
    required: true,
    validator: (list) =>
      Array.isArray(list) && list.every((o) => "value" in o && "label" in o),
  },
  name: {
    type: String,
    default: "base-radio",
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  label: {
    type: String,
    default: "",
  },
});

const emit = defineEmits(["update:modelValue", "change"]);

const currentValue = computed(() => props.modelValue);

function selectValue(value) {
  if (props.disabled) return;
  if (currentValue.value === value) return;
  emit("update:modelValue", value);
  emit("change", value);
}
</script>

<template>
  <div class="w-full">
    <label v-if="label" class="field-label">{{ label }}</label>
    <div class="flex flex-wrap gap-3">
      <label
        v-for="option in options"
        :key="option.value"
        :class="[
          'radio-card',
          currentValue === option.value ? 'radio-card-active' : '',
          option.disabled || disabled ? 'radio-card-disabled' : '',
        ]"
        @click.prevent="selectValue(option.value)"
      >
        <input
          type="radio"
          class="sr-only"
          :name="name"
          :value="option.value"
          :checked="currentValue === option.value"
          :disabled="option.disabled || disabled"
          @change="selectValue(option.value)"
        />
        <span
          :class="[
            'radio-dot',
            currentValue === option.value ? 'radio-dot-active' : '',
          ]"
        >
          <span v-if="currentValue === option.value" class="radio-dot-inner" />
        </span>
        <span class="text-sm font-semibold">{{ option.label }}</span>
      </label>
    </div>
    <slot name="helper" />
  </div>
</template>

<style scoped>
.radio-card {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  border-radius: var(--r-md);
  background: #fff;
  color: var(--ink-700);
  box-shadow: inset 0 0 0 1px var(--ink-200), var(--shadow-xs);
  cursor: pointer;
  user-select: none;
  transition:
    box-shadow 0.18s ease,
    background-color 0.18s ease,
    color 0.18s ease,
    transform 0.18s ease;
}

.radio-card:hover {
  box-shadow: inset 0 0 0 1.5px var(--brand-300), var(--shadow-xs);
}

.radio-card-active {
  color: var(--brand-700);
  background: linear-gradient(180deg, #fff, var(--brand-50));
  box-shadow:
    inset 0 0 0 1.5px var(--brand-500),
    0 8px 18px -12px rgba(79, 70, 229, 0.7);
}

.radio-card-disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.radio-dot {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  border-radius: 9999px;
  box-shadow: inset 0 0 0 1.5px var(--ink-300);
  transition: box-shadow 0.18s ease;
}

.radio-dot-active {
  box-shadow: inset 0 0 0 5px var(--brand-600);
}

.radio-dot-inner {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background: #fff;
}
</style>
