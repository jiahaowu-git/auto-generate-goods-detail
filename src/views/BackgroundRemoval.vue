<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useSettingsStore, useHistoryStore } from "../stores/settings";
import { uploadFile, submitTask } from "../services/runninghub";
import { checkQueueAvailability } from "../services/queue";
import { useAlertModal } from "../composables/useAlertModal";
import { useFileDrop } from "../composables/useFileDrop";
import RegenerateNotice from "../components/RegenerateNotice.vue";
import {
  consumeRegenerateDraft,
  createPlaceholderFiles,
} from "../composables/useRegenerateDraft";
import LoadingOverlay from "../components/LoadingOverlay.vue";
import ConfirmModal from "../components/ConfirmModal.vue";
import AppIcon from "../components/ui/AppIcon.vue";
import BaseButton from "../components/ui/BaseButton.vue";
import BaseIconButton from "../components/ui/BaseIconButton.vue";

const settingsStore = useSettingsStore();
const historyStore = useHistoryStore();
const router = useRouter();

const formData = ref({
  text: "",
});

const imageFile = ref(null);
const imageUrl = ref("");
const isUploading = ref(false);
const isRunning = ref(false);
const statusMessage = ref("");
const taskId = ref("");
const isGlobalLoading = ref(false);
const loadingMessage = ref("");
const showQueueWarningModal = ref(false);
const queueWarningMessage = ref("");

const { showAlertModal, alertTitle, alertMessage, showAlert, closeAlert } =
  useAlertModal();

const hasApiKey = computed(() => !!settingsStore.apiKey);
const hasWorkflowId = computed(
  () => !!settingsStore.backgroundRemovalWorkflowId,
);

const canStartGeneration = computed(() => {
  return (
    hasApiKey.value &&
    hasWorkflowId.value &&
    !!imageFile.value &&
    formData.value.text.trim().length > 0
  );
});

async function handleFiles(files) {
  if (!hasApiKey.value) {
    showAlert("无法上传", "请先在设置页面配置 API Key。");
    return;
  }

  if (files.length === 0) return;

  // 一次只允许 1 张
  if (files.length > 1) {
    showAlert("超出限制", "背景移除每次只支持上传 1 张图片。");
    return;
  }

  isGlobalLoading.value = true;
  loadingMessage.value = "正在上传图片，请稍候...";

  try {
    loadingMessage.value = "正在上传图片...";
    const cloudUrl = await uploadFile(files[0], settingsStore.apiKey);
    imageFile.value = files[0];
    imageUrl.value = cloudUrl;
    loadingMessage.value = "图片上传完成！";
  } catch (error) {
    showAlert("上传失败", `上传失败：${error.message}`);
  } finally {
    setTimeout(() => {
      isGlobalLoading.value = false;
      loadingMessage.value = "";
    }, 500);
  }
}

function removeImage() {
  imageFile.value = null;
  imageUrl.value = "";
}

function buildNodeInfoList() {
  return [
    {
      nodeId: "3",
      fieldName: "url",
      fieldValue: imageUrl.value,
    },
    {
      nodeId: "10",
      fieldName: "value",
      fieldValue: formData.value.text,
    },
  ];
}

