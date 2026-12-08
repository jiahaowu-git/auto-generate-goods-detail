/**
 * 拖拽上传通用逻辑（供各生成页的上传区复用）。
 *
 * 用法：
 *   const { isDragging, handleDragEnter, handleDragOver, handleDragLeave, handleDrop } =
 *     useFileDrop(handleFiles, (message) => showAlert("无法上传", message));
 *
 * 模板：
 *   <div
 *     class="dropzone"
 *     :class="{ 'dropzone-dragging': isDragging }"
 *     @dragenter.prevent="handleDragEnter"
 *     @dragover.prevent="handleDragOver"
 *     @dragleave.prevent="handleDragLeave"
 *     @drop.prevent="handleDrop"
 *   >
 *
 * 说明：
 * - 拖入子元素时会反复触发 dragenter / dragleave，这里用进入深度计数避免高亮闪烁
 * - 只接受图片文件（file.type 以 image/ 开头），其它文件交给 onReject 提示
 */
import { ref } from "vue";

/**
 * @param {(files: File[]) => void|Promise<void>} onFiles 收到图片文件时回调
 * @param {(message: string) => void} [onReject] 拖入的内容里没有图片时回调
 */
export function useFileDrop(onFiles, onReject) {
  const isDragging = ref(false);
  let depth = 0;

  function handleDragEnter(event) {
    event.preventDefault();
    depth += 1;
    isDragging.value = true;
  }

  function handleDragOver(event) {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
    isDragging.value = true;
  }

  function handleDragLeave(event) {
    event.preventDefault();
    depth = Math.max(0, depth - 1);
    if (depth === 0) isDragging.value = false;
  }

  function handleDrop(event) {
    event.preventDefault();
    depth = 0;
    isDragging.value = false;

    const dropped = Array.from(event.dataTransfer?.files || []);
    if (dropped.length === 0) return;

    const images = dropped.filter((file) => file.type.startsWith("image/"));
    if (images.length === 0) {
      if (onReject) onReject("请拖入图片文件（JPG / PNG 等）。");
      return;
    }

    onFiles(images);
  }

  return {
    isDragging,
    handleDragEnter,
    handleDragOver,
    handleDragLeave,
    handleDrop,
  };
}
