export const EDUCATION_OPTIONS = ["本科以上", "本科", "大专", "高中及以下"] as const;
export const SOCIAL_OPTIONS = ["无社保", "有一到五年", "六到十年", "十一到二十年"] as const;
export const COMPANY_OPTIONS = ["有", "没有"] as const;
export const HOLDING_OPTIONS = ["50%以下", "51%-80%", "80%-99%", "100%"] as const;
export const REVENUE_OPTIONS = ["250万以下", "250到300万", "300万以上"] as const;
export const BIRTH_PLAN_OPTIONS = ["有", "无"] as const;
export const PREGNANCY_STAGE_OPTIONS = ["备孕中", "已怀孕三个月", "已怀孕六个月", "已怀孕六个月以上"] as const;

export type AssessmentData = {
  femaleEducation: string;
  maleEducation: string;
  femaleSocial: string;
  maleSocial: string;
  femaleCompany: string;
  femaleHolding: string;
  femaleRevenue: string;
  maleCompany: string;
  maleHolding: string;
  maleRevenue: string;
  birthPlan: string;
  pregnancyStage: string;
  pregnancyWeeks: number;
};

export type AssessmentReport = {
  title: string;
  summary: string;
  routeKey: string;
  route: string;
  routeReason: string;
  cycle: string;
  cycleNote: string;
  cost: string;
  originalFee: string;
  serviceItems: string[];
  ctaTitle: string;
  ctaCopy: string;
  assessment: AssessmentData;
};

export const EMPTY_ASSESSMENT: AssessmentData = {
  femaleEducation: "",
  maleEducation: "",
  femaleSocial: "",
  maleSocial: "",
  femaleCompany: "",
  femaleHolding: "",
  femaleRevenue: "",
  maleCompany: "",
  maleHolding: "",
  maleRevenue: "",
  birthPlan: "",
  pregnancyStage: "",
  pregnancyWeeks: 0,
};

const bachelorEducations = new Set(["本科以上", "本科"]);
const hasOneYearSocialValues = new Set(["有一到五年", "六到十年", "十一到二十年"]);
const hasFiveYearSocialValues = new Set(["六到十年", "十一到二十年"]);
const revenueAtLeast250Values = new Set(["250到300万", "300万以上"]);

const programs = {
  hiredTalent: {
    route: "他雇专才通道（输入内地人才计划）",
    cycle: "2~3个月",
    processingMaxMonths: 3,
    approvalRate: "100%",
    fee: "折扣价 54.8 万",
    feeValue: 54.8,
    originalFee: "原价 65 万",
  },
  enterpriseTalent: {
    route: "高才通A类企业通道",
    cycle: "4~6个月",
    processingMaxMonths: 6,
    approvalRate: "100%",
    fee: "折扣价 24.8 万",
    feeValue: 24.8,
    originalFee: "原价 35 万",
  },
  selfTalent: {
    route: "自雇专才通道（输入内地人才计划）",
    cycle: "6~10个月",
    processingMaxMonths: 10,
    approvalRate: "98.5%",
    fee: "折扣价 29.8 万",
    feeValue: 29.8,
    originalFee: "原价 40 万",
  },
  taxTalent: {
    route: "高才通A类个税通道",
    cycle: "2~3个月",
    processingMaxMonths: 3,
    approvalRate: "100%",
    fee: "折扣价 78.8 万",
    feeValue: 78.8,
    originalFee: "市场价 100 万",
  },
};

type Program = (typeof programs)[keyof typeof programs] & { reason: string; matchKey: string };

export const birthServiceItems = [
  "夫妻双方香港身份证",
  "预约医院、医生、建档",
  "预约产检",
  "香港专人陪同",
  "办理《预约分娩服务确认书》",
  "孩子出生后办理港宝证件五件套（出生纸、回乡证、特区护照、回港证、香港身份证）",
  "对接深圳月子中心",
  "深港两地车接送",
];

export function normalizeAssessment(input: AssessmentData): AssessmentData {
  return {
    ...input,
    femaleHolding: input.femaleCompany === "有" ? input.femaleHolding : "",
    femaleRevenue: input.femaleCompany === "有" ? input.femaleRevenue : "",
    maleHolding: input.maleCompany === "有" ? input.maleHolding : "",
    maleRevenue: input.maleCompany === "有" ? input.maleRevenue : "",
    pregnancyStage: input.birthPlan === "有" ? input.pregnancyStage : "",
    pregnancyWeeks: input.birthPlan === "有" ? Math.min(40, Math.max(0, Number(input.pregnancyWeeks) || 0)) : 0,
  };
}

