export const REPORT_IMAGE_FOOTER_LINES = [
  "请保存这份报告图片，方便随时查看。",
  "评估结果仅供前期参考，具体以材料核验和政策要求为准。",
];

export function getReportImageStatus({ shared, mobile }) {
  if (shared) return "已打开系统保存/分享面板，请选择保存图片或通过系统分享发送。";
  if (mobile) return "报告图片已生成。当前浏览器不支持一键写入相册，请长按下方图片选择保存图片或保存到相册。";
  return "报告图片已生成并下载。";
}
