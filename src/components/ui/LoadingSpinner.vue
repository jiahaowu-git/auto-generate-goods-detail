<script setup>
defineProps({
  size: {
    type: String,
    default: "md",
    validator: (value) => ["sm", "md", "lg"].includes(value),
  },
  color: {
    type: String,
    default: "indigo",
  },
});
</script>

<template>
  <svg
    :class="[
      'animate-spin',
      {
        'w-4 h-4': size === 'sm',
        'w-7 h-7': size === 'md',
        'w-11 h-11': size === 'lg',
        'text-indigo-600': color === 'indigo',
        'text-white': color === 'white',
      },
    ]"
    fill="none"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <circle
      class="opacity-20"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      stroke-width="3"
    />
    <path
      class="opacity-90"
      stroke="currentColor"
      stroke-width="3"
      stroke-linecap="round"
      d="M12 2a10 10 0 0 1 10 10"
    />
  </svg>
</template>
