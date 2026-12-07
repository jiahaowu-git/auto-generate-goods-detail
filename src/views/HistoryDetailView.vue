<script setup>
import { ref, onMounted, onUnmounted, nextTick, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useSettingsStore, useHistoryStore } from "../stores/settings";
import { queryTaskStatus, queryTaskResult } from "../services/runninghub";
import { useAlertModal } from "../composables/useAlertModal";
import { setRegenerateDraft } from "../composables/useRegenerateDraft";
import AppIcon from "../components/ui/AppIcon.vue";
import BaseButton from "../components/ui/BaseButton.vue";
import { handleImageError } from "../components/ui/imgFallback";
import ConfirmModal from "../components/ConfirmModal.vue";
import JSZip from "jszip";
import { saveAs } from "file-saver";

const route = useRoute();
const router = useRouter();
const settingsStore = useSettingsStore();
const historyStore = useHistoryStore();

const taskId = route.params.taskId;
const history = ref(null);
const currentStatus = ref("");
const statusMessage = ref("");
const generatedImages = ref([]);
const errorMessage = ref("");
const pollingInterval = ref(null);

const { showAlertModal, alertTitle, alertMessage, showAlert, closeAlert } =
  useAlertModal();

const statusText = computed(() => {
  const statusMap = {
    QUEUED: "排队中",
    RUNNING: "运行中",
    SUCCESS: "已完成",
    FAILED: "失败",
  };
  return statusMap[currentStatus.value] || currentStatus.value || "未知";
});

const statusColor = computed(() => {
  const colorMap = {
    QUEUED: "badge-warn",
    RUNNING: "badge-info",
    SUCCESS: "badge-ok",
    FAILED: "badge-danger",
  };
  return colorMap[currentStatus.value] || "badge-neutral";
});

const isImageEditTask = computed(() => {
  return history.value?.taskType === "image-edit";
});

const isSingleImageGenerateTask = computed(() => {
  return history.value?.taskType === "single-image-generate";
});

const isMultiImageEditTask = computed(() => {
  return history.value?.taskType === "multi-image-edit";
});

const isGenerateWithoutTextTask = computed(() => {
  return history.value?.taskType === "generate-without-text";
});

const isBackgroundRemovalTask = computed(() => {
  return history.value?.taskType === "background-removal";
});

const taskTypeText = computed(() => {
  if (isImageEditTask.value) return "单图编辑";
  if (isSingleImageGenerateTask.value) return "单图生成";
  if (isMultiImageEditTask.value) return "多图编辑";
  if (isGenerateWithoutTextTask.value) return "生成详情页-无字";
  if (isBackgroundRemovalTask.value) return "移除背景";
  return "生成详情页";
});

const taskTypeColor = computed(() => {
  if (isImageEditTask.value) return "badge-violet";
  if (isSingleImageGenerateTask.value) return "badge-ok";
  if (isMultiImageEditTask.value) return "badge-teal";
  if (isGenerateWithoutTextTask.value) return "badge-cyan";
  if (isBackgroundRemovalTask.value) return "badge-pink";
  return "badge-brand";
});

const taskTitle = computed(() => {
  if (isImageEditTask.value) return "单图编辑";
  if (isBackgroundRemovalTask.value) return "移除背景";
  if (isSingleImageGenerateTask.value) {
    return history.value?.prompt || "未命名任务";
  }
  if (isMultiImageEditTask.value) {
    return history.value?.prompt || "未命名任务";
  }
  return history.value?.goods_name || "未命名任务";
});

const taskTitleTruncated = computed(() => {
  const title = taskTitle.value;
  if (title.length <= 30) return title;
  return title.slice(0, 30) + "...";
});

// 详情卡片展开/收起状态（按字段 key 控制）
const expandedFields = ref({});
// 字段内容是否溢出（用于决定是否显示"显示更多"按钮）
const overflowFields = ref({});
// 卡片默认最大行数（用于 line-clamp 和溢出判断）
const MAX_FIELD_LINES = 5;

function toggleExpand(key) {
  expandedFields.value[key] = !expandedFields.value[key];
}