async function startGeneration() {
  if (!hasApiKey.value) {
    showAlert("无法提交", "请先在设置页面配置 API Key。");
    return;
  }

  if (!hasWorkflowId.value) {
    showAlert("无法提交", "请先在设置页面配置移除背景 Workflow ID。");
    return;
  }

  if (!imageFile.value) {
    showAlert("无法提交", "请上传一张需要移除背景的图片。");
    return;
  }

  if (!formData.value.text.trim()) {
    showAlert("无法提交", "请输入提示词。");
    return;
  }

  isRunning.value = true;
  statusMessage.value = "准备开始...";

  try {
    statusMessage.value = "正在检查队列状态...";
    const queue = await checkQueueAvailability(settingsStore.apiKey);

    if (!queue.canSubmit) {
      queueWarningMessage.value = queue.message;
      showQueueWarningModal.value = true;
      isRunning.value = false;
      return;
    }

    statusMessage.value = "正在构建工作流...";
    const nodeInfoList = buildNodeInfoList();

    statusMessage.value = "正在提交任务...";
    taskId.value = await submitTask(
      nodeInfoList,
      settingsStore.backgroundRemovalWorkflowId,
      settingsStore.apiKey,
    );

    // 必须 await：addHistory 是异步写入 IndexedDB，
    // 若不等待就跳转，HistoryDetailView 的 ensureLoaded() 会读到不含新任务的列表
    await historyStore.addHistory(
      taskId.value,
      {
        prompt: formData.value.text,
        editContent: "",
        image_count: imageUrl.value ? 1 : 0,
      },
      imageUrl.value ? [imageUrl.value] : [],
      "background-removal",
    );

    router.push(`/history/${taskId.value}`);
  } catch (error) {
    statusMessage.value = `错误: ${error.message}`;
    isRunning.value = false;
  }
}

function handleCloseQueueWarning() {
  showQueueWarningModal.value = false;
  queueWarningMessage.value = "";
  statusMessage.value = "";
}
/* ---------------- 「再次生成」回填（纯展示 + 表单初值） ---------------- */

const restoreMessage = ref("");

onMounted(() => {
  const draft = consumeRegenerateDraft("background-removal");
  if (!draft) return;

  formData.value.text = draft.prompt || "";

  const url = Array.isArray(draft.imageUrls) ? draft.imageUrls[0] : "";
  if (url) {
    imageUrl.value = url;
    imageFile.value = createPlaceholderFiles([url])[0];
  }

  restoreMessage.value =
    "已从历史记录恢复上次输入（原图 + 主体关键词），可修改后重新生成";
});
/* ---------------- 上传：选择文件与拖拽共用同一套逻辑 ---------------- */

function handleFileSelect(event) {
  const files = Array.from(event.target.files || []);
  // 清空以便重复选择同一个文件时仍能触发 change
  event.target.value = "";
  handleFiles(files);
}

const {
  isDragging,
  handleDragEnter,
  handleDragOver,
  handleDragLeave,
  handleDrop,
} = useFileDrop(handleFiles, (message) => showAlert("无法上传", message));
</script>

