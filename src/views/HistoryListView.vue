<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { useRouter } from "vue-router";
import { useHistoryStore } from "../stores/settings";
import ConfirmModal from "../components/ConfirmModal.vue";
import AppIcon from "../components/ui/AppIcon.vue";
import BaseButton from "../components/ui/BaseButton.vue";
import BaseIconButton from "../components/ui/BaseIconButton.vue";
import { handleImageError } from "../components/ui/imgFallback";

const historyStore = useHistoryStore();
const router = useRouter();

// 弹窗状态：确认清空 / 确认删除 / 错误提示
const showClearModal = ref(false);
const showDeleteModal = ref(false);
const pendingDeleteId = ref(null);
const showErrorModal = ref(false);
const errorModalMessage = ref("");

// 挂载时从 IndexedDB 异步加载历史记录
onMounted(async () => {
  await historyStore.ensureLoaded();
});

function goToDetail(taskId) {
  router.push(`/history/${taskId}`);
}

function clearAll() {
  showClearModal.value = true;
}

async function handleConfirmClear() {
  showClearModal.value = false;
  try {
    await historyStore.clearHistory();
  } catch (err) {
    errorModalMessage.value = `清空失败：${err.message || err}`;
    showErrorModal.value = true;
  }
}

function deleteItem(id, event) {
  event.stopPropagation();
  pendingDeleteId.value = id;
  showDeleteModal.value = true;
}

async function handleConfirmDelete() {
  showDeleteModal.value = false;
  const id = pendingDeleteId.value;
  pendingDeleteId.value = null;
  if (id == null) return;
  try {
    await historyStore.deleteHistory(id);
  } catch (err) {
    errorModalMessage.value = `删除失败：${err.message || err}`;
    showErrorModal.value = true;
  }
}

function cancelDelete() {
  showDeleteModal.value = false;
  pendingDeleteId.value = null;
}

function truncateText(text, maxLength = 20) {
  if (!text) return "";
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + "...";
}