function isExpanded(key) {
  return !!expandedFields.value[key];
}

function shouldShowToggle(key) {
  return !!overflowFields.value[key];
}

/**
 * 检测指定字段的 DOM 元素是否溢出。
 * 关键点：
 * 1. line-clamp 会让 scrollHeight == clientHeight，要临时移除测量真实高度
 * 2. flex-1 会让元素高度被父容器 flex 撑大到剩余空间，掩盖真实内容高度
 *    所以也要临时移除 flex-1，让元素回到内容自然高度
 */
function detectFieldOverflow(el) {
  if (!el) return false;
  const hadClamp = el.classList.contains("line-clamp-5");
  const hadFlex1 = el.classList.contains("flex-1");
  // 临时移除截断和 flex-1
  el.classList.remove("line-clamp-5");
  el.classList.remove("flex-1");
  // 强制同步布局
  void el.offsetHeight;
  const realHeight = el.scrollHeight;
  // 恢复
  if (hadClamp) el.classList.add("line-clamp-5");
  if (hadFlex1) el.classList.add("flex-1");
  // 计算 N 行最大高度
  const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 24;
  const maxClampedHeight = lineHeight * MAX_FIELD_LINES;
  return realHeight > maxClampedHeight + 1;
}

function recheckAllOverflows() {
  const next = {};
  document.querySelectorAll("[data-field-key]").forEach((el) => {
    const key = el.getAttribute("data-field-key");
    next[key] = detectFieldOverflow(el);
  });
  overflowFields.value = next;
}

onMounted(async () => {
  // 先确保历史记录已从 IndexedDB 加载完成
  await historyStore.ensureLoaded();
  history.value = historyStore.getHistoryByTaskIdSync(taskId);

  if (!history.value) {
    errorMessage.value = "未找到该任务记录";
    return;
  }

  currentStatus.value = history.value.status || "";
  generatedImages.value = history.value.resultImages || [];

  if (currentStatus.value === "SUCCESS") {
    statusMessage.value = "任务已完成";
    await fetchResults();
  } else if (currentStatus.value === "FAILED") {
    errorMessage.value = history.value.errorMessage || "任务执行失败";
    statusMessage.value = "任务失败";
    await fetchResults();
  } else {
    statusMessage.value = "正在查询任务状态...";
    await startPolling();
  }

  // DOM 渲染完成后检测所有字段是否溢出
  await nextTick();
  recheckAllOverflows();
  // 字体加载等异步资源可能引起二次布局，再补一次
  setTimeout(recheckAllOverflows, 200);
});

onUnmounted(() => {
  if (pollingInterval.value) {
    clearInterval(pollingInterval.value);
    pollingInterval.value = null;
  }
});

