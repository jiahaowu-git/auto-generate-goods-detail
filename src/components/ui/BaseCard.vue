<script setup>
defineProps({
  padding: {
    type: String,
    default: "md",
    validator: (value) => ["sm", "md", "lg", "none"].includes(value),
  },
  hoverable: {
    type: Boolean,
    default: false,
  },
});
</script>

<template>
  <div
    :class="[
      'surface',
      {
        'p-4': padding === 'sm',
        'p-6': padding === 'md',
        'p-8': padding === 'lg',
        'surface-hover': hoverable,
      },
    ]"
  >
    <slot />
  </div>
</template>

<style scoped>
.surface-hover {
  cursor: pointer;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    border-color 0.2s ease;
}

.surface-hover:hover {
  transform: translateY(-2px);
  border-color: rgba(165, 180, 252, 0.9);
  box-shadow: var(--shadow-lg);
}
</style>
