<script setup>
import { ref, watch } from "vue";
import { useSettingsStore } from "../stores/settings";
import { useAlertModal } from "../composables/useAlertModal";
import BaseButton from "../components/ui/BaseButton.vue";
import BaseInput from "../components/ui/BaseInput.vue";
import BaseRadio from "../components/ui/BaseRadio.vue";
import ConfirmModal from "../components/ConfirmModal.vue";
import AppIcon from "../components/ui/AppIcon.vue";
import packageJson from "../../package.json";

const settingsStore = useSettingsStore();
const { showAlertModal, alertTitle, alertMessage, showAlert, closeAlert } =
  useAlertModal();

const apiKey = ref(settingsStore.apiKey);
// 站点选择：组件内本地副本（v-model），保存时再同步到 store。
const rhId = ref(settingsStore.rhId);
// 把 store 的 rhSites 映射成 BaseRadio 的 { value, label }。
const rhOptions = settingsStore.rhSites.map((s) => ({
  value: s.id,
  label: s.title,
}));
const goodsDetailWorkflowId = ref(settingsStore.goodsDetailWorkflowId);
const goodsDetailWithoutTextWorkflowId = ref(
  settingsStore.goodsDetailWithoutTextWorkflowId,
);
const imageEditWorkflowId = ref(settingsStore.imageEditWorkflowId);
const singleImageGenerateWorkflowId = ref(
  settingsStore.singleImageGenerateWorkflowId,
);
const multiImageEditWorkflowId = ref(settingsStore.multiImageEditWorkflowId);
const backgroundRemovalWorkflowId = ref(
  settingsStore.backgroundRemovalWorkflowId,
);
const appVersion = packageJson.version;
const appAuthor = packageJson.author;

function saveSettings() {
  settingsStore.setApiKey(apiKey.value);
  settingsStore.setRhId(rhId.value);
  settingsStore.setGoodsDetailWorkflowId(goodsDetailWorkflowId.value);
  settingsStore.setGoodsDetailWithoutTextWorkflowId(
    goodsDetailWithoutTextWorkflowId.value,
  );
  settingsStore.setImageEditWorkflowId(imageEditWorkflowId.value);
  settingsStore.setSingleImageGenerateWorkflowId(
    singleImageGenerateWorkflowId.value,
  );
  settingsStore.setMultiImageEditWorkflowId(multiImageEditWorkflowId.value);
  settingsStore.setBackgroundRemovalWorkflowId(
    backgroundRemovalWorkflowId.value,
  );
  showAlert("保存成功", "配置已保存。");
}

function clearSettings() {
  apiKey.value = "";
  rhId.value = settingsStore.rhId; // 清除时不在 UI 改 rhId，只清 Workflow IDs
  goodsDetailWorkflowId.value = "";
  goodsDetailWithoutTextWorkflowId.value = "";
  imageEditWorkflowId.value = "";
  singleImageGenerateWorkflowId.value = "";
  multiImageEditWorkflowId.value = "";
  backgroundRemovalWorkflowId.value = "";
  settingsStore.clearApiKey();
  settingsStore.clearGoodsDetailWorkflowId();
  settingsStore.clearGoodsDetailWithoutTextWorkflowId();
  settingsStore.clearImageEditWorkflowId();
  settingsStore.clearSingleImageGenerateWorkflowId();
  settingsStore.clearMultiImageEditWorkflowId();
  settingsStore.clearBackgroundRemovalWorkflowId();
  showAlert("清除成功", "配置已清除。");
}

// 监听站点切换：若原值非空（即用户主动切换，而非初次加载），自动清空 API Key。
// 原因：国内站与国际站的 API Key 不互通，留着旧 Key 会导致 base_url 与 Key 不匹配而报错。
watch(rhId, (newValue, oldValue) => {
  if (!oldValue) return; // 初次加载不触发
  if (newValue === oldValue) return; // 没变化
  if (!apiKey.value && !settingsStore.apiKey) return; // 本来就没 Key，不弹打扰
  apiKey.value = "";
  settingsStore.clearApiKey();
  showAlert("已清空 API Key", "站点已切换，请重新填写与站点匹配的 API Key。");
});
</script>