async function startPolling() {
  pollingInterval.value = setInterval(async () => {
    try {
      const statusResult = await queryTaskStatus(taskId, settingsStore.apiKey);

      currentStatus.value = statusResult.status || "";
      historyStore
        .updateHistoryStatus(taskId, currentStatus.value)
        .catch((err) => {
          console.error("[history] 更新状态失败：", err);
        });

      if (history.value) {
        history.value.status = currentStatus.value;
      }

      // 异常状态：status 为空但 errorCode 存在
      // 典型场景：任务 ID 不存在或已被清理（errorCode=1004）
      // 视为失败，停止轮询
      if (handleAbnormalStatus(statusResult)) {
        clearInterval(pollingInterval.value);
        pollingInterval.value = null;
        return;
      }

      if (currentStatus.value === "SUCCESS") {
        statusMessage.value = "任务完成！正在获取结果...";
        clearInterval(pollingInterval.value);
        pollingInterval.value = null;
        await fetchResults();
      } else if (currentStatus.value === "FAILED") {
        // 先停轮询，防止恢复过程中再次触发
        clearInterval(pollingInterval.value);
        pollingInterval.value = null;

        // 尝试从子任务恢复部分结果
        const recovered = await tryRecoverPartialResults(statusResult);
        if (recovered) {
          return;
        }

        errorMessage.value = "任务执行失败";
        statusMessage.value = "任务执行失败";
        historyStore.updateHistoryStatus(taskId, "FAILED", []).catch((err) => {
          console.error("[history] 更新状态失败：", err);
        });
      } else if (currentStatus.value === "RUNNING") {
        statusMessage.value = "任务运行中，请稍候...";
      } else if (currentStatus.value === "QUEUED") {
        statusMessage.value = "排队中，请稍候...";
      } else {
        statusMessage.value = `状态: ${currentStatus.value}`;
      }
    } catch (error) {
      // RunningHub API 业务错误（带 code 字段）
      if (error && error.apiCode) {
        // 停止轮询
        clearInterval(pollingInterval.value);
        pollingInterval.value = null;
        // 标记任务为 FAILED
        currentStatus.value = "FAILED";
        if (history.value) {
          history.value.status = "FAILED";
        }

        // 尝试从子任务恢复部分结果
        // queryTaskStatus 抛出 apiCode 错误时只保留了 errorCode/errorMessage，
        // 完整响应（taskUsageList 等）丢失，需要重新调用 queryTaskResult
        // （该函数不抛 FAILED，可安全拉取完整结果）来尝试恢复。
        try {
          const taskResult = await queryTaskResult(
            taskId,
            settingsStore.apiKey,
          );
          const recovered = await tryRecoverPartialResults(taskResult);
          if (recovered) {
            return;
          }
        } catch (recoverErr) {
          console.warn(
            "[history] 轮询失败恢复时查询子任务结果失败：",
            recoverErr,
          );
        }

        // 恢复失败或无子任务结果，按原逻辑处理
        historyStore.updateHistoryStatus(taskId, "FAILED", []).catch((err) => {
          console.error("[history] 更新状态失败：", err);
        });
        // 显示明确的工作流错误提示
        const codeText = error.code ? `（code ${error.code}）` : "";
        const msg = error.message || "工作流错误";
        errorMessage.value = `工作流错误 ${codeText}：${msg}`;
        statusMessage.value = "任务执行失败";
        return;
      }
      // 网络/其他异常，继续轮询
      statusMessage.value = `查询错误: ${error.message || "未知错误"}`;
    }
  }, 5000);
}

async function fetchResults() {
  try {
    const result = await queryTaskResult(taskId, settingsStore.apiKey);

    currentStatus.value = result.status || "";
    historyStore
      .updateHistoryStatus(taskId, currentStatus.value)
      .catch((err) => {
        console.error("[history] 更新状态失败：", err);
      });

    if (history.value) {
      history.value.status = currentStatus.value;
    }

    // 异常状态：status 为空但 errorCode 存在
    if (handleAbnormalStatus(result)) {
      return;
    }

    if (result.status === "SUCCESS") {
      if (result.results && result.results.length > 0) {
        generatedImages.value = result.results.map((item) => item.url);
        historyStore
          .updateHistoryStatus(taskId, "SUCCESS", generatedImages.value)
          .catch((err) => {
            console.error("[history] 更新结果图片失败：", err);
          });
        if (history.value) {
          history.value.resultImages = generatedImages.value;
        }
        statusMessage.value = `成功获取 ${generatedImages.value.length} 张图片！`;
      } else {
        statusMessage.value = "未找到生成的图片";
      }
    } else if (result.status === "FAILED") {
      // 尝试从子任务恢复部分结果
      const recovered = await tryRecoverPartialResults(result);
      if (recovered) {
        return;
      }

      errorMessage.value = result.errorMessage || "未知错误";
      statusMessage.value = "任务执行失败";
      historyStore.updateHistoryStatus(taskId, "FAILED", []).catch((err) => {
        console.error("[history] 更新状态失败：", err);
      });
    } else if (result.status === "RUNNING") {
      statusMessage.value = "任务仍在运行中，请稍候...";
      if (!pollingInterval.value) {
        await startPolling();
      }
    }
  } catch (error) {
    statusMessage.value = `获取结果错误: ${error.message}`;
  }
}

