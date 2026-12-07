/**
 * 「再次生成」草稿容器。
 *
 * 历史详情页点击「再次生成」时，把该任务的原始输入（表单字段 + 已上传图片 URL）
 * 放进这个模块级单例，再跳转到对应的生成页；生成页 onMounted 时按 taskType 取出并回填，
 * 取出即清空（避免返回页面时重复回填）。
 *
 * 不走路由 query 的原因：历史记录里的图片 URL 很长，拼进地址栏既不优雅也容易被截断。
 */
import { ref } from "vue";

const draft = ref(null);

/**
 * 写入草稿（由历史详情页在跳转前调用）。
 * @param {object} value 形如 { taskType, ...表单字段, imageUrls: string[] }
 */
export function setRegenerateDraft(value) {
  draft.value = value;
}

/**
 * 取出并清空草稿（由各生成页在 onMounted 调用）。
 * taskType 不匹配时返回 null，不消耗草稿。
 *
 * @param {string} taskType 当前页面的任务类型
 * @returns {object|null}
 */
export function consumeRegenerateDraft(taskType) {
  const current = draft.value;
  if (!current || current.taskType !== taskType) return null;
  draft.value = null;
  return current;
}

/**
 * 用历史记录里的云端图片 URL 生成占位 File。
 *
 * 各生成页的"是否已上传图片"校验与计数都基于 imageFiles / imageFile，
 * 而历史记录只保存了上传后的云端 URL（没有原始 File），因此用占位 File
 * 让校验与计数正常工作；真正提交时用的是 imageUrls，不受影响。
 *
 * @param {string[]} urls
 * @returns {Array<File|object>}
 */
export function createPlaceholderFiles(urls) {
  return (urls || []).map((url, index) => {
    const name = `restored-${index + 1}.png`;
    try {
      return new File([], name, { type: "image/png" });
    } catch {
      // 极少数环境不支持 File 构造函数时退化为普通对象，仅用于计数与校验
      return { name, size: 0, type: "image/png" };
    }
  });
}
