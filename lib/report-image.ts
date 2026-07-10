import type { AssessmentData, AssessmentReport } from "./assessment";

const ADVISOR_WECHAT = "HK-hifly8082";

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines = 99) {
  const chars = Array.from(text || "");
  let line = "";
  let currentY = y;
  let lines = 0;
  for (const char of chars) {
    const testLine = line + char;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines += 1;
      if (lines >= maxLines) {
        ctx.fillText(`${line.slice(0, Math.max(0, line.length - 1))}…`, x, currentY);
        return currentY + lineHeight;
      }
      ctx.fillText(line, x, currentY);
      line = char;
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function infoCard(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, label: string, value: string, note: string) {
  roundedRect(ctx, x, y, width, 168, 28);
  ctx.fillStyle = "rgba(255,255,255,.07)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.12)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#37e38c";
  ctx.font = "700 26px 'Microsoft YaHei','PingFang SC',sans-serif";
  ctx.fillText(label, x + 34, y + 46);
  ctx.fillStyle = "#fff";
  ctx.font = "900 34px 'Microsoft YaHei','PingFang SC',sans-serif";
  wrapText(ctx, value, x + 34, y + 92, width - 68, 38, 2);
  ctx.fillStyle = "rgba(255,255,255,.66)";
  ctx.font = "500 22px 'Microsoft YaHei','PingFang SC',sans-serif";
  wrapText(ctx, note, x + 34, y + 136, width - 68, 28, 1);
}

function companyLine(data: AssessmentData, person: "female" | "male") {
  if (data[`${person}Company`] !== "有") return "无真实经营公司";
  return `${data[`${person}Holding`] || "未填持股"} / ${data[`${person}Revenue`] || "未填营收"}`;
}

function birthLine(data: AssessmentData) {
  if (data.birthPlan !== "有") return "暂无赴港生育计划";
  return `${data.pregnancyStage || "备孕中"}${data.pregnancyWeeks > 0 ? ` / ${data.pregnancyWeeks}周` : ""}`;
}

function toBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("生成图片失败"))), "image/png", 0.96);
  });
}

export async function buildReportImage(report: AssessmentReport, leadName: string) {
  const data = report.assessment;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1900;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("当前浏览器不支持生成图片");

  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, "#263244");
  bg.addColorStop(0.48, "#111820");
  bg.addColorStop(1, "#070a0f");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const glow = ctx.createRadialGradient(930, 160, 20, 930, 160, 430);
  glow.addColorStop(0, "rgba(55,227,140,.22)");
  glow.addColorStop(1, "rgba(55,227,140,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 560);

  ctx.fillStyle = "#37e38c";
  ctx.font = "900 30px 'Microsoft YaHei','PingFang SC',sans-serif";
  ctx.fillText("PRIVATE ASSESSMENT", 72, 96);
  ctx.fillStyle = "#fff";
  ctx.font = "950 62px 'Microsoft YaHei','PingFang SC',sans-serif";
  ctx.fillText("香港身份路径评估报告", 72, 176);
  ctx.fillStyle = "rgba(255,255,255,.72)";
  ctx.font = "500 30px 'Microsoft YaHei','PingFang SC',sans-serif";
  ctx.fillText(`姓名：${leadName}`, 72, 236);
  ctx.fillText(`生成时间：${new Date().toLocaleDateString("zh-CN")}`, 72, 284);

  infoCard(ctx, 72, 350, 936, "推荐通道", report.route, report.routeReason);
  infoCard(ctx, 72, 550, 450, "办理周期", report.cycle, report.cycleNote);
  infoCard(ctx, 558, 550, 450, "参考服务费", report.cost, "具体以材料评估和最终服务方案为准");

  roundedRect(ctx, 72, 760, 936, 380, 32);
  ctx.fillStyle = "rgba(255,255,255,.055)";
  ctx.fill();
  ctx.strokeStyle = "rgba(55,227,140,.22)";
  ctx.stroke();
  ctx.fillStyle = "#37e38c";
  ctx.font = "900 30px 'Microsoft YaHei','PingFang SC',sans-serif";
  ctx.fillText("核心结论", 112, 824);
  ctx.fillStyle = "#fff";
  ctx.font = "500 28px 'Microsoft YaHei','PingFang SC',sans-serif";
  wrapText(ctx, report.summary, 112, 880, 856, 46, 5);

  roundedRect(ctx, 72, 1180, 936, 330, 32);
  ctx.fillStyle = "rgba(255,255,255,.045)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.12)";
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.88)";
  ctx.font = "800 26px 'Microsoft YaHei','PingFang SC',sans-serif";
  ctx.fillText("评估信息", 112, 1244);
  ctx.fillStyle = "rgba(255,255,255,.72)";
  ctx.font = "500 24px 'Microsoft YaHei','PingFang SC',sans-serif";
  const lines = [
    `女方：${data.femaleEducation} / 社保${data.femaleSocial} / ${companyLine(data, "female")}`,
    `男方：${data.maleEducation} / 社保${data.maleSocial} / ${companyLine(data, "male")}`,
    `生育计划：${birthLine(data)}`,
  ];
  let y = 1296;
  for (const line of lines) y = wrapText(ctx, line, 112, y, 856, 36, 2) + 10;

  roundedRect(ctx, 72, 1550, 936, 250, 34);
  ctx.fillStyle = "rgba(55,227,140,.1)";
  ctx.fill();
  ctx.strokeStyle = "rgba(55,227,140,.36)";
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.font = "900 34px 'Microsoft YaHei','PingFang SC',sans-serif";
  ctx.fillText("添加老师获取完整解读", 112, 1616);
  ctx.fillStyle = "rgba(255,255,255,.76)";
  ctx.font = "500 26px 'Microsoft YaHei','PingFang SC',sans-serif";
  wrapText(ctx, "把这张报告图片发送给老师，老师可根据你的评估结果继续确认材料、周期和赴港安排。", 112, 1670, 856, 38, 2);
  ctx.fillStyle = "#37e38c";
  ctx.font = "900 34px 'Microsoft YaHei','PingFang SC',sans-serif";
  ctx.fillText(`老师微信：${ADVISOR_WECHAT}`, 112, 1776);
  return { blob: await toBlob(canvas), dataUrl: canvas.toDataURL("image/png", 0.96) };
}

export function safeFileName(value: string) {
  return value.trim().replace(/[\\/:*?"<>|]/g, "").slice(0, 24) || "客户";
}
