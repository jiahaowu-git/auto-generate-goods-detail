<script setup>
import {
  Dialog,
  DialogPanel,
  DialogTitle,
  TransitionRoot,
  TransitionChild,
} from "@headlessui/vue";
import AppIcon from "./AppIcon.vue";

defineProps({
  open: {
    type: Boolean,
    required: true,
  },
  title: {
    type: String,
    default: "",
  },
  size: {
    type: String,
    default: "md",
    validator: (value) => ["sm", "md", "lg", "xl"].includes(value),
  },
});

defineEmits(["close"]);
</script>

<template>
  <TransitionRoot :show="open" as="template">
    <Dialog as="div" class="relative z-50" @close="$emit('close')">
      <TransitionChild
        as="template"
        enter="ease-out duration-300"
        enter-from="opacity-0"
        enter-to="opacity-100"
        leave="ease-in duration-200"
        leave-from="opacity-100"
        leave-to="opacity-0"
      >
        <div
          class="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
        />
      </TransitionChild>

      <div class="fixed inset-0 overflow-y-auto">
        <div class="flex min-h-full items-center justify-center p-4">
          <TransitionChild
            as="template"
            enter="ease-out duration-300"
            enter-from="opacity-0 translate-y-3 scale-95"
            enter-to="opacity-100 translate-y-0 scale-100"
            leave="ease-in duration-200"
            leave-from="opacity-100 translate-y-0 scale-100"
            leave-to="opacity-0 translate-y-3 scale-95"
          >
            <DialogPanel
              :class="[
                'w-full transform overflow-hidden rounded-2xl bg-white shadow-2xl transition-all',
                'ring-1 ring-slate-900/5',
                {
                  'max-w-sm': size === 'sm',
                  'max-w-md': size === 'md',
                  'max-w-lg': size === 'lg',
                  'max-w-xl': size === 'xl',
                },
              ]"
            >
              <div
                v-if="title"
                class="flex items-center justify-between gap-3 border-b border-slate-100 px-6 py-4"
              >
                <DialogTitle
                  as="h3"
                  class="flex items-center gap-2 text-base font-semibold text-slate-900"
                >
                  <span
                    class="grid place-items-center w-7 h-7 rounded-lg text-indigo-600 bg-indigo-50"
                  >
                    <AppIcon name="info" :size="16" />
                  </span>
                  {{ title }}
                </DialogTitle>
                <button
                  type="button"
                  @click="$emit('close')"
                  aria-label="关闭"
                  class="grid place-items-center w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <AppIcon name="x" :size="18" />
                </button>
              </div>
              <div :class="title ? 'px-6 py-5' : 'p-6'">
                <slot />
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </div>
    </Dialog>
  </TransitionRoot>
</template>