async function downloadAllImages() {
  if (generatedImages.value.length === 0) {
    showAlert("无法下载", "当前任务没有可下载的图片。");
    return;
  }

  statusMessage.value = "正在准备下载文件...";

  try {
    const zip = new JSZip();
    const folder = zip.folder("generated_images");

    for (let i = 0; i < generatedImages.value.length; i++) {
      const url = generatedImages.value[i];
      const imageName = `image_${i + 1}.${url.split(".").pop() || "jpg"}`;

      const response = await fetch(url);
      const blob = await response.blob();
      folder.file(imageName, blob);
    }

    const content = await zip.generateAsync({ type: "blob" });
    const timestamp = new Date().toISOString().slice(0, 10);
    const goodsName = history.value?.goods_name || "generated_images";
    saveAs(content, `${goodsName}-${timestamp}.zip`);

    statusMessage.value = `成功下载 ${generatedImages.value.length} 张图片！`;
  } catch (error) {
    statusMessage.value = `下载失败: ${error.message}`;
  }
}

function goBack() {
  router.push("/history");
}

/**
 * 手动刷新任务状态。
 * 复用 fetchResults：对 SUCCESS/FAILED 直接拉取结果并尝试恢复部分子任务，
 * 对 RUNNING/QUEUED 自动重启轮询。
 */
async function refreshTask() {
  statusMessage.value = "正在刷新任务状态...";
  await fetchResults();
}

/**
 * 再次生成：根据任务类型跳转到对应的生成页面，
 * 让用户使用相同参数重新提交（参数回填不在本次范围内）。
 */
function regenerate() {
  const item = history.value;
  if (!item) return;

  const taskType = item.taskType;

  // 把该任务的原始输入放进草稿容器，目标页面 onMounted 时回填
  setRegenerateDraft({
    taskType,
    goods_name: item.goods_name,
    brand_name: item.brand_name,
    target_audience: item.target_audience,
    theme: item.theme,
    visual_style: item.visual_style,
    goods_features: item.goods_features,
    image_ratio: item.image_ratio,
    image_num: item.image_num,
    prompt: item.prompt,
    editContent: item.editContent,
    imageUrls: Array.isArray(item.imageUrls) ? [...item.imageUrls] : [],
  });

  const routeMap = {
    "image-edit": "/edit-image",
    "single-image-generate": "/single-image-generate",
    "multi-image-edit": "/multi-image-edit",
    "generate-without-text": "/generate-without-text",
    "background-removal": "/background-removal",
    generate: "/",
  };
  router.push(routeMap[taskType] || "/");
}

/**
 * 从 taskUsageList 中逐个查询 SUCCESS 子任务的结果。
 *
 * 用途：主任务 FAILED 时，子任务可能仍有成功结果；
 * 此时遍历 taskUsageList 拉取每个 SUCCESS 子任务的图片并汇总。
 *
 * 单个子任务失败不影响其他子任务的收集。
 *
 * @param {Array} taskUsageList 接口返回的子任务列表
 * @returns {Promise<string[]>} 收集到的图片 URL 数组（按子任务顺序拼接）
 */
async function tryFetchPartialResults(taskUsageList) {
  if (!Array.isArray(taskUsageList) || taskUsageList.length === 0) {
    return [];
  }

  const successEntries = taskUsageList.filter(
    (item) => item && item.taskStatus === "SUCCESS" && item.taskId,
  );

  if (successEntries.length === 0) return [];

  const allImages = [];
  for (const entry of successEntries) {
    try {
      const subResult = await queryTaskResult(
        entry.taskId,
        settingsStore.apiKey,
      );
      if (Array.isArray(subResult.results) && subResult.results.length > 0) {
        const urls = subResult.results
          .map((item) => item && item.url)
          .filter(Boolean);
        allImages.push(...urls);
      }
    } catch (err) {
      console.error(`[history] 获取子任务 ${entry.taskId} 结果失败：`, err);
    }
  }

  return allImages;
}

