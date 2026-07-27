# 静态姓名版报告页 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在不改变评估和报告图片导出功能的前提下，把静态网页改为仅收集姓名、完全移除老师微信信息的独立版本。

**Architecture:** 将报告导出提示和图片页脚文案抽成无副作用的 ES 模块，供浏览器页面和 Node 测试共同使用。页面仍是原生 HTML/CSS/JavaScript；姓名仅存在于当前浏览器表单和生成的 PNG 文件名中，不新增任何网络请求或存储。

**Tech Stack:** 原生 HTML、CSS、ES modules、Canvas、Web Share API、Node.js 内置 `node:test`。

## Global Constraints

- 基线必须是轻量静态 `main`，目标分支必须是 `codex/static-name-only-report`。
- `main` 和既有 `https://leoai1988.github.io/hk/` 不得修改或重新发布。
- 页面中不得显示、复制、写入图片或引导添加老师微信。
- 领取弹窗只保留一个必填的姓名 / 称呼字段；不得新增持久化或网络提交。
- 四步评估、报告规则、重新评估、PNG 预览、系统分享、桌面下载与移动端长按保存提示必须继续可用。
- 新公开仓库为 `LeoAI1988/hk-b`，GitHub Pages 目标为 `https://leoai1988.github.io/hk-b/`。

---

## File Structure

- Create: `report-export.js` — 可测试的报告图片页脚和导出状态文案。
- Create: `tests/report-export.test.mjs` — 对导出状态与无微信页脚的 Node 行为测试。
- Modify: `index.html` — 将领取弹窗改为姓名专用的报告图片生成入口，并加载 ES module。
- Modify: `script.js` — 使用导出文案模块，删除微信复制和老师联系流程。
- Modify: `docs/superpowers/specs/2026-07-28-static-name-only-report-design.md` — 无需修改；作为验收依据。

### Task 1: 建立可测试的报告导出文案

**Files:**

- Create: `tests/report-export.test.mjs`
- Create: `report-export.js`

**Interfaces:**

- Produces: `REPORT_IMAGE_FOOTER_LINES: readonly string[]`
- Produces: `getReportImageStatus({ shared: boolean, mobile: boolean }): string`
- Consumes: 无；`script.js` 在 Task 2 导入这两个导出。

- [ ] **Step 1: 写出会失败的行为测试**

```js
import assert from "node:assert/strict";
import test from "node:test";
import { REPORT_IMAGE_FOOTER_LINES, getReportImageStatus } from "../report-export.js";

test("desktop export reports a completed download without a teacher contact", () => {
  assert.equal(getReportImageStatus({ shared: false, mobile: false }), "报告图片已生成并下载。");
});

test("mobile export keeps the long-press save guidance without a teacher contact", () => {
  assert.match(getReportImageStatus({ shared: false, mobile: true }), /长按下方图片/);
});

test("report image footer tells the visitor to save the report and contains no contact route", () => {
  const footer = REPORT_IMAGE_FOOTER_LINES.join(" ");
  assert.match(footer, /保存/);
  assert.doesNotMatch(footer, /微信|老师|HK-hifly8082/);
});
```

- [ ] **Step 2: 运行测试，确认因模块不存在而失败**

Run: `node --test tests/report-export.test.mjs`

Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `report-export.js`.

- [ ] **Step 3: 以最小实现提供导出文案**

```js
export const REPORT_IMAGE_FOOTER_LINES = [
  "请保存这份报告图片，方便随时查看。",
  "评估结果仅供前期参考，具体以材料核验和政策要求为准。",
];

export function getReportImageStatus({ shared, mobile }) {
  if (shared) return "已打开系统保存/分享面板，请选择保存图片或通过系统分享发送。";
  if (mobile) return "报告图片已生成。当前浏览器不支持一键写入相册，请长按下方图片选择保存图片或保存到相册。";
  return "报告图片已生成并下载。";
}
```

- [ ] **Step 4: 运行测试，确认通过**

Run: `node --test tests/report-export.test.mjs`

Expected: PASS with 3 tests and 0 failures.

- [ ] **Step 5: 提交这一可验证单元**

```powershell
git add report-export.js tests/report-export.test.mjs
git commit -m "feat: add name-only report export copy"
```

### Task 2: 接入姓名专用报告图片流程

**Files:**

