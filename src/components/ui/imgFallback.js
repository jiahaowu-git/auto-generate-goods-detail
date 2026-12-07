/**
 * 图片失效兜底（纯展示用途）。
 *
 * 历史记录里的图片 URL 可能已过期 / 被清理，直接渲染会出现浏览器默认的破图图标。
 * 这里提供一个统一的浅色占位图，并在 <img> 的 error 事件里替换，避免破图影响观感。
 *
 * 用法：
 *   import { handleImageError } from "../components/ui/imgFallback";
 *   <img :src="url" @error="handleImageError" />
 */

const PLACEHOLDER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#eef2ff"/>
      <stop offset="1" stop-color="#e2e8f0"/>
    </linearGradient>
  </defs>
  <rect width="240" height="240" fill="url(#g)"/>
  <g fill="none" stroke="#a5b4fc" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="58" y="72" width="124" height="96" rx="14"/>
    <circle cx="96" cy="108" r="10"/>
    <path d="M182 150l-28-28a12 12 0 0 0-17 0L96 164"/>
  </g>
</svg>`;

export const IMAGE_PLACEHOLDER = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  PLACEHOLDER_SVG,
)}`;

/**
 * <img> 的 error 事件处理：替换为占位图，且只替换一次（避免占位图自身失败时死循环）。
 */
export function handleImageError(event) {
  const el = event && event.target;
  if (!el || el.dataset.fallbackApplied === "1") return;
  el.dataset.fallbackApplied = "1";
  el.src = IMAGE_PLACEHOLDER;
}