<template>
  <div>

    <main class="page-narrow">
      <div class="page-head">
        <div>
          <h1 class="page-title">移除背景</h1>
          <p class="page-sub">
            上传 1 张图片并填写主体关键词，AI 将自动抠出主体并移除背景
          </p>
        </div>
        <span class="badge badge-brand">
          <AppIcon name="eraser" :size="14" />智能抠图
        </span>
      </div>

      <RegenerateNotice
        :message="restoreMessage"
        @close="restoreMessage = ''"
      />

      <div v-if="!hasApiKey || !hasWorkflowId" class="notice notice-warn mb-6">
        <AppIcon name="alert-triangle" :size="18" />
        <p>
          请先在
          <router-link
            to="/settings"
            class="font-semibold underline underline-offset-2"
            >设置页面</router-link
          >
          <span v-if="!hasApiKey">配置您的 API Key</span>
          <span v-if="!hasApiKey && !hasWorkflowId"> 和 </span>
          <span v-if="!hasWorkflowId">配置移除背景 Workflow ID</span>
        </p>
      </div>

      <section class="surface surface-pad">
        <div class="space-y-7">
          <!-- 原图 -->
          <div>
            <div class="flex items-center justify-between mb-2">
              <label class="field-label mb-0">
                图片（仅 1 张）
                <span class="text-red-500">*</span>
              </label>
              <span class="text-xs font-medium text-slate-400">
                {{ imageFile ? 1 : 0 }} / 1
              </span>
            </div>

            <div
              v-if="!imageFile"
              class="dropzone"
              :class="{ 'dropzone-dragging': isDragging }"
              @dragenter.prevent="handleDragEnter"
              @dragover.prevent="handleDragOver"
              @dragleave.prevent="handleDragLeave"
              @drop.prevent="handleDrop"
            >
              <input
                type="file"
                accept="image/*"
                @change="handleFileSelect"
                class="hidden"
                id="bg-removal-upload"
              />
              <label
                for="bg-removal-upload"
                class="cursor-pointer w-full flex flex-col items-center gap-3"
              >
                <span class="dropzone-icon">
                  <AppIcon name="image-plus" :size="24" />
                </span>
                <span class="dropzone-title"
                  >点击上传图片</span
                >
                <span class="dropzone-hint">
                  支持 JPG、PNG 格式，仅可上传 1 张，可点击选择或直接拖拽
                </span>
              </label>
            </div>

            <div v-if="imageUrl" class="mt-2">
              <div
                class="group relative inline-block overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
              >
                <img
                  :src="imageUrl"
                  class="max-w-md max-h-64 object-contain transition-transform duration-300 group-hover:scale-105"
                />
                <span
                  class="absolute top-2 left-2 px-2 py-0.5 bg-slate-900/70 text-white text-[11px] font-semibold rounded-md backdrop-blur-sm"
                >
                  节点 3 · 原图
                </span>
                <BaseIconButton
                  class="absolute top-2 right-2"
                  variant="danger"
                  size="sm"
                  label="移除图片"
                  @click="removeImage"
                />
              </div>
            </div>
          </div>

          <!-- 主体/产品 -->
          <div>
            <label class="field-label">
              <AppIcon name="target" :size="16" />
              主体/产品 (请输入英文) <span class="text-red-500">*</span>
            </label>
            <textarea
              v-model="formData.text"
              rows="4"
              placeholder="示例：human"
              class="control"
            ></textarea>
          </div>

          <div class="pt-2 flex justify-center">
            <BaseButton
              v-if="!isRunning"
              type="button"
              @click="startGeneration"
              :disabled="!canStartGeneration"
              variant="primary"
              size="lg"
              class="min-w-56"
            >
              <AppIcon name="rocket" :size="18" />开始生成
            </BaseButton>
            <BaseButton
              v-else
              type="button"
              disabled
              variant="primary"
              size="lg"
              class="min-w-56"
            >
              <AppIcon name="loader" :size="18" class="animate-spin" />处理中...
            </BaseButton>
          </div>
        </div>
      </section>

      <section v-if="isRunning || statusMessage" class="surface surface-pad mt-6">
        <h2 class="surface-title">
          <AppIcon name="activity" :size="18" class="text-indigo-600" />任务状态
        </h2>
        <div class="flex items-center gap-3">
          <AppIcon
            v-if="isRunning"
            name="loader"
            :size="20"
            class="animate-spin text-indigo-600"
          />
          <p
            :class="[
              'text-sm font-medium',
              statusMessage.includes('错误') || statusMessage.includes('失败')
                ? 'text-red-600'
                : 'text-slate-600',
            ]"
          >
            {{ statusMessage }}
          </p>
        </div>
        <div
          v-if="taskId"
          class="mt-3 flex items-center gap-2 text-xs text-slate-400"
        >
          <AppIcon name="hash" :size="14" />任务 ID：{{ taskId }}
        </div>
      </section>
    </main>

    <LoadingOverlay :show="isGlobalLoading" :message="loadingMessage" />
    <ConfirmModal
      :show="showQueueWarningModal"
      title="队列拥挤提示"
      :message="queueWarningMessage"
      confirmText="我知道了"
      :showCancel="false"
      @confirm="handleCloseQueueWarning"
    />

    <ConfirmModal
      :show="showAlertModal"
      :title="alertTitle"
      :message="alertMessage"
      confirmText="我知道了"
      :showCancel="false"
      @confirm="closeAlert"
      @cancel="closeAlert"
    />
  </div>
</template>
