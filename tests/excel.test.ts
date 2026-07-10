import { describe, expect, it } from "vitest";
import { EXCEL_HEADERS, buildExcelSheet, leadToExcelRow } from "@/lib/excel";
import type { LeadRecord } from "@/db/schema";

function lead(id: string, name: string): LeadRecord {
  return {
    id,
    submissionId: `submission-${id}`,
    createdAt: "2026-07-10T08:00:00.000Z",
    leadName: name,
    contactType: "微信号",
    contactValue: `${name}-wechat`,
    consentVersion: "2026-07",
    consentedAt: "2026-07-10T08:00:00.000Z",
    femaleEducation: "本科",
    maleEducation: "大专",
    femaleSocial: "有一到五年",
    maleSocial: "无社保",
    femaleCompany: "没有",
    femaleHolding: "",
    femaleRevenue: "",
    maleCompany: "没有",
    maleHolding: "",
    maleRevenue: "",
    birthPlan: "无",
    pregnancyStage: "",
    pregnancyWeeks: 0,
    reportRouteKey: "hiredTalent",
    reportRoute: "他雇专才通道（输入内地人才计划）",
    reportReason: "测试理由",
    reportCycle: "2~3个月",
    reportCost: "折扣价 54.8 万",
    reportSummary: "测试结论",
    reportServiceItems: "[]",
  };
}

describe("Excel export mapping", () => {
  it("writes every requested form and report field", () => {
    const row = leadToExcelRow(lead("1", "王女士"));
    expect(row).toHaveLength(EXCEL_HEADERS.length);
    expect(row).toContain("王女士");
    expect(row).toContain("他雇专才通道（输入内地人才计划）");
  });

  it("contains only the leads passed by the selected-id query", () => {
    const sheet = buildExcelSheet([lead("2", "李女士")]);
    expect(sheet).toHaveLength(2);
    expect(JSON.stringify(sheet)).toContain("李女士");
    expect(JSON.stringify(sheet)).not.toContain("王女士");
  });
});
