import type { LeadRecord } from "@/db/schema";

export const EXCEL_HEADERS = [
  "提交时间", "称呼", "联系方式类型", "联系方式", "授权状态", "授权时间",
  "女方学历", "男方学历", "女方社保", "男方社保", "女方是否有公司", "女方持股比例", "女方公司营收",
  "男方是否有公司", "男方持股比例", "男方公司营收", "赴港生育计划", "孕育阶段", "孕周",
  "推荐通道", "推荐理由", "办理周期", "参考服务费", "报告核心结论", "服务内容",
] as const;

export function leadToExcelRow(lead: LeadRecord): string[] {
  let services = "";
  try {
    services = (JSON.parse(lead.reportServiceItems) as string[]).join("；");
  } catch {
    services = lead.reportServiceItems;
  }
  return [
    lead.createdAt, lead.leadName, lead.contactType, lead.contactValue, "已同意", lead.consentedAt,
    lead.femaleEducation, lead.maleEducation, lead.femaleSocial, lead.maleSocial,
    lead.femaleCompany, lead.femaleHolding, lead.femaleRevenue,
    lead.maleCompany, lead.maleHolding, lead.maleRevenue,
    lead.birthPlan, lead.pregnancyStage, String(lead.pregnancyWeeks),
    lead.reportRoute, lead.reportReason, lead.reportCycle, lead.reportCost, lead.reportSummary, services,
  ];
}

export function buildExcelSheet(leads: LeadRecord[]) {
  return [
    EXCEL_HEADERS.map((value) => ({ value, fontWeight: "bold" as const, backgroundColor: "#EAF8F0" })),
    ...leads.map((lead) => leadToExcelRow(lead).map((value) => ({ value, type: String }))),
  ];
}