export function validateAssessment(data: AssessmentData): string | null {
  const allowed = (value: string, options: readonly string[]) => options.includes(value);
  if (!allowed(data.femaleEducation, EDUCATION_OPTIONS) || !allowed(data.maleEducation, EDUCATION_OPTIONS)) return "学历选项无效";
  if (!allowed(data.femaleSocial, SOCIAL_OPTIONS) || !allowed(data.maleSocial, SOCIAL_OPTIONS)) return "社保选项无效";
  if (!allowed(data.femaleCompany, COMPANY_OPTIONS) || !allowed(data.maleCompany, COMPANY_OPTIONS)) return "公司选项无效";
  for (const person of ["female", "male"] as const) {
    if (data[`${person}Company`] === "有") {
      if (!allowed(data[`${person}Holding`], HOLDING_OPTIONS) || !allowed(data[`${person}Revenue`], REVENUE_OPTIONS)) return "公司资料不完整";
    }
  }
  if (!allowed(data.birthPlan, BIRTH_PLAN_OPTIONS)) return "赴港生育计划选项无效";
  if (data.birthPlan === "有" && !allowed(data.pregnancyStage, PREGNANCY_STAGE_OPTIONS)) return "孕育阶段选项无效";
  if (!Number.isInteger(data.pregnancyWeeks) || data.pregnancyWeeks < 0 || data.pregnancyWeeks > 40) return "孕周必须在 0 到 40 之间";
  return null;
}

function buildProfiles(data: AssessmentData) {
  return [
    { label: "女方", education: data.femaleEducation, social: data.femaleSocial, company: data.femaleCompany, holding: data.femaleHolding, revenue: data.femaleRevenue },
    { label: "男方", education: data.maleEducation, social: data.maleSocial, company: data.maleCompany, holding: data.maleHolding, revenue: data.maleRevenue },
  ].map((profile) => ({
    ...profile,
    isBachelorOrAbove: bachelorEducations.has(profile.education),
    isCollege: profile.education === "大专",
    isLowEducation: profile.education === "高中及以下",
    hasOneYearSocial: hasOneYearSocialValues.has(profile.social),
    hasFiveYearSocial: hasFiveYearSocialValues.has(profile.social),
    hasCompany: profile.company === "有",
    revenueAtLeast250: revenueAtLeast250Values.has(profile.revenue),
    revenueAtLeast300: profile.revenue === "300万以上",
  }));
}

function matchedPrograms(data: AssessmentData): { candidates: Program[]; profiles: ReturnType<typeof buildProfiles> } {
  const profiles = buildProfiles(data);
  const candidates: Program[] = [];
  const hiredApplicant = profiles.find((profile) => profile.isBachelorOrAbove && profile.hasOneYearSocial);
  if (hiredApplicant) candidates.push({ ...programs.hiredTalent, reason: `${hiredApplicant.label}有本科或以上学历，并且有一年或以上社保，优先推荐他雇专才通道。`, matchKey: "hiredTalent" });

  const enterpriseApplicant =
    profiles.find((profile) => profile.hasCompany && profile.holding === "100%" && profile.revenueAtLeast250) ||
    profiles.find((profile) => profile.hasCompany && profile.holding === "80%-99%" && profile.revenueAtLeast250) ||
    profiles.find((profile) => profile.hasCompany && profile.holding === "51%-80%" && profile.revenueAtLeast300);
  if (enterpriseApplicant) candidates.push({ ...programs.enterpriseTalent, reason: `${enterpriseApplicant.label}名下有真实经营公司，持股比例和近一年营收符合高才通A类企业通道条件。`, matchKey: "enterpriseTalent" });

  const selfApplicant = profiles.find((profile, index) => {
    const spouse = profiles[index === 0 ? 1 : 0];
    return profile.isCollege && spouse.isLowEducation && profile.hasFiveYearSocial && profile.hasCompany && profile.revenueAtLeast250;
  });
  if (selfApplicant) candidates.push({ ...programs.selfTalent, reason: `${selfApplicant.label}为大专学历，有5年以上社保，名下有真实经营公司且近一年营收大于250万，优先推荐自雇专才通道。`, matchKey: "selfTalent" });
  return { candidates, profiles };
}