/**
 * 处理异常状态：API 返回的 status 为空字符串但 errorCode 存在
 * （典型场景：任务 ID 不存在 / 已被清理，errorCode=1004）。
 *
 * 这种情况下任务实际上不可访问，应当按失败处理并停止轮询，
 * 避免持续请求一个已消失的任务。
 *
 * @param {object} result queryTaskStatus / queryTaskResult 返回对象
 * @returns {boolean} true 表示已识别为异常并按失败处理，false 表示正常状态
 */
function handleAbnormalStatus(result) {
  if (!result) return false;
  if (result.status) return false; // 有 status 字段，走正常分支

  // status 为空且 errorCode 存在 → 视为失败
  const codeText = result.errorCode ? `（code ${result.errorCode}）` : "";
  const msg = result.errorMessage || "任务状态异常";
  errorMessage.value = `任务异常 ${codeText}：${msg}`;
  statusMessage.value = "任务执行失败";
  currentStatus.value = "FAILED";

  if (history.value) {
    history.value.status = "FAILED";
  }

  historyStore.updateHistoryStatus(taskId, "FAILED", []).catch((err) => {
    console.error("[history] 更新状态失败：", err);
  });

  return true;
}

/**
 * 尝试从失败的父任务中恢复部分子任务结果。
 *
 * 当查询结果 status === "FAILED" 且 parentTaskId === null（说明这是顶层任务），
 * 且 taskUsageList 中存在 SUCCESS 子任务时：
 * 1. 收集所有 SUCCESS 子任务的图片
 * 2. 将图片存入 generatedImages 与历史记录
 * 3. 更新 errorMessage / statusMessage 提示"部分成功"
 *
 * @returns {Promise<boolean>} true 表示成功恢复了部分结果
 */
async function tryRecoverPartialResults(taskResult) {
  if (!taskResult) return false;
  if (taskResult.parentTaskId !== null) return false;
  if (!Array.isArray(taskResult.taskUsageList)) return false;

  const partialImages = await tryFetchPartialResults(taskResult.taskUsageList);
  if (partialImages.length === 0) return false;

  generatedImages.value = partialImages;

  historyStore
    .updateHistoryStatus(taskId, "FAILED", partialImages)
    .catch((err) => {
      console.error("[history] 更新部分结果失败：", err);
    });

  if (history.value) {
    history.value.resultImages = partialImages;
  }

  const reason =
    taskResult.errorMessage ||
    `errorCode ${taskResult.errorCode}` ||
    "未知错误";
  errorMessage.value = `主任务执行失败（${reason}），但已从 ${partialImages.length} 张子任务结果中恢复部分图片。`;
  statusMessage.value = `部分成功：已恢复 ${partialImages.length} 张图片`;
  return true;
}
</script>

