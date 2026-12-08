<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useSettingsStore } from "../stores/settings";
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
import { handleImageError } from "../components/ui/imgFallback";
import { useHistoryStore } from "../stores/settings";

// 图片节点：129-134，按上传数量依次填入
const IMAGE_NODE_IDS = ["129", "130", "131", "132", "133", "134"];
const MAX_IMAGE_NODES = IMAGE_NODE_IDS.length;

/**
 * 构建工作流节点信息列表。
 *
 * 规则：
 * 1. 节点 57-64 为必填节点（产品信息），始终包含。
 * 2. 节点 129-134 为图片节点，按上传数量填入。
 *    例：1 张图 → 仅 129；2 张图 → 129、130；…；6 张图 → 129-134 全部。
 */
function buildNodeInfoList(imageUrls, userInputs) {
  const {
    goods_name,
    brand_name,
    target_audience,
    theme,
    visual_style,
    goods_features,
    image_ratio,
    image_num,
  } = userInputs;

  const nodeInfoList = [];

  // 图片节点：按实际数量填入
  const imageCount = Math.min(imageUrls.length, MAX_IMAGE_NODES);
  for (let i = 0; i < imageCount; i++) {
    nodeInfoList.push({
      nodeId: IMAGE_NODE_IDS[i],
      fieldName: "url",
      fieldValue: imageUrls[i],
    });
  }

  // 必填节点：57-64
  nodeInfoList.push({
    nodeId: "57",
    fieldName: "value",
    fieldValue: goods_name,
  });
  nodeInfoList.push({
    nodeId: "58",
    fieldName: "value",
    fieldValue: brand_name,
  });
  nodeInfoList.push({
    nodeId: "59",
    fieldName: "value",
    fieldValue: target_audience,
  });
  nodeInfoList.push({
    nodeId: "60",
    fieldName: "value",
    fieldValue: theme,
  });
  nodeInfoList.push({
    nodeId: "61",
    fieldName: "value",
    fieldValue: visual_style,
  });
  nodeInfoList.push({
    nodeId: "62",
    fieldName: "value",
    fieldValue: goods_features,
  });
  nodeInfoList.push({
    nodeId: "63",
    fieldName: "value",
    fieldValue: image_ratio,
  });
  nodeInfoList.push({
    nodeId: "64",
    fieldName: "value",
    fieldValue: image_num,
  });

  return nodeInfoList;
}

const settingsStore = useSettingsStore();
const historyStore = useHistoryStore();
const router = useRouter();

const formData = ref({
  goods_name: "",
  brand_name: "",
  target_audience: "",
  theme: "",
  visual_style: "",
  goods_features: "",
  image_ratio: "9:16",
  image_num: "10",
});

const imageFiles = ref([]);
const imageUrls = ref([]);
const isUploading = ref(false);
const isRunning = ref(false);
const statusMessage = ref("");
const generatedImages = ref([]);
const taskId = ref("");
const isGlobalLoading = ref(false);
const loadingMessage = ref("");
const showQueueWarningModal = ref(false);

const { showAlertModal, alertTitle, alertMessage, showAlert, closeAlert } =
  useAlertModal();
const queueWarningMessage = ref("");

const hasApiKey = computed(() => !!settingsStore.apiKey);
const hasGoodsDetailWithoutTextWorkflowId = computed(
  () => !!settingsStore.goodsDetailWithoutTextWorkflowId,
);

const imageRatioOptions = [
  { label: "9:16 (竖版)", value: "9:16" },
  { label: "1:1 (方形)", value: "1:1" },
  { label: "4:3", value: "4:3" },
  { label: "3:4", value: "3:4" },
  { label: "2:3", value: "2:3" },
];

