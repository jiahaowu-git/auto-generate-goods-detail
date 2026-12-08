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
const { showAlertModal, alertTitle, alertMessage, showAlert, closeAlert } =
  useAlertModal();

const formData = ref({
  prompt: "",
  imageRatio: "3:4",
});

const imageFiles = ref([]);
const imageUrls = ref([]);
const isUploading = ref(false);
const isRunning = ref(false);
const statusMessage = ref("");
const taskId = ref("");
const isGlobalLoading = ref(false);
const loadingMessage = ref("");
const showQueueWarningModal = ref(false);
const queueWarningMessage = ref("");

const hasApiKey = computed(() => !!settingsStore.apiKey);
const hasWorkflowId = computed(
  () => !!settingsStore.singleImageGenerateWorkflowId,
);

const imageRatioOptions = [
  { label: "1:1 (方形)", value: "1:1" },
  { label: "3:4", value: "3:4" },
  { label: "4:3", value: "4:3" },
  { label: "9:16 (竖版)", value: "9:16" },
  { label: "16:9 (横版)", value: "16:9" },
  { label: "2:3", value: "2:3" },
  { label: "3:2", value: "3:2" },
];

// 图片上传节点ID映射，依次为：5、6、11、12、13、14
const imageNodeIds = ["5", "6", "11", "12", "13", "14"];
const maxImageCount = 6;

const canStartGeneration = computed(() => {
  return (
    hasApiKey.value &&
    hasWorkflowId.value &&
    imageFiles.value.length >= 1 &&
    formData.value.prompt.trim()
  );
});