<template>
  <div>

    <main class="page-narrow">
      <div class="page-head">
        <div>
          <h1 class="page-title">API 配置</h1>
          <p class="page-sub">
            配置 RunningHub 站点、API Key 与各模式的工作流 ID
          </p>
        </div>
        <span class="badge badge-neutral">
          <AppIcon name="save" :size="14" />配置仅保存在本地浏览器
        </span>
      </div>

      <!-- 连接 -->
      <section class="surface surface-pad">
        <h2 class="surface-title">
          <AppIcon name="link" :size="18" class="text-indigo-600" />连接
        </h2>

        <div class="space-y-7">
          <BaseRadio
            v-model="rhId"
            :options="rhOptions"
            name="rh-site"
            label="站点选择"
          >
            <template #helper>
              <span class="mt-2 block text-xs text-slate-500">
                切换站点后会立即生效，影响所有后续请求的 base_url。
              </span>
            </template>
          </BaseRadio>

          <BaseInput
            v-model="apiKey"
            type="password"
            icon="key"
            label="RunningHub API Key"
            placeholder="请输入您的 API Key"
          >
            <template #helper>
              <span class="mt-2 block text-xs text-slate-500">
                在
                <a
                  :href="settingsStore.getCurrentBaseUrl()"
                  target="_blank"
                  class="font-semibold text-indigo-600 hover:underline"
                  >RunningHub</a
                >
                获取您的 API Key
              </span>
            </template>
          </BaseInput>
        </div>
      </section>

      <!-- 工作流 ID -->
      <section class="surface surface-pad mt-6">
        <h2 class="surface-title">
          <AppIcon name="layers" :size="18" class="text-indigo-600" />工作流 ID
        </h2>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <BaseInput
            v-model="goodsDetailWorkflowId"
            icon="layers"
            label="商品详情 Workflow ID"
            placeholder="请输入工作流 ID"
          >
            <template #helper>
              <span class="mt-2 block text-xs text-slate-500">
                在
                <a
                  :href="settingsStore.getCurrentBaseUrl()"
                  target="_blank"
                  class="font-semibold text-indigo-600 hover:underline"
                  >RunningHub</a
                >
                平台的工作流模板中获取，用于生成商品详情页
              </span>
            </template>
          </BaseInput>

          <BaseInput
            v-model="goodsDetailWithoutTextWorkflowId"
            icon="file-text"
            label="无文字商品详情 Workflow ID"
            placeholder="请输入工作流 ID"
          >
            <template #helper>
              <span class="mt-2 block text-xs text-slate-500">
                在
                <a
                  :href="settingsStore.getCurrentBaseUrl()"
                  target="_blank"
                  class="font-semibold text-indigo-600 hover:underline"
                  >RunningHub</a
                >
                平台的工作流模板中获取，用于生成无文字商品详情图
              </span>
            </template>
          </BaseInput>

          <BaseInput
            v-model="imageEditWorkflowId"
            icon="brush"
            label="单图编辑 Workflow ID"
            placeholder="请输入工作流 ID"
          >
            <template #helper>
              <span class="mt-2 block text-xs text-slate-500">
                在
                <a
                  :href="settingsStore.getCurrentBaseUrl()"
                  target="_blank"
                  class="font-semibold text-indigo-600 hover:underline"
                  >RunningHub</a
                >
                平台的工作流模板中获取，用于单图编辑
              </span>
            </template>
          </BaseInput>

          <BaseInput
            v-model="singleImageGenerateWorkflowId"
            icon="sparkles"
            label="单图生成 Workflow ID"
            placeholder="请输入工作流 ID"
          >
            <template #helper>
              <span class="mt-2 block text-xs text-slate-500">
                在
                <a
                  :href="settingsStore.getCurrentBaseUrl()"
                  target="_blank"
                  class="font-semibold text-indigo-600 hover:underline"
                  >RunningHub</a
                >
                平台的工作流模板中获取，用于单图生成
              </span>
            </template>
          </BaseInput>

          <BaseInput
            v-model="multiImageEditWorkflowId"
            icon="images"
            label="多图编辑 Workflow ID"
            placeholder="请输入工作流 ID"
          >
            <template #helper>
              <span class="mt-2 block text-xs text-slate-500">
                在
                <a
                  :href="settingsStore.getCurrentBaseUrl()"
                  target="_blank"
                  class="font-semibold text-indigo-600 hover:underline"
                  >RunningHub</a
                >
                平台的工作流模板中获取，用于多图编辑
              </span>
            </template>
          </BaseInput>

          <BaseInput
            v-model="backgroundRemovalWorkflowId"
            icon="eraser"
            label="移除背景 Workflow ID"
            placeholder="请输入工作流 ID"
          >
            <template #helper>
              <span class="mt-2 block text-xs text-slate-500">
                在
                <a
                  :href="settingsStore.getCurrentBaseUrl()"
                  target="_blank"
                  class="font-semibold text-indigo-600 hover:underline"
                  >RunningHub</a
                >
                平台的工作流模板中获取，用于移除图片背景
              </span>
            </template>
          </BaseInput>
        </div>
      </section>

      <!-- 底部操作区 -->
      <div class="mt-6 flex flex-col sm:flex-row gap-4">
        <BaseButton
          variant="primary"
          size="lg"
          class="flex-1"
          @click="saveSettings"
        >
          <AppIcon name="save" :size="18" />保存配置
        </BaseButton>
        <BaseButton variant="secondary" size="lg" @click="clearSettings">
          <AppIcon name="trash" :size="18" />清除
        </BaseButton>
      </div>

      <!-- 关于 -->
      <section class="surface surface-pad mt-6">
        <h2 class="surface-title">
          <AppIcon name="info" :size="18" class="text-indigo-600" />关于
        </h2>

        <div class="space-y-2 text-sm text-slate-600">
          <p class="flex items-center gap-2">
            <AppIcon name="tag" :size="15" class="text-slate-400" />版本：v{{
              appVersion
            }}
          </p>
          <p class="flex items-center gap-2">
            <AppIcon name="user" :size="15" class="text-slate-400" />作者：{{
              appAuthor
            }}
          </p>
          <p class="flex items-center gap-2">
            <AppIcon name="external" :size="15" class="text-slate-400" />GitHub：
            <a
              href="https://github.com/jiahaowu-git"
              target="_blank"
              class="font-semibold text-indigo-600 hover:underline"
            >
              https://github.com/jiahaowu-git
            </a>
          </p>
        </div>
      </section>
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
