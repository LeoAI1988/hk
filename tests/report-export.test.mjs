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
