import { describe, expect, it } from "vitest";
import { EMPTY_ASSESSMENT, evaluateAssessment, type AssessmentData } from "@/lib/assessment";

function assessment(overrides: Partial<AssessmentData> = {}): AssessmentData {
  return {
    ...EMPTY_ASSESSMENT,
    femaleEducation: "高中及以下",
    maleEducation: "高中及以下",
    femaleSocial: "无社保",
    maleSocial: "无社保",
    femaleCompany: "没有",
    maleCompany: "没有",
    birthPlan: "无",
    ...overrides,
  };
}

describe("assessment evaluation", () => {
  it("matches hired talent for bachelor education with social insurance", () => {
    const report = evaluateAssessment(assessment({ femaleEducation: "本科", femaleSocial: "有一到五年" }));
    expect(report.routeKey).toBe("hiredTalent");
  });

  it("matches enterprise talent for a qualifying company", () => {
    const report = evaluateAssessment(assessment({ femaleCompany: "有", femaleHolding: "100%", femaleRevenue: "300万以上" }));
    expect(report.routeKey).toBe("enterpriseTalent");
  });

  it("matches self talent without hitting the enterprise threshold", () => {
    const report = evaluateAssessment(assessment({
      femaleEducation: "大专",
      femaleSocial: "六到十年",
      femaleCompany: "有",
      femaleHolding: "51%-80%",
      femaleRevenue: "250到300万",
    }));
    expect(report.routeKey).toBe("selfTalent");
  });

  it("falls back to tax talent when other conditions do not match", () => {
    expect(evaluateAssessment(assessment()).routeKey).toBe("taxTalent");
  });

  it("includes birth services only when processing can finish before the due date", () => {
    const early = evaluateAssessment(assessment({ femaleEducation: "本科", femaleSocial: "有一到五年", birthPlan: "有", pregnancyStage: "备孕中", pregnancyWeeks: 0 }));
    const late = evaluateAssessment(assessment({ femaleEducation: "本科", femaleSocial: "有一到五年", birthPlan: "有", pregnancyStage: "已怀孕六个月以上", pregnancyWeeks: 30 }));
    expect(early.serviceItems.length).toBeGreaterThan(0);
    expect(late.serviceItems).toEqual([]);
  });

  it("keeps the identity-only report when there is no birth plan", () => {
    const report = evaluateAssessment(assessment({ femaleEducation: "本科", femaleSocial: "有一到五年" }));
    expect(report.serviceItems).toEqual([]);
    expect(report.ctaCopy).toContain("香港身份价值全解析手册");
  });
});
