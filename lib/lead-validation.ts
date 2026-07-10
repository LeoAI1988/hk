import {
  EMPTY_ASSESSMENT,
  evaluateAssessment,
  normalizeAssessment,
  validateAssessment,
  type AssessmentData,
} from "./assessment";
import type { NewLeadRecord } from "@/db/schema";

export type LeadSubmissionInput = {
  submissionId?: unknown;
  leadName?: unknown;
  contactType?: unknown;
  contactValue?: unknown;
  consent?: unknown;
  website?: unknown;
  formStartedAt?: unknown;
  assessment?: unknown;
};

export type ValidationResult =
  | { ok: true; isSpam: boolean; record?: NewLeadRecord }
  | { ok: false; error: string };

const CONSENT_VERSION = "2026-07";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function validateLeadSubmission(input: LeadSubmissionInput, now = Date.now()): ValidationResult {
  if (text(input.website, 200)) return { ok: true, isSpam: true };

  const submissionId = text(input.submissionId, 64);
  const leadName = text(input.leadName, 50);
  const contactType = text(input.contactType, 10);
  const contactValue = text(input.contactValue, 80);
  const startedAt = Number(input.formStartedAt);

  if (!UUID_PATTERN.test(submissionId)) return { ok: false, error: "提交标识无效，请刷新后重试" };
  if (!leadName) return { ok: false, error: "请填写姓名或称呼" };
  if (!(["微信号", "手机号"] as const).includes(contactType as "微信号" | "手机号")) return { ok: false, error: "联系方式类型无效" };
  if (contactValue.length < 3) return { ok: false, error: "请填写有效的联系方式" };
  if (contactType === "手机号" && !/^\+?[0-9 ()-]{6,24}$/.test(contactValue)) return { ok: false, error: "请填写有效的手机号" };
  if (input.consent !== true) return { ok: false, error: "请先同意信息用途说明" };
  if (!Number.isFinite(startedAt) || startedAt > now || now - startedAt < 1200 || now - startedAt > 24 * 60 * 60 * 1000) {
    return { ok: false, error: "提交过快或页面已过期，请稍后重试" };
  }

  const rawAssessment = input.assessment && typeof input.assessment === "object"
    ? ({ ...EMPTY_ASSESSMENT, ...(input.assessment as Partial<AssessmentData>) } as AssessmentData)
    : EMPTY_ASSESSMENT;
  const assessment = normalizeAssessment({ ...rawAssessment, pregnancyWeeks: Number(rawAssessment.pregnancyWeeks) });
  const assessmentError = validateAssessment(assessment);
  if (assessmentError) return { ok: false, error: assessmentError };
  const report = evaluateAssessment(assessment);
  const createdAt = new Date(now).toISOString();
  return {
    ok: true,
    isSpam: false,
    record: {
      id: crypto.randomUUID(),
      submissionId,
      createdAt,
      leadName,
      contactType,
      contactValue,
      consentVersion: CONSENT_VERSION,
      consentedAt: createdAt,
      ...assessment,
      reportRouteKey: report.routeKey,
      reportRoute: report.route,
      reportReason: report.routeReason,
      reportCycle: report.cycle,
      reportCost: report.cost,
      reportSummary: report.summary,
      reportServiceItems: JSON.stringify(report.serviceItems),
    },
  };
}