async function handleFiles(files) {
  if (!hasApiKey.value) {
    showAlert("无法上传", "请先在设置页面配置 API Key。");
    return;
  }

  if (files.length === 0) return;

  if (imageFiles.value.length + files.length > 6) {
    showAlert("超出限制", "最多只能上传 6 张图片。");
    return;
  }

  isGlobalLoading.value = true;
  loadingMessage.value = "正在上传图片，请稍候...";

  try {
    for (let i = 0; i < files.length; i++) {
      loadingMessage.value = `正在上传第 ${i + 1}/6 张图片...`;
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

async function uploadImages() {
  if (imageUrls.value.length === 0) {
    throw new Error("请先选择图片");
  }

  isUploading.value = true;
  statusMessage.value = "正在准备图片...";
  return imageUrls.value;
}

async function startGeneration() {
  if (!hasApiKey.value) {
    showAlert("无法提交", "请先在设置页面配置 API Key。");
    return;
  }

  if (!hasGoodsDetailWithoutTextWorkflowId.value) {
    showAlert("无法提交", "请先在设置页面配置 Workflow ID。");
    return;
  }

  if (imageFiles.value.length === 0) {
    showAlert("无法提交", "请至少上传一张产品图片。");
    return;
  }

  if (!formData.value.goods_name) {
    showAlert("无法提交", "请输入产品名称。");
    return;
  }

  isRunning.value = true;
  generatedImages.value = [];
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

    statusMessage.value = "队列检查通过，正在准备图片...";

    imageUrls.value = await uploadImages();

    statusMessage.value = "正在构建工作流...";
    const nodeInfoList = buildNodeInfoList(imageUrls.value, formData.value);

    statusMessage.value = "正在提交任务...";
    taskId.value = await submitTask(
      nodeInfoList,
      settingsStore.goodsDetailWithoutTextWorkflowId,
      settingsStore.apiKey,
    );

    // 必须 await：addHistory 是异步写入 IndexedDB，
    // 若不等待就跳转，HistoryDetailView 的 ensureLoaded() 会读到不含新任务的列表
    await historyStore.addHistory(
      taskId.value,
      formData.value,
      imageUrls.value,
      "generate-without-text",
    );

    router.push(`/history/${taskId.value}`);
  } catch (error) {
    statusMessage.value = `错误: ${error.message}`;
    isRunning.value = false;
  }
}

function cancelTask() {
  // 本视图提交后立即跳转到详情页，轮询/拉取结果由 HistoryDetailView 负责。
  // 此处仅做 UI 状态重置。
  statusMessage.value = "任务已取消";
  isRunning.value = false;
}

function handleCloseQueueWarning() {
  showQueueWarningModal.value = false;
  queueWarningMessage.value = "";
  statusMessage.value = "";
}
/* ---------------- 「再次生成」回填（纯展示 + 表单初值） ---------------- */

const restoreMessage = ref("");

onMounted(() => {
  const draft = consumeRegenerateDraft("generate-without-text");
  if (!draft) return;

  // 只回填表单里实际存在的字段，避免把历史记录里的其它字段带进来
  for (const key of Object.keys(formData.value)) {
    const value = draft[key];
    if (value !== undefined && value !== null) formData.value[key] = value;
  }

  const urls = Array.isArray(draft.imageUrls) ? draft.imageUrls : [];
  imageUrls.value = [...urls];
  imageFiles.value = createPlaceholderFiles(urls);

  restoreMessage.value = `已从历史记录恢复上次输入（${urls.length} 张产品图），可修改后重新生成`;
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

    <main class="page">
      <div class="page-head">
        <div>
          <h1 class="page-title">生成详情页-无字</h1>
          <p class="page-sub">
            上传 1-6 张白底产品图并填写产品信息，AI 将生成不带文案排版的详情页图片
          </p>
        </div>
        <span class="badge badge-brand">
          <AppIcon name="sparkles" :size="14" />AI 无字详情页
        </span>
      </div>

      <RegenerateNotice
        :message="restoreMessage"
        @close="restoreMessage = ''"
      />

      <div
        v-if="!hasApiKey || !hasGoodsDetailWithoutTextWorkflowId"
        class="notice notice-warn mb-6"
      >
        <AppIcon name="alert-triangle" :size="18" />
        <p>
          请先在
          <router-link
            to="/settings"
            class="font-semibold underline underline-offset-2"
            >设置页面</router-link
          >
          <span v-if="!hasApiKey">配置您的 API Key</span>
          <span v-if="!hasApiKey && !hasGoodsDetailWithoutTextWorkflowId">
            和
          </span>
          <span v-if="!hasGoodsDetailWithoutTextWorkflowId"
            >配置 Workflow ID</span
          >
        </p>
      </div>

      <!-- 产品图片 -->
      <section class="surface surface-pad mb-6">
        <h2 class="surface-title">
          <AppIcon name="images" :size="18" class="text-indigo-600" />产品图片
        </h2>

        <div>
          <div class="flex items-center justify-between mb-2">
            <label class="field-label mb-0">
              产品图片（1-6 张白底产品图）
              <span class="text-red-500">*</span>
            </label>
            <span class="text-xs font-medium text-slate-400">
              {{ imageFiles.length }} / 6
            </span>
          </div>

          <div
            :class="[
              'dropzone',
              isDragging ? 'dropzone-dragging' : '',
              imageFiles.length >= 6 ? 'dropzone-disabled' : '',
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
              id="image-upload"
            />
            <label
              for="image-upload"
              class="cursor-pointer w-full flex flex-col items-center gap-3"
            >
              <span class="dropzone-icon">
                <AppIcon name="image-plus" :size="24" />
              </span>
              <span class="dropzone-title"
                >点击上传图片</span
              >
              <span class="dropzone-hint">
                支持 JPG、PNG 格式，最多 6 张，可点击选择或直接拖拽
              </span>
            </label>
          </div>

          <div
            v-if="imageUrls.length > 0"
            class="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4"
          >
            <div
              v-for="(url, index) in imageUrls"
              :key="index"
              class="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
            >
              <img
                :src="url"
                @error="handleImageError"
                class="w-full h-28 object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span
                class="absolute top-2 left-2 px-2 py-0.5 bg-slate-900/70 text-white text-[11px] font-semibold rounded-md backdrop-blur-sm"
              >
                节点 {{ IMAGE_NODE_IDS[index] }} · 第 {{ index + 1 }} 张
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
            v-if="imageFiles.length >= 6"
            class="mt-3 flex items-center gap-1.5 text-xs text-slate-500"
          >
            <AppIcon name="info" :size="14" />已达上传上限，如需替换请先删除图片
          </p>
        </div>
      </section>

      <!-- 产品信息 -->
      <section class="surface surface-pad mb-6">
        <h2 class="surface-title">
          <AppIcon name="file-text" :size="18" class="text-indigo-600" />产品信息
        </h2>

        <div class="space-y-5">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label class="field-label">
                <AppIcon name="tag" :size="16" />
                产品名称
                <span class="text-red-500">*</span>
              </label>
              <input
                v-model="formData.goods_name"
                type="text"
                placeholder="例如：户外多功能露营车"
                class="control"
              />
            </div>

            <div>
              <label class="field-label"><AppIcon name="star" :size="16" />品牌名称</label>
              <input
                v-model="formData.brand_name"
                type="text"
                placeholder="例如：物空户外"
                class="control"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label class="field-label"><AppIcon name="users" :size="16" />目标人群</label>
              <input
                v-model="formData.target_audience"
                type="text"
                placeholder="例如：家庭亲子、宝妈，白领等"
                class="control"
              />
            </div>

            <div>
              <label class="field-label"><AppIcon name="palette" :size="16" />详情页主题</label>
              <input
                v-model="formData.theme"
                type="text"
                placeholder="例如：亲子摆摊，搬运神器"
                class="control"
              />
            </div>
          </div>

          <div>
            <label class="field-label"><AppIcon name="droplet" :size="16" />视觉风格</label>
            <textarea
              v-model="formData.visual_style"
              rows="3"
              placeholder="例如：明亮通透，低饱和度，低对比度，中性偏暖的色调。以黄色系为主，营造清新自然的氛围"
              class="control"
            ></textarea>
          </div>

          <div>
            <label class="field-label"><AppIcon name="zap" :size="16" />产品卖点</label>
            <textarea
              v-model="formData.goods_features"
              rows="3"
              placeholder="例如：强承重，易收纳，静音轮，亲子安全，多场景适用"
              class="control"
            ></textarea>
          </div>
        </div>
      </section>

      <!-- 输出设置 -->
      <section class="surface surface-pad">
        <h2 class="surface-title">
          <AppIcon name="ratio" :size="18" class="text-indigo-600" />输出设置
        </h2>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label class="field-label"><AppIcon name="ratio" :size="16" />图片比例</label>
            <select v-model="formData.image_ratio" class="control">
              <option
                v-for="option in imageRatioOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </option>
            </select>
          </div>

          <div>
            <label class="field-label"><AppIcon name="hash" :size="16" />图片数量</label>
            <input
              v-model="formData.image_num"
              type="number"
              min="1"
              max="20"
              class="control"
            />
          </div>
        </div>
      </section>

      <div class="mt-6 flex justify-center">
        <BaseButton
          v-if="!isRunning"
          type="button"
          @click="startGeneration"
          :disabled="
            !hasApiKey ||
            !hasGoodsDetailWithoutTextWorkflowId ||
            imageFiles.length === 0 ||
            !formData.goods_name
          "
          variant="primary"
          size="lg"
          class="min-w-56"
        >
          <AppIcon name="rocket" :size="18" />开始生成
        </BaseButton>
        <BaseButton
          v-else
          type="button"
          @click="cancelTask"
          variant="danger"
          size="lg"
          class="min-w-56"
        >
          <AppIcon name="x" :size="18" />取消任务
        </BaseButton>
      </div>

      <!-- 任务状态 -->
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

      <!-- 生成结果 -->
      <section
        v-if="generatedImages.length > 0"
        class="surface surface-pad mt-6"
      >
        <h2 class="surface-title">
          <AppIcon name="images" :size="18" class="text-indigo-600"
            />生成的详情页图片</h2
        >
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div
            v-for="(img, index) in generatedImages"
            :key="index"
            class="space-y-3"
          >
            <img
              :src="img.url || img"
              @error="handleImageError"
              class="w-full rounded-xl border border-slate-200 shadow-sm"
            />
            <p class="text-center text-slate-500 text-sm">
              第 {{ index + 1 }} 张
            </p>
          </div>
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