<template>
  <div>

    <main class="page">
      <!-- 页头 -->
      <div class="page-head">
        <div class="min-w-0">
          <BaseButton
            type="button"
            @click="goBack"
            variant="ghost"
            size="sm"
            class="mb-3"
          >
            <AppIcon name="arrow-left" :size="16" />返回历史记录
          </BaseButton>

          <template v-if="history">
            <div class="flex flex-wrap items-center gap-2 mb-2">
              <span :class="['badge', taskTypeColor]">{{ taskTypeText }}</span>
              <span :class="['badge', statusColor]">{{ statusText }}</span>
            </div>
            <h1 class="page-title truncate" :title="taskTitle">
              {{ taskTitleTruncated }}
            </h1>
            <p class="page-sub flex items-center gap-1.5">
              <AppIcon name="hash" :size="14" />Task ID: {{ history.taskId }}
            </p>
          </template>
          <template v-else>
            <h1 class="page-title">任务详情</h1>
            <p class="page-sub">未找到该任务记录</p>
          </template>
        </div>

        <div class="flex gap-3">
          <BaseButton
            type="button"
            @click="refreshTask"
            variant="secondary"
            size="sm"
          >
            <AppIcon name="refresh" :size="16" />刷新
          </BaseButton>
          <BaseButton
            type="button"
            @click="regenerate"
            variant="primary"
            size="sm"
          >
            <AppIcon name="refresh" :size="16" />再次生成
          </BaseButton>
        </div>
      </div>

      <!-- 未找到记录 -->
      <div v-if="!history" class="surface">
        <div class="empty">
          <span class="empty-icon">
            <AppIcon name="alert-circle" :size="30" />
          </span>
          <h3 class="text-lg font-semibold text-slate-700">
            未找到该任务记录
          </h3>
          <p class="text-sm text-slate-500">该任务可能已被删除或不存在</p>
          <BaseButton
            type="button"
            @click="goBack"
            variant="primary"
            size="md"
            class="mt-2"
          >
            <AppIcon name="arrow-left" :size="16" />返回历史记录
          </BaseButton>
        </div>
      </div>

      <template v-else>
        <!-- 任务状态提示（失败且已有失败详情时不再重复展示） -->
        <div
          v-if="!(currentStatus === 'FAILED' && errorMessage)"
          :class="[
            'notice mb-6',
            currentStatus === 'FAILED' ? 'notice-danger' : 'notice-info',
          ]"
        >
          <AppIcon
            v-if="currentStatus === 'QUEUED' || currentStatus === 'RUNNING'"
            name="loader"
            :size="18"
            class="animate-spin"
          />
          <AppIcon
            v-else-if="currentStatus === 'SUCCESS'"
            name="check-circle"
            :size="18"
           
          />
          <AppIcon
            v-else-if="currentStatus === 'FAILED'"
            name="x"
            :size="18"
           
          />
          <AppIcon v-else name="clock" :size="18" />
          <p class="font-medium">{{ statusMessage }}</p>
        </div>

        <!-- 失败详情 -->
        <div
          v-if="errorMessage && currentStatus === 'FAILED'"
          class="notice notice-danger notice-top mb-6"
        >
          <AppIcon name="alert-circle" :size="20" class="mt-0.5" />
          <div>
            <h3 class="font-bold">任务执行失败</h3>
            <p class="mt-1">{{ errorMessage }}</p>
          </div>
        </div>

        <!-- 任务详情 -->
        <section class="surface surface-pad mb-6">
          <h2 class="surface-title">
            <AppIcon name="list" :size="18" class="text-indigo-600" />任务详情
          </h2>

          <template v-if="isImageEditTask">
            <div v-if="history.editContent" class="field-block mb-6">
              <label class="field-label"><AppIcon name="brush" :size="16" />修改内容</label>
              <p class="text-slate-800 leading-relaxed">
                {{ history.editContent }}
              </p>
            </div>

            <div v-if="history.imageUrls && history.imageUrls.length > 0">
              <label class="field-label"><AppIcon name="image" :size="16" />原图</label>
              <div class="flex gap-3 flex-wrap">
                <img
                  v-for="(url, index) in history.imageUrls"
                  :key="index"
                  :src="url"
                  @error="handleImageError"
                  class="max-w-md max-h-64 object-contain rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>
            </div>
          </template>
          <template
            v-else-if="isSingleImageGenerateTask || isMultiImageEditTask"
          >
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div
                class="field-block flex flex-col"
                style="min-height: 150px"
              >
                <label class="field-label"><AppIcon name="wand" :size="16" />用户提示词</label>
                <p
                  :data-field-key="'sig-prompt'"
                  :class="[
                    'text-slate-800 font-medium leading-relaxed flex-1',
                    { 'line-clamp-5': !isExpanded('sig-prompt') },
                  ]"
                >
                  {{ history.prompt || "-" }}
                </p>
                <BaseButton
                  v-if="shouldShowToggle('sig-prompt')"
                  type="button"
                  @click="toggleExpand('sig-prompt')"
                  variant="ghost"
                  size="sm"
                  class="mt-2 self-center text-indigo-600"
                >
                  {{ isExpanded("sig-prompt") ? "收起 ▲" : "显示更多 ▼" }}
                </BaseButton>
              </div>
              <div
                class="field-block flex flex-col"
                style="min-height: 150px"
              >
                <label class="field-label"><AppIcon name="ratio" :size="16" />图像比例</label>
                <p
                  :data-field-key="'sig-ratio'"
                  :class="[
                    'text-slate-800 font-medium flex-1',
                    { 'line-clamp-5': !isExpanded('sig-ratio') },
                  ]"
                >
                  {{ history.image_ratio || "-" }}
                </p>
                <BaseButton
                  v-if="shouldShowToggle('sig-ratio')"
                  type="button"
                  @click="toggleExpand('sig-ratio')"
                  variant="ghost"
                  size="sm"
                  class="mt-2 self-center text-indigo-600"
                >
                  {{ isExpanded("sig-ratio") ? "收起 ▲" : "显示更多 ▼" }}
                </BaseButton>
              </div>
              <div
                class="field-block flex flex-col"
                style="min-height: 150px"
              >
                <label class="field-label"><AppIcon name="hash" :size="16" />上传图片数量</label>
                <p
                  :data-field-key="'sig-count'"
                  :class="[
                    'text-slate-800 font-medium flex-1',
                    { 'line-clamp-5': !isExpanded('sig-count') },
                  ]"
                >
                  {{
                    history.image_count ||
                    (history.imageUrls && history.imageUrls.length) ||
                    0
                  }}
                  张
                </p>
                <BaseButton
                  v-if="shouldShowToggle('sig-count')"
                  type="button"
                  @click="toggleExpand('sig-count')"
                  variant="ghost"
                  size="sm"
                  class="mt-2 self-center text-indigo-600"
                >
                  {{ isExpanded("sig-count") ? "收起 ▲" : "显示更多 ▼" }}
                </BaseButton>
              </div>
            </div>

            <div v-if="history.imageUrls && history.imageUrls.length > 0">
              <label class="field-label"><AppIcon name="images" :size="16" />参考图片</label>
              <div class="flex gap-3 flex-wrap">
                <img
                  v-for="(url, index) in history.imageUrls"
                  :key="index"
                  :src="url"
                  @error="handleImageError"
                  class="w-24 h-24 object-cover rounded-xl border border-slate-200 bg-slate-50 hover:border-indigo-400 transition-colors"
                />
              </div>
            </div>
          </template>
          <template v-else-if="isBackgroundRemovalTask">
            <div v-if="history.prompt" class="field-block mb-6">
              <label class="field-label"><AppIcon name="target" :size="16" />主体/产品 (英文)</label>
              <p class="text-slate-800 leading-relaxed">
                {{ history.prompt }}
              </p>
            </div>

            <div v-if="history.imageUrls && history.imageUrls.length > 0">
              <label class="field-label"><AppIcon name="image" :size="16" />原图</label>
              <div class="flex gap-3 flex-wrap">
                <img
                  v-for="(url, index) in history.imageUrls"
                  :key="index"
                  :src="url"
                  @error="handleImageError"
                  class="max-w-md max-h-64 object-contain rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>
            </div>
          </template>
          <template v-else>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div class="field-block">
                <label class="field-label"><AppIcon name="star" :size="16" />品牌名称</label>
                <p class="text-slate-800 font-medium">
                  {{ history.brand_name || "-" }}
                </p>
              </div>
              <div class="field-block">
                <label class="field-label"><AppIcon name="users" :size="16" />目标人群</label>
                <p class="text-slate-800 font-medium">
                  {{ history.target_audience || "-" }}
                </p>
              </div>
              <div class="field-block">
                <label class="field-label"><AppIcon name="palette" :size="16" />详情页主题</label>
                <p class="text-slate-800 font-medium">
                  {{ history.theme || "-" }}
                </p>
              </div>
              <div class="field-block">
                <label class="field-label"><AppIcon name="droplet" :size="16" />视觉风格</label>
                <p class="text-slate-800 font-medium">
                  {{ history.visual_style || "-" }}
                </p>
              </div>
              <div class="field-block">
                <label class="field-label"><AppIcon name="ratio" :size="16" />图片比例</label>
                <p class="text-slate-800 font-medium">
                  {{ history.image_ratio || "-" }}
                </p>
              </div>
              <div class="field-block">
                <label class="field-label"><AppIcon name="hash" :size="16" />图片数量</label>
                <p class="text-slate-800 font-medium">
                  {{ history.image_num || "-" }}
                </p>
              </div>
            </div>

            <div v-if="history.goods_features" class="field-block mb-6">
              <label class="field-label"><AppIcon name="zap" :size="16" />产品卖点</label>
              <p class="text-slate-800 leading-relaxed">
                {{ history.goods_features }}
              </p>
            </div>

            <div v-if="history.imageUrls && history.imageUrls.length > 0">
              <label class="field-label">上传的产品图片</label>
              <div class="flex gap-3 flex-wrap">
                <img
                  v-for="(url, index) in history.imageUrls"
                  :key="index"
                  :src="url"
                  @error="handleImageError"
                  class="w-24 h-24 object-cover rounded-xl border border-slate-200 bg-slate-50 hover:border-indigo-400 transition-colors"
                />
              </div>
            </div>
          </template>
        </section>

        <!-- 结果图 -->
        <section v-if="generatedImages.length > 0" class="surface surface-pad">
          <div class="flex items-center justify-between gap-3 flex-wrap mb-5">
            <h2 class="surface-title mb-0">
              <AppIcon name="images" :size="18" class="text-indigo-600" />
              {{
                isImageEditTask
                  ? "编辑结果"
                  : isSingleImageGenerateTask || isMultiImageEditTask
                    ? "生成的图片"
                    : "生成的详情页图片"
              }}
            </h2>
            <BaseButton
              type="button"
              @click="downloadAllImages"
              variant="outline"
              size="sm"
            >
              <AppIcon name="download" :size="16" />一键下载
            </BaseButton>
          </div>
          <div
            :class="
              isImageEditTask ||
              isSingleImageGenerateTask ||
              isMultiImageEditTask
                ? 'flex justify-center'
                : 'grid grid-cols-1 sm:grid-cols-2 gap-6'
            "
          >
            <div
              v-for="(img, index) in generatedImages"
              :key="index"
              class="space-y-3"
            >
              <img
                :src="img"
                @error="handleImageError"
                class="w-full rounded-xl shadow-md hover:shadow-xl transition-shadow"
                :class="
                  isImageEditTask ||
                  isSingleImageGenerateTask ||
                  isMultiImageEditTask
                    ? 'max-w-lg mx-auto'
                    : ''
                "
              />
              <p
                v-if="
                  !isImageEditTask &&
                  !isSingleImageGenerateTask &&
                  !isMultiImageEditTask
                "
                class="text-center text-slate-500 text-sm font-medium"
              >
                第 {{ index + 1 }} 张
              </p>
            </div>
          </div>
        </section>

        <!-- 等待中 -->
        <section
          v-else-if="currentStatus !== 'SUCCESS' && currentStatus !== 'FAILED'"
          class="surface"
        >
          <div class="empty">
            <span class="empty-icon">
              <AppIcon name="loader" :size="30" class="animate-spin" />
            </span>
            <p class="text-sm text-slate-500">正在等待任务完成...</p>
            <p class="text-xs text-slate-400">
              任务完成后将自动显示生成的图片
            </p>
          </div>
        </section>

        <!-- 成功但无结果 -->
        <section
          v-else-if="
            currentStatus === 'SUCCESS' && generatedImages.length === 0
          "
          class="surface"
        >
          <div class="empty">
            <span class="empty-icon">
              <AppIcon name="image" :size="30" />
            </span>
            <p class="text-sm text-slate-500">未找到生成的图片</p>
          </div>
        </section>
      </template>
    </main>

    <ConfirmModal
      :show="showAlertModal"
      :title="alertTitle"
      :message="alertMessage"
      confirm-text="我知道了"
      cancel-text=""
      @confirm="closeAlert"
      @cancel="closeAlert"
    />
  </div>
</template>

<style scoped>
/* 字段块：浅灰圆角块 */
.field-block {
  padding: 16px;
  border-radius: var(--r-md);
  background: var(--ink-50);
  box-shadow: inset 0 0 0 1px rgba(226, 232, 240, 0.8);
}
</style>