async function handleFiles(files) {
  if (!hasApiKey.value) {
    showAlert("无法上传", "请先在设置页面配置 API Key。");
    return;
  }

  if (files.length === 0) return;

  if (imageFiles.value.length + files.length > maxImageCount) {
    showAlert("超出限制", `最多只能上传 ${maxImageCount} 张图片。`);
    return;
  }

  isGlobalLoading.value = true;

  try {
    for (let i = 0; i < files.length; i++) {
      const currentIndex = imageFiles.value.length + i + 1;
      loadingMessage.value = `正在上传第 ${currentIndex}/${maxImageCount} 张图片...`;
      const cloudUrl = await uploadFile(files[i], settingsStore.apiKey);
      imageFiles.value.push(files[i]);
      imageUrls.value.push(cloudUrl);
    }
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

function removeImage(index) {
  imageFiles.value.splice(index, 1);
  imageUrls.value.splice(index, 1);
}

function buildSingleImageNodeInfoList() {
  const nodeInfoList = [];

  // 比例选择器 - nodeId: "2"
  nodeInfoList.push({
    nodeId: "2",
    fieldName: "value",
    fieldValue: formData.value.imageRatio,
  });

  // 用户提示词 - nodeId: "3"
  nodeInfoList.push({
    nodeId: "3",
    fieldName: "value",
    fieldValue: formData.value.prompt,
  });

  // 图片上传 - nodeIds: 5, 6, 11, 12, 13, 14
  // 按实际上传数量生成节点：上传 N 张图 → nodeInfoList 仅有 N 个图片节点
  // 未上传的 nodeId 不放入 nodeInfoList，由后端使用工作流模板中的默认值
  imageUrls.value.forEach((url, index) => {
    if (index < imageNodeIds.length) {
      nodeInfoList.push({
        nodeId: imageNodeIds[index],
        fieldName: "url",
        fieldValue: url,
      });
    }
  });

  return nodeInfoList;
}

async function startGeneration() {
  if (!hasApiKey.value) {
    showAlert("无法提交", "请先在设置页面配置 API Key。");
    return;
  }

  if (!hasWorkflowId.value) {
    showAlert("无法提交", "请先在设置页面配置单图生成 Workflow ID。");
    return;
  }

  if (imageFiles.value.length === 0) {
    showAlert("无法提交", "请至少上传一张图片。");
    return;
  }

  if (!formData.value.prompt.trim()) {
    showAlert("无法提交", "请输入用户提示词。");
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
    const nodeInfoList = buildSingleImageNodeInfoList();

    statusMessage.value = "正在提交任务...";
    taskId.value = await submitTask(
      nodeInfoList,
      settingsStore.singleImageGenerateWorkflowId,
      settingsStore.apiKey,
    );

    // 必须 await：addHistory 是异步写入 IndexedDB，
    // 若不等待就跳转，HistoryDetailView 的 ensureLoaded() 会读到不含新任务的列表
    await historyStore.addHistory(
      taskId.value,
      {
        prompt: formData.value.prompt,
        image_ratio: formData.value.imageRatio,
        image_count: imageUrls.value.length,
      },
      imageUrls.value,
      "single-image-generate",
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
  const draft = consumeRegenerateDraft("single-image-generate");
  if (!draft) return;

  formData.value.prompt = draft.prompt || "";
  if (imageRatioOptions.some((option) => option.value === draft.image_ratio)) {
    formData.value.imageRatio = draft.image_ratio;
  }

  const urls = Array.isArray(draft.imageUrls) ? draft.imageUrls : [];
  imageUrls.value = [...urls];
  imageFiles.value = createPlaceholderFiles(urls);

  restoreMessage.value = `已从历史记录恢复上次输入（${urls.length} 张参考图），可修改后重新生成`;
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
          <h1 class="page-title">单图生成</h1>
          <p class="page-sub">
            上传 1-6 张参考图并描述你想要的画面，AI 将生成单张图片
          </p>
        </div>
        <span class="badge badge-brand">
          <AppIcon name="sparkles" :size="14" />AI 生图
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
          <span v-if="!hasWorkflowId">配置单图生成 Workflow ID</span>
        </p>
      </div>

      <section class="surface surface-pad">
        <div class="space-y-7">
          <!-- 参考图片 -->
          <div>
            <div class="flex items-center justify-between mb-2">
              <label class="field-label mb-0">
                参考图片（1-{{ maxImageCount }} 张）
                <span class="text-red-500">*</span>
              </label>
              <span class="text-xs font-medium text-slate-400">
                {{ imageFiles.length }} / {{ maxImageCount }}
              </span>
            </div>

            <div
              :class="[
                'dropzone',
                isDragging ? 'dropzone-dragging' : '',
                imageFiles.length >= maxImageCount ? 'dropzone-disabled' : '',
              ]"
              @dragenter.prevent="handleDragEnter"
              @dragover.prevent="handleDragOver"
              @dragleave.prevent="handleDragLeave"
              @drop.prevent="handleDrop"
            >
              <input
                type="file"
                accept="image/*"
                multiple
                @change="handleFileSelect"
                class="hidden"
                id="single-image-upload"
                :disabled="imageFiles.length >= maxImageCount"
              />
              <label
                for="single-image-upload"
                :class="
                  imageFiles.length >= maxImageCount
                    ? 'cursor-not-allowed w-full flex flex-col items-center gap-3'
                    : 'cursor-pointer w-full flex flex-col items-center gap-3'
                "
              >
                <span class="dropzone-icon">
                  <AppIcon name="image-plus" :size="24" />
                </span>
                <span class="dropzone-title"
                  >点击上传图片</span
                >
                <span class="dropzone-hint">
                  支持 JPG、PNG 格式，可点击选择或直接拖拽图片到此处
                </span>
              </label>
            </div>

            <div
              v-if="imageUrls.length > 0"
              class="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-4"
            >
              <div
                v-for="(url, index) in imageUrls"
                :key="index"
                class="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
              >
                <img
                  :src="url"
                  class="w-full h-32 object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span
                  class="absolute top-2 left-2 px-2 py-0.5 bg-slate-900/70 text-white text-[11px] font-semibold rounded-md backdrop-blur-sm"
                >
                  节点 {{ imageNodeIds[index] }} · 第 {{ index + 1 }} 张
                </span>
                <BaseIconButton
                  class="absolute top-2 right-2"
                  variant="danger"
                  size="sm"
                  label="移除图片"
                  @click="removeImage(index)"
                />
              </div>
            </div>

            <p
              v-if="imageFiles.length >= maxImageCount"
              class="mt-3 flex items-center gap-1.5 text-xs text-slate-500"
            >
              <AppIcon name="info" :size="14" />已达上传上限，如需替换请先删除图片
            </p>
          </div>

          <!-- 用户提示词 -->
          <div>
            <label class="field-label"><AppIcon name="wand" :size="16" />用户提示词</label>
            <textarea
              v-model="formData.prompt"
              rows="4"
              placeholder="请输入您想要生成的图片内容描述，例如：将图片转换为水彩画风格"
              class="control"
            ></textarea>
          </div>

          <!-- 图像比例 -->
          <div>
            <label class="field-label"><AppIcon name="ratio" :size="16" />图像比例</label>
            <select v-model="formData.imageRatio" class="control">
              <option
                v-for="option in imageRatioOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </option>
            </select>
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
