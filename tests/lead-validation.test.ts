import { describe, expect, it } from "vitest";
import { validateLeadSubmission } from "@/lib/lead-validation";

const now = Date.parse("2026-07-10T08:00:00.000Z");
const valid = {
  submissionId: "7b36fd30-8ed1-4ef8-a77a-55ab3145f625",
  leadName: "王女士",
  contactType: "微信号",
  contactValue: "wang-contact",
  consent: true,
  website: "",
  formStartedAt: now - 3000,
  assessment: {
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
  },
};

describe("lead validation", () => {
  it("creates a server-computed report snapshot", () => {
    const result = validateLeadSubmission(valid, now);
    expect(result.ok).toBe(true);
    if (result.ok && result.record) expect(result.record.reportRouteKey).toBe("hiredTalent");
  });

  it("requires consent", () => {
    const result = validateLeadSubmission({ ...valid, consent: false }, now);
    expect(result.ok).toBe(false);
  });

  it("rejects invalid assessment choices", () => {
    const result = validateLeadSubmission({ ...valid, assessment: { ...valid.assessment, femaleEducation: "伪造选项" } }, now);
    expect(result.ok).toBe(false);
  });

  it("silently accepts honeypot spam without creating a record", () => {
    const result = validateLeadSubmission({ ...valid, website: "spam.example" }, now);
    expect(result).toEqual({ ok: true, isSpam: true });
  });

  it("rejects submissions that are unrealistically fast", () => {
    const result = validateLeadSubmission({ ...valid, formStartedAt: now - 100 }, now);
    expect(result.ok).toBe(false);
  });
});