function getTaskName(item) {
  if (item.taskType === "background-removal") return "移除背景";
  if (item.taskType === "single-image-generate") {
    return truncateText(item.prompt, 20) || "未命名";
  }
  if (item.taskType === "multi-image-edit") {
    return truncateText(item.prompt, 20) || "未命名";
  }
  return item.goods_name || "未命名";
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusText(status) {
  const statusMap = {
    QUEUED: "排队中",
    RUNNING: "运行中",
    SUCCESS: "已完成",
    FAILED: "失败",
  };
  return statusMap[status] || status;
}

function getStatusColor(status) {
  const colorMap = {
    QUEUED: "badge-warn",
    RUNNING: "badge-info",
    SUCCESS: "badge-ok",
    FAILED: "badge-danger",
  };
  return colorMap[status] || "badge-neutral";
}

function getTaskTypeText(taskType) {
  if (taskType === "image-edit") return "单图编辑";
  if (taskType === "single-image-generate") return "单图生成";
  if (taskType === "multi-image-edit") return "多图编辑";
  if (taskType === "generate-without-text") return "生成详情页-无字";
  if (taskType === "generate") return "生成详情页";
  if (taskType === "background-removal") return "移除背景";
  return "生成详情页";
}

function getTaskTypeColor(taskType) {
  if (taskType === "image-edit") return "badge-violet";
  if (taskType === "single-image-generate") return "badge-ok";
  if (taskType === "multi-image-edit") return "badge-teal";
  if (taskType === "generate-without-text") return "badge-cyan";
  if (taskType === "background-removal") return "badge-pink";
  return "badge-brand";
}

/* ---------------- 统计展示（纯展示用，全部由 historyList 派生） ---------------- */

// 统计区展示顺序（与各生成页一致）
const TASK_TYPE_KEYS = [
  "generate",
  "generate-without-text",
  "single-image-generate",
  "multi-image-edit",
  "image-edit",
  "background-removal",
];

// 分布图配色：品牌色系
const TASK_TYPE_CHART_COLORS = {
  generate: "#4f46e5",
  "generate-without-text": "#7c3aed",
  "single-image-generate": "#0ea5e9",
  "multi-image-edit": "#10b981",
  "image-edit": "#f59e0b",
  "background-removal": "#ec4899",
};

const totalTaskCount = computed(() => historyStore.historyList.length);

const successTaskCount = computed(
  () =>
    historyStore.historyList.filter((item) => item.status === "SUCCESS").length,
);

const runningTaskCount = computed(
  () =>
    historyStore.historyList.filter(
      (item) => item.status === "QUEUED" || item.status === "RUNNING",
    ).length,
);

const successRateText = computed(() => {
  if (totalTaskCount.value === 0) return "—";
  return `${Math.round((successTaskCount.value / totalTaskCount.value) * 100)}%`;
});

// 任务类型分布：[{ key, label, count, percent, color }]
const taskTypeDistribution = computed(() => {
  const list = historyStore.historyList;
  const total = list.length;
  if (total === 0) return [];
  return TASK_TYPE_KEYS.map((key) => {
    const count = list.filter((item) => item.taskType === key).length;
    return {
      key,
      label: getTaskTypeText(key),
      count,
      percent: Number(((count / total) * 100).toFixed(1)),
      color: TASK_TYPE_CHART_COLORS[key],
    };
  }).filter((segment) => segment.count > 0);
});

/* ---------------- 分页（每页 9 条） ---------------- */

const PAGE_SIZE = 9;
const currentPage = ref(1);

const totalPages = computed(() =>
  Math.max(1, Math.ceil(historyStore.historyList.length / PAGE_SIZE)),
);

// 当前页展示的记录
const pagedList = computed(() => {
  const start = (currentPage.value - 1) * PAGE_SIZE;
  return historyStore.historyList.slice(start, start + PAGE_SIZE);
});

// 页码窗口：最多 5 个，当前页尽量居中
const pageNumbers = computed(() => {
  const total = totalPages.value;
  const maxVisible = 5;
  if (total <= maxVisible) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  let start = Math.max(1, currentPage.value - Math.floor(maxVisible / 2));
  if (start + maxVisible - 1 > total) start = total - maxVisible + 1;
  return Array.from({ length: maxVisible }, (_, i) => start + i);
});

const showEdgeButtons = computed(() => totalPages.value > 5);

function goToPage(page) {
  const target = Math.min(Math.max(1, page), totalPages.value);
  if (target === currentPage.value) return;
  currentPage.value = target;
  // 翻页后回到页面顶部，避免停留在列表下半部看不到新一页
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// 记录数变化（删除 / 清空）后修正越界页码
watch(totalPages, (max) => {
  if (currentPage.value > max) currentPage.value = max;
});
</script>

<template>
  <div>

    <main class="page">
      <div class="page-head">
        <div>
          <h1 class="page-title">历史生图记录</h1>
          <p class="page-sub">
            所有提交过的生图任务都保存在本地浏览器，点击卡片查看任务详情与结果图
          </p>
        </div>
        <BaseButton
          v-if="historyStore.isReady && historyStore.historyList.length > 0"
          type="button"
          @click="clearAll"
          variant="ghost"
          size="sm"
          class="text-red-600"
        >
          <AppIcon name="trash" :size="16" />清空全部
        </BaseButton>
      </div>

      <!-- 统计区：仅展示，全部由 historyList 派生 -->
      <section
        v-if="historyStore.isReady && historyStore.historyList.length > 0"
        class="mb-6 space-y-4"
      >
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="stat">
            <span class="stat-label">总任务数</span>
            <span class="stat-value">{{ totalTaskCount }}</span>
            <span class="stat-foot">本地保存的全部记录</span>
          </div>
          <div class="stat">
            <span class="stat-label">已完成</span>
            <span class="stat-value text-emerald-600">{{
              successTaskCount
            }}</span>
            <span class="stat-foot">状态为 SUCCESS</span>
          </div>
          <div class="stat">
            <span class="stat-label">进行中</span>
            <span class="stat-value text-sky-600">{{ runningTaskCount }}</span>
            <span class="stat-foot">排队中 + 运行中</span>
          </div>
          <div class="stat">
            <span class="stat-label">成功率</span>
            <span class="stat-value text-indigo-600">{{ successRateText }}</span>
            <span class="stat-foot">已完成 / 总任务数</span>
          </div>
        </div>

        <div class="surface surface-pad">
          <h2 class="surface-title">
            <AppIcon name="pie-chart" :size="18" class="text-indigo-600" />任务类型分布
          </h2>
          <div class="meter">
            <span
              v-for="segment in taskTypeDistribution"
              :key="segment.key"
              :style="{ width: segment.percent + '%', background: segment.color }"
              :title="`${segment.label}：${segment.count} 个（${segment.percent}%）`"
            ></span>
          </div>
          <div class="meter-legend">
            <span v-for="segment in taskTypeDistribution" :key="segment.key">
              <i :style="{ background: segment.color }"></i>
              {{ segment.label }} · {{ segment.count }}（{{ segment.percent }}%）
            </span>
          </div>
        </div>
      </section>

      <!-- 加载中：骨架卡片 -->
      <div
        v-if="!historyStore.isReady"
        class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
      >
        <div v-for="n in 6" :key="n" class="surface surface-pad">
          <div class="flex items-center gap-2 mb-4">
            <div class="skeleton h-5 w-20"></div>
            <div class="skeleton h-5 w-16"></div>
          </div>
          <div class="skeleton h-6 w-2/3 mb-3"></div>
          <div class="skeleton h-4 w-full mb-2"></div>
          <div class="skeleton h-4 w-4/5 mb-5"></div>
          <div class="skeleton h-12 w-full"></div>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-else-if="historyStore.historyList.length === 0" class="surface">
        <div class="empty">
          <span class="empty-icon">
            <AppIcon name="inbox" :size="30" />
          </span>
          <h3 class="text-lg font-semibold text-slate-700">暂无历史记录</h3>
          <p class="text-sm text-slate-500">开始生图后，记录会显示在这里</p>
          <router-link to="/" class="btn btn-primary btn-md mt-2">
            <AppIcon name="sparkles" :size="16" />去生成
          </router-link>
        </div>
      </div>

      <!-- 列表 -->
      <div
        v-else
        class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
      >
        <article
          v-for="item in pagedList"
          :key="item.id"
          @click="goToDetail(item.taskId)"
          class="surface history-card cursor-pointer p-5 flex flex-col gap-4"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="flex gap-2 flex-wrap">
              <span :class="['badge', getTaskTypeColor(item.taskType)]">
                {{ getTaskTypeText(item.taskType) }}
              </span>
              <span :class="['badge', getStatusColor(item.status)]">
                {{ getStatusText(item.status) }}
              </span>
            </div>
            <BaseIconButton
              variant="ghost"
              size="md"
              label="删除这条记录"
              @click="deleteItem(item.id, $event)"
            />
          </div>

          <template v-if="item.taskType === 'image-edit'">
            <h3 class="text-base font-bold text-slate-800">单图编辑</h3>
            <div class="space-y-2 text-sm text-slate-600">
              <div v-if="item.editContent" class="truncate-2">
                <span class="font-semibold text-slate-700">修改内容：</span
                >{{ item.editContent }}
              </div>
            </div>
          </template>
          <template
            v-else-if="
              item.taskType === 'single-image-generate' ||
              item.taskType === 'multi-image-edit'
            "
          >
            <h3
              class="text-base font-bold text-slate-800 truncate"
              :title="item.prompt"
            >
              {{ truncateText(item.prompt, 20) || "未命名" }}
            </h3>

            <div class="space-y-2 text-sm text-slate-600">
              <div v-if="item.prompt" class="truncate-2">
                <span class="font-semibold text-slate-700">用户提示：</span
                >{{ item.prompt }}
              </div>
            </div>
          </template>
          <template v-else-if="item.taskType === 'background-removal'">
            <h3 class="text-base font-bold text-slate-800">移除背景</h3>
            <div class="space-y-2 text-sm text-slate-600">
              <div v-if="item.prompt" class="truncate-2">
                <span class="font-semibold text-slate-700"
                  >主体/产品 (英文)：</span
                >{{ item.prompt }}
              </div>
            </div>
          </template>
          <template v-else>
            <h3 class="text-base font-bold text-slate-800 truncate">
              {{ item.goods_name || "未命名" }}
            </h3>

            <div class="space-y-2 text-sm text-slate-600">
              <div v-if="item.brand_name">
                <span class="font-semibold text-slate-700">品牌：</span
                >{{ item.brand_name }}
              </div>
              <div v-if="item.target_audience">
                <span class="font-semibold text-slate-700">人群：</span
                >{{ item.target_audience }}
              </div>
              <div v-if="item.theme">
                <span class="font-semibold text-slate-700">主题：</span
                >{{ item.theme }}
              </div>
            </div>
          </template>

          <div
            v-if="item.imageUrls && item.imageUrls.length > 0"
            class="flex gap-2 overflow-hidden"
          >
            <img
              v-for="(url, index) in item.imageUrls.slice(0, 4)"
              :key="index"
              :src="url"
              @error="handleImageError"
              class="w-12 h-12 object-cover rounded-lg border border-slate-200 bg-slate-50"
            />
            <div
              v-if="item.imageUrls.length > 4"
              class="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center text-xs font-semibold text-slate-500"
            >
              +{{ item.imageUrls.length - 4 }}
            </div>
          </div>

          <div class="divider"></div>

          <div class="flex justify-between items-center gap-3 text-xs text-slate-400">
            <span class="truncate flex items-center gap-1">
              <AppIcon name="hash" :size="12" />{{ item.taskId }}
            </span>
            <span class="flex items-center gap-1 shrink-0">
              <AppIcon name="calendar" :size="12" />{{
                formatDate(item.createdAt)
              }}
            </span>
          </div>
        </article>
      </div>

      <!-- 分页导航：仅在记录数超过一页时显示 -->
      <nav
        v-if="historyStore.isReady && totalTaskCount > PAGE_SIZE"
        class="pagination"
        aria-label="分页导航"
      >
        <span class="pagination-info">
          共 {{ totalTaskCount }} 条 · 第 {{ currentPage }} / {{ totalPages }} 页
        </span>

        <div class="pagination-controls">
          <BaseButton
            v-if="showEdgeButtons"
            variant="secondary"
            size="sm"
            class="pagination-num"
            :disabled="currentPage === 1"
            aria-label="第一页"
            @click="goToPage(1)"
          >
            <AppIcon name="arrow-left" :size="14" /><AppIcon
              name="arrow-left"
              :size="14"
            />
          </BaseButton>

          <BaseButton
            variant="secondary"
            size="sm"
            :disabled="currentPage === 1"
            aria-label="上一页"
            @click="goToPage(currentPage - 1)"
          >
            <AppIcon name="arrow-left" :size="14" />上一页
          </BaseButton>

          <BaseButton
            v-for="page in pageNumbers"
            :key="page"
            :variant="page === currentPage ? 'primary' : 'secondary'"
            size="sm"
            class="pagination-num"
            :aria-label="`第 ${page} 页`"
            :aria-current="page === currentPage ? 'page' : undefined"
            @click="goToPage(page)"
          >
            {{ page }}
          </BaseButton>

          <BaseButton
            variant="secondary"
            size="sm"
            :disabled="currentPage === totalPages"
            aria-label="下一页"
            @click="goToPage(currentPage + 1)"
          >
            下一页<AppIcon name="arrow-right" :size="14" />
          </BaseButton>

          <BaseButton
            v-if="showEdgeButtons"
            variant="secondary"
            size="sm"
            class="pagination-num"
            :disabled="currentPage === totalPages"
            aria-label="最后一页"
            @click="goToPage(totalPages)"
          >
            <AppIcon name="arrow-right" :size="14" /><AppIcon
              name="arrow-right"
              :size="14"
            />
          </BaseButton>
        </div>
      </nav>
    </main>

    <ConfirmModal
      :show="showClearModal"
      title="清空确认"
      message="确定要清空所有历史记录吗？此操作不可恢复。"
      confirm-text="清空"
      cancel-text="取消"
      @confirm="handleConfirmClear"
      @cancel="showClearModal = false"
    />

    <ConfirmModal
      :show="showDeleteModal"
      title="删除确认"
      message="确定要删除这条历史记录吗？"
      confirm-text="删除"
      cancel-text="取消"
      @confirm="handleConfirmDelete"
      @cancel="cancelDelete"
    />

    <ConfirmModal
      :show="showErrorModal"
      title="操作失败"
      :message="errorModalMessage"
      confirm-text="知道了"
      cancel-text=""
      @confirm="showErrorModal = false"
      @cancel="showErrorModal = false"
    />
  </div>
</template>

<style scoped>
.history-card {
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    border-color 0.2s ease;
}

.history-card:hover {
  transform: translateY(-3px);
  border-color: rgba(165, 180, 252, 0.9);
  box-shadow: var(--shadow-lg);
}

/* 分页导航 */
.pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 24px;
  padding: 12px 16px;
  border-radius: var(--r-lg);
  background: linear-gradient(
    180deg,
    var(--glass-strong),
    var(--glass)
  );
  border: 1px solid var(--glass-border);
  backdrop-filter: blur(18px) saturate(140%);
  -webkit-backdrop-filter: blur(18px) saturate(140%);
  box-shadow: var(--shadow-sm);
}

.pagination-info {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink-500);
}

.pagination-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.pagination-num {
  min-width: 38px;
  padding: 0 10px;
}

@media (max-width: 640px) {
  .pagination {
    justify-content: center;
  }

  .pagination-info {
    width: 100%;
    text-align: center;
  }

  .pagination-controls {
    justify-content: center;
  }
}
</style>