- Modify: `index.html:160-210` — 去除老师微信卡片、复制按钮和老师联系成功区；保留姓名必填与图片生成按钮；脚本标签改为 `type="module"`。
- Modify: `script.js:1-20` — 导入 `REPORT_IMAGE_FOOTER_LINES` 与 `getReportImageStatus`；删除老师微信常量。
- Modify: `script.js:430-590` — 用模块页脚绘制图片、保留分享/下载、删除剪贴板调用并显示新的导出状态。
- Test: `tests/report-export.test.mjs`

**Interfaces:**

- Consumes: `REPORT_IMAGE_FOOTER_LINES` 和 `getReportImageStatus` from `./report-export.js`.
- Produces: 浏览器中只有姓名字段的图片生成弹窗；PNG 中没有老师微信或联系方式。

- [ ] **Step 1: 记录会被新实现修复的浏览器回归场景**

在本地静态服务中完成四步评估，生成报告并打开领取弹窗。当前基线会显示 `HK-hifly8082`、复制微信按钮，且生成图片后提示“老师微信也已复制”；这与姓名专用流程冲突，记录为预期失败场景。

- [ ] **Step 2: 最小化修改 HTML 与 JavaScript**

在 `index.html` 中把 CTA 改为“生成报告图片”，把弹窗标题改为“生成带姓名的报告图片”，仅保留姓名输入、生成按钮、预览和移动端保存提示。删除微信卡片、两个复制按钮和老师联系成功区。

在 `script.js` 中：删除 `advisorWechat`、`copyAdvisorWechat`、相关 DOM 查询和事件监听；不再调用剪贴板 API；用 `REPORT_IMAGE_FOOTER_LINES` 绘制 Canvas 页脚，用 `getReportImageStatus({ shared, mobile: isMobileBrowser() })` 更新成功状态。保留 `buildReportImage`、`shareReportImage`、`downloadBlob`、预览和文件名逻辑。

- [ ] **Step 3: 运行导出单元测试与 JavaScript 语法检查**

Run: `node --test tests/report-export.test.mjs; node --check script.js; node --check report-export.js`

Expected: PASS with 3 tests, then no syntax errors.

- [ ] **Step 4: 在真实浏览器做静态页面回归**

Run: `node --run serve -- --single --listen 4173 .`

Open: `http://localhost:4173/`

Verify: 完成四步评估后能生成报告；弹窗只有姓名字段且没有微信；填写“王女士”后能显示预览并触发分享或下载；Canvas 页脚与状态提示没有“老师”“微信”或 `HK-hifly8082`；重新评估可回到第一步。

- [ ] **Step 5: 提交页面改动**

```powershell
git add index.html script.js report-export.js tests/report-export.test.mjs
git commit -m "feat: make static report export name-only"
```

### Task 3: 发布独立的 GitHub Pages 站点

**Files:**

- Modify: 无额外页面源文件。
- Test: 已提交的静态站点与 GitHub Pages 线上地址。

**Interfaces:**

- Consumes: `codex/static-name-only-report` 的最终提交。
- Produces: 公开仓库 `LeoAI1988/hk-b` 的 `main` 分支和 `https://leoai1988.github.io/hk-b/`。

- [ ] **Step 1: 创建独立公开仓库**

在已登录的 GitHub 界面创建公开仓库：Owner `LeoAI1988`，Repository name `hk-b`，不初始化 README、`.gitignore` 或 license。

- [ ] **Step 2: 将最终静态提交推送为新仓库的 main**

```powershell
git remote add hk-b https://github.com/LeoAI1988/hk-b.git
git push hk-b HEAD:main
git ls-remote --heads hk-b main
```

Expected: 输出远端 `refs/heads/main` 与本地最终提交一致。

- [ ] **Step 3: 启用 GitHub Pages**

在 `LeoAI1988/hk-b` 的 Settings → Pages 选择 `Deploy from a branch`，Branch 选 `main`，Folder 选 `/(root)`，保存。

- [ ] **Step 4: 验证线上站点和旧站**

Open: `https://leoai1988.github.io/hk-b/` and `https://leoai1988.github.io/hk/`

Expected: `/hk-b/` 显示姓名专用报告图片流程；`/hk/` 仍显示既有原版，两个站点均可访问。

- [ ] **Step 5: 提交发布记录（若发布前没有新源文件变更则跳过）**

不要为了发布创建空提交；报告最终提交 SHA、仓库地址、Pages 状态和线上验证结果。
