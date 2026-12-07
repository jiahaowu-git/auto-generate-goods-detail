<script setup>
import BaseModal from "./ui/BaseModal.vue";
import LoadingSpinner from "./ui/LoadingSpinner.vue";

defineProps({
  show: {
    type: Boolean,
    default: false,
  },
  message: {
    type: String,
    default: "加载中...",
  },
});
</script>

<template>
  <BaseModal :open="show" title="" size="sm" @close="() => {}">
    <div class="flex flex-col items-center py-6">
      <div
        class="grid place-items-center w-16 h-16 rounded-2xl bg-indigo-50 ring-1 ring-indigo-100"
      >
        <LoadingSpinner size="md" />
      </div>
      <p class="mt-4 text-sm font-medium text-slate-600 text-center">
        {{ message }}
      </p>
    </div>
  </BaseModal>
</template>