export function getDueMonths(data: AssessmentData): number | null {
  if (Number(data.pregnancyWeeks) > 0) return Math.max(1, Math.round((40 - Math.min(Number(data.pregnancyWeeks), 40)) / 4.5));
  return ({ "备孕中": 12, "已怀孕三个月": 6, "已怀孕六个月": 3, "已怀孕六个月以上": 2 } as Record<string, number>)[data.pregnancyStage] ?? null;
}

function matchProgram(data: AssessmentData): Program {
  const { candidates, profiles } = matchedPrograms(data);
  if (candidates.length === 0) {
    const hasBachelorWithoutSocial = profiles.some((profile) => profile.isBachelorOrAbove && !profile.hasOneYearSocial);
    const hasCompany = profiles.some((profile) => profile.hasCompany);
    const reason = hasBachelorWithoutSocial
      ? "当前未同时满足“本科或以上学历 + 有社保”的他雇专才组合，且公司或自雇条件暂未命中，继续匹配高才通A类个税通道。"
      : hasCompany
        ? "当前公司条件未命中企业通道，且自雇专才条件暂未命中，继续匹配高才通A类个税通道。"
        : "当前未命中他雇专才、企业通道和自雇专才条件，继续匹配高才通A类个税通道。";
    return { ...programs.taxTalent, reason, matchKey: "taxTalent" };
  }
  if (data.birthPlan !== "有" || candidates.length === 1) return candidates[0];
  const dueMonths = getDueMonths(data);
  const beforeDue = Number.isFinite(dueMonths)
    ? candidates.filter((candidate) => candidate.processingMaxMonths < Number(dueMonths))
    : [];
  return [...(beforeDue.length ? beforeDue : candidates)].sort((a, b) =>
    beforeDue.length
      ? a.processingMaxMonths - b.processingMaxMonths || a.feeValue - b.feeValue
      : a.feeValue - b.feeValue || a.processingMaxMonths - b.processingMaxMonths,
  )[0];
}

export function evaluateAssessment(raw: AssessmentData): AssessmentReport {
  const data = normalizeAssessment(raw);
  const error = validateAssessment(data);
  if (error) throw new Error(error);
  const program = matchProgram(data);
  const wantsBirth = data.birthPlan === "有";
  const dueMonths = getDueMonths(data);
  const enoughTime = wantsBirth && Number(dueMonths) > program.processingMaxMonths;

  let summary = "一人申请，全家一起获得香港身份。内地户口和香港身份同时持有。175个国家免签。孩子可以享受香港免费的15年公立教育，以及香港本地生升学通道、80万本科学费补贴，也可以低分入读内地985/211。进可攻退可守，永远有选择，是给孩子最好的礼物。";
  let serviceItems: string[] = [];
  let ctaTitle = "想知道具体所需材料，身份办理流程？";
  let ctaCopy = "留下手机号或微信号，老师会把完整《香港身份价值全解析手册》发给你，并一对一解读。";
  if (enoughTime) {
    summary = "父母获得身份后就可以随时去香港生宝宝了，公立医院几乎全免费。宝宝在港出生，一步到位获得“香港永久居民身份”。以后不用续签，不用到港，全程在内地生活学习，也能享受本地生升学通道、80万本科学费补贴，低分入读内地985/211。进可攻退可守，是给宝宝最好的见面礼。";
    serviceItems = birthServiceItems;
    ctaTitle = "想知道具体所需材料，身份办理流程，香港生娃流程？";
    ctaCopy = "留下手机号或微信号，老师会把完整《赴港生子手册》发给你，并一对一解读。";
  } else if (wantsBirth) {
    summary = "家长获得香港身份，宝宝出生后可以一起获得身份。内地户口和香港身份同时持有。孩子可以享受香港免费的15年公立教育，以及香港本地生升学通道、80万本科学费补贴，也可以低分入读内地985/211。进可攻退可守，是给宝宝最好的见面礼。";
    ctaCopy = "留下手机号或微信号，老师会把完整《赴港生子手册》发给你，并一对一解读。";
  }

  return {
    title: "报告核心结论",
    summary,
    routeKey: program.matchKey,
    route: program.route,
    routeReason: `${program.reason} 获批率${program.approvalRate}。`,
    cycle: program.cycle,
    cycleNote: `${program.cycle}获批，具体以材料完整度和实际递交流程为准。`,
    cost: program.fee,
    originalFee: program.originalFee,
    serviceItems,
    ctaTitle,
    ctaCopy,
    assessment: data,
  };
}
