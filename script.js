const totalSteps = 4;
const advisorWechat = "HK-hifly8082";

const stepTitles = {
  1: "双方学历",
  2: "双方社保",
  3: "真实经营公司",
  4: "赴港生育计划",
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

const birthServiceItems = [
  "夫妻双方香港身份证",
  "预约医院、医生、建档",
  "预约产检",
  "香港专人陪同",
  "办理《预约分娩服务确认书》",
  "孩子出生后办理港宝证件五件套（出生纸、回乡证、特区护照、回港证、香港身份证）",
  "对接深圳月子中心",
  "深港两地车接送",
];

const stageWeekDefaults = {
  备孕中: 0,
  已怀孕三个月: 12,
  已怀孕六个月: 24,
  已怀孕六个月以上: 28,
};

let currentStep = 1;
let latestReport = null;

const form = document.querySelector("#assessmentForm");
const reportPanel = document.querySelector("#reportPanel");
const formError = document.querySelector("#formError");
const panelHeader = document.querySelector(".panel-header");
const stepTitle = document.querySelector("#stepTitle");
const stepCounter = document.querySelector("#stepCounter");
const progressBar = document.querySelector("#progressBar");
const prevButton = document.querySelector("#prevButton");
const nextButton = document.querySelector("#nextButton");
const pregnancyStageBlock = document.querySelector("#pregnancyStageBlock");
const pregnancyWeeks = document.querySelector("#pregnancyWeeks");
const pregnancyWeekValue = document.querySelector("#pregnancyWeekValue");
const pregnancyWeekHint = document.querySelector("#pregnancyWeekHint");
const leadModal = document.querySelector("#leadModal");
const leadForm = document.querySelector("#leadForm");
const leadFormWrap = document.querySelector("#leadFormWrap");
const leadSuccess = document.querySelector("#leadSuccess");
const leadError = document.querySelector("#leadError");
const reportImagePreview = document.querySelector("#reportImagePreview");
const saveReportImageButton = document.querySelector("#saveReportImageButton");

function getCheckedValue(name) {
  const checked = document.querySelector(`input[name="${name}"]:checked`);
  return checked ? checked.value : "";
}

function getFieldValue(name) {
  const field = document.querySelector(`[name="${name}"]`);
  return field ? field.value : "";
}

function getPregnancyWeeks() {
  const weeks = Number(pregnancyWeeks?.value || 0);
  return Number.isFinite(weeks) ? weeks : 0;
}

function updatePregnancyWeekDisplay() {
  if (!pregnancyWeeks || !pregnancyWeekValue || !pregnancyWeekHint) {
    return;
  }

  const weeks = getPregnancyWeeks();
  const progress = Math.min(100, Math.max(0, (weeks / 40) * 100));
  pregnancyWeeks.style.setProperty("--range-progress", `${progress}%`);
  pregnancyWeekValue.textContent = weeks === 0 ? "备孕中" : `${weeks} 周`;
  pregnancyWeekHint.textContent =
    weeks === 0
      ? "备孕阶段可保持 0 周；已怀孕可拖动选择具体孕周。"
      : `距离预产期约 ${Math.max(0, 40 - weeks)} 周，用于匹配后续赴港安排。`;
}

function setPregnancyStageByWeeks(weeks) {
  let stage = "备孕中";

  if (weeks > 0 && weeks < 20) {
    stage = "已怀孕三个月";
  } else if (weeks >= 20 && weeks < 28) {
    stage = "已怀孕六个月";
  } else if (weeks >= 28) {
    stage = "已怀孕六个月以上";
  }

  const target = document.querySelector(`input[name="pregnancyStage"][value="${stage}"]`);
  if (target) {
    target.checked = true;
  }
  syncOptionState();
}

function setPregnancyWeeks(weeks, shouldSyncStage = false) {
  if (!pregnancyWeeks) {
    return;
  }

  pregnancyWeeks.value = String(Math.min(40, Math.max(0, weeks)));
  updatePregnancyWeekDisplay();

  if (shouldSyncStage) {
    setPregnancyStageByWeeks(getPregnancyWeeks());
  }
}

function setStep(nextStep) {
  currentStep = nextStep;
  document.querySelectorAll(".form-step").forEach((step) => {
    step.classList.toggle("is-active", Number(step.dataset.step) === currentStep);
  });
  stepTitle.textContent = stepTitles[currentStep];
  stepCounter.textContent = `${currentStep}/${totalSteps}`;
  progressBar.style.width = `${(currentStep / totalSteps) * 100}%`;
  prevButton.style.visibility = currentStep === 1 ? "hidden" : "visible";
  nextButton.textContent = currentStep === totalSteps ? "生成评估报告" : "下一步";
  formError.textContent = "";
  syncOptionState();
  syncBirthPlanDetail();
}

function syncOptionState() {
  document.querySelectorAll(".option-card").forEach((card) => {
    const input = card.querySelector("input");
    card.classList.toggle("is-selected", Boolean(input?.checked));
  });
}

function validateRadioGroup(name, message) {
  if (!getCheckedValue(name)) {
    formError.textContent = message;
    return false;
  }
  return true;
}

function validateCompany(personLabel, companyName, holdingName, revenueName) {
  const hasCompany = getCheckedValue(companyName);
  if (!hasCompany) {
    formError.textContent = `请选择${personLabel}是否有真实经营公司`;
    return false;
  }
  if (hasCompany === "有") {
    if (!getFieldValue(holdingName)) {
      formError.textContent = `请选择${personLabel}持股比例`;
      return false;
    }
    if (!getFieldValue(revenueName)) {
      formError.textContent = `请选择${personLabel}公司近一年营收`;
      return false;
    }
  }
  return true;
}

function validateCurrentStep() {
  formError.textContent = "";

  if (currentStep === 1) {
    return (
      validateRadioGroup("femaleEducation", "请选择女方学历") &&
      validateRadioGroup("maleEducation", "请选择男方学历")
    );
  }

  if (currentStep === 2) {
    return (
      validateRadioGroup("femaleSocial", "请选择女方社保年限") &&
      validateRadioGroup("maleSocial", "请选择男方社保年限")
    );
  }

  if (currentStep === 3) {
    return (
      validateCompany("女方", "femaleCompany", "femaleHolding", "femaleRevenue") &&
      validateCompany("男方", "maleCompany", "maleHolding", "maleRevenue")
    );
  }

  if (currentStep === 4) {
    const birthPlanSelected = validateRadioGroup(
      "birthPlan",
      "请选择是否有计划去香港生宝宝",
    );
    if (!birthPlanSelected) {
      return false;
    }
    if (getCheckedValue("birthPlan") === "有") {
      return validateRadioGroup("pregnancyStage", "请选择当前孕育阶段");
    }
  }

  return true;
}

function syncCompanyDetail(person) {
  const value = getCheckedValue(`${person}Company`);
  const detail = document.querySelector(`#${person}CompanyDetail`);
  detail.hidden = value !== "有";
  if (value !== "有") {
    detail.querySelectorAll("select").forEach((select) => {
      select.value = "";
    });
  }
}

function syncBirthPlanDetail() {
  const birthPlan = getCheckedValue("birthPlan");
  pregnancyStageBlock.hidden = birthPlan !== "有";
  if (birthPlan !== "有") {
    document.querySelectorAll('input[name="pregnancyStage"]').forEach((input) => {
      input.checked = false;
    });
    setPregnancyWeeks(0);
  } else if (!getCheckedValue("pregnancyStage")) {
    setPregnancyStageByWeeks(getPregnancyWeeks());
  }
  updatePregnancyWeekDisplay();
  syncOptionState();
}

function collectData() {
  return {
    femaleEducation: getCheckedValue("femaleEducation"),
    maleEducation: getCheckedValue("maleEducation"),
    femaleSocial: getCheckedValue("femaleSocial"),
    maleSocial: getCheckedValue("maleSocial"),
    femaleCompany: getCheckedValue("femaleCompany"),
    femaleHolding: getFieldValue("femaleHolding"),
    femaleRevenue: getFieldValue("femaleRevenue"),
    maleCompany: getCheckedValue("maleCompany"),
    maleHolding: getFieldValue("maleHolding"),
    maleRevenue: getFieldValue("maleRevenue"),
    birthPlan: getCheckedValue("birthPlan"),
    pregnancyStage: getCheckedValue("pregnancyStage"),
    pregnancyWeeks: getPregnancyWeeks(),
  };
}

function buildPersonProfiles(data) {
  return [
    {
      key: "female",
      label: "女方",
      education: data.femaleEducation,
      social: data.femaleSocial,
      company: data.femaleCompany,
      holding: data.femaleHolding,
      revenue: data.femaleRevenue,
    },
    {
      key: "male",
      label: "男方",
      education: data.maleEducation,
      social: data.maleSocial,
      company: data.maleCompany,
      holding: data.maleHolding,
      revenue: data.maleRevenue,
    },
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

function findEnterpriseApplicant(profiles) {
  return (
    profiles.find(
      (profile) =>
        profile.hasCompany &&
        profile.holding === "100%" &&
        profile.revenueAtLeast250,
    ) ||
    profiles.find(
      (profile) =>
        profile.hasCompany &&
        profile.holding === "80%-99%" &&
        profile.revenueAtLeast250,
    ) ||
    profiles.find(
      (profile) =>
        profile.hasCompany &&
        profile.holding === "51%-80%" &&
        profile.revenueAtLeast300,
    )
  );
}

function buildMatchedProgramCandidates(data) {
  const profiles = buildPersonProfiles(data);
  const candidates = [];
  const hiredApplicant = profiles.find(
    (profile) => profile.isBachelorOrAbove && profile.hasOneYearSocial,
  );

  if (hiredApplicant) {
    candidates.push({
      ...programs.hiredTalent,
      reason: `${hiredApplicant.label}有本科或以上学历，并且有一年或以上社保，优先推荐他雇专才通道。`,
      matchKey: "hiredTalent",
    });
  }

  const enterpriseApplicant = findEnterpriseApplicant(profiles);
  if (enterpriseApplicant) {
    candidates.push({
      ...programs.enterpriseTalent,
      reason: `${enterpriseApplicant.label}名下有真实经营公司，持股比例和近一年营收符合高才通A类企业通道条件。`,
      matchKey: "enterpriseTalent",
    });
  }

  const selfTalentApplicant = profiles.find((profile, index) => {
    const spouse = profiles[index === 0 ? 1 : 0];
    return (
      profile.isCollege &&
      spouse.isLowEducation &&
      profile.hasFiveYearSocial &&
      profile.hasCompany &&
      profile.revenueAtLeast250
    );
  });

  if (selfTalentApplicant) {
    candidates.push({
      ...programs.selfTalent,
      reason: `${selfTalentApplicant.label}为大专学历，有5年以上社保，名下有真实经营公司且近一年营收大于250万，优先推荐自雇专才通道。`,
      matchKey: "selfTalent",
    });
  }

  return { candidates, profiles };
}

function buildTaxTalentFallback(profiles) {
  const hasBachelorWithoutSocial = profiles.some(
    (profile) => profile.isBachelorOrAbove && !profile.hasOneYearSocial,
  );
  const hasCompany = profiles.some((profile) => profile.hasCompany);
  const taxReason = hasBachelorWithoutSocial
    ? "当前未同时满足“本科或以上学历 + 有社保”的他雇专才组合，且公司或自雇条件暂未命中，继续匹配高才通A类个税通道。"
    : hasCompany
      ? "当前公司条件未命中企业通道，且自雇专才条件暂未命中，继续匹配高才通A类个税通道。"
      : "当前未命中他雇专才、企业通道和自雇专才条件，继续匹配高才通A类个税通道。";

  return {
    ...programs.taxTalent,
    reason: taxReason,
    matchKey: "taxTalent",
  };
}

function chooseBirthPlanProgram(candidates, data) {
  if (candidates.length <= 1) {
    return candidates[0];
  }

  const dueMonths = getDueMonths(data);
  const canFinishBeforeDue = Number.isFinite(dueMonths)
    ? candidates.filter((candidate) => candidate.processingMaxMonths < dueMonths)
    : [];

  if (canFinishBeforeDue.length > 0) {
    return [...canFinishBeforeDue].sort(
      (a, b) => a.processingMaxMonths - b.processingMaxMonths || a.feeValue - b.feeValue,
    )[0];
  }

  return [...candidates].sort(
    (a, b) => a.feeValue - b.feeValue || a.processingMaxMonths - b.processingMaxMonths,
  )[0];
}

function matchProgram(data) {
  const { candidates, profiles } = buildMatchedProgramCandidates(data);

  if (candidates.length === 0) {
    return buildTaxTalentFallback(profiles);
  }

  if (data.birthPlan === "有") {
    return chooseBirthPlanProgram(candidates, data);
  }

  return candidates[0];
}

function getDueMonths(data) {
  if (Number(data.pregnancyWeeks) > 0) {
    return Math.max(1, Math.round((40 - Math.min(Number(data.pregnancyWeeks), 40)) / 4.5));
  }

  const stageMonths = {
    "备孕中": 12,
    "已怀孕三个月": 6,
    "已怀孕六个月": 3,
    "已怀孕六个月以上": 2,
  };
  return stageMonths[data.pregnancyStage] || null;
}

function buildReportContext(data, program) {
  const wantsHongKongBirth = data.birthPlan === "有";

  if (!wantsHongKongBirth) {
    return {
      summary:
        "一人申请，全家一起获得香港身份。内地户口和香港身份同时持有。175个国家免签。孩子可以享受香港免费的15年公立教育，以及香港本地生升学通道、80万本科学费补贴，也可以低分入读内地985/211。进可攻退可守，永远有选择，是给孩子最好的礼物。",
      serviceItems: [],
      ctaTitle: "想知道具体所需材料，身份办理流程？",
      ctaCopy:
        "留下手机号或微信号，老师会把完整《香港身份价值全解析手册》发给你，并一对一解读。",
    };
  }

  const dueMonths = getDueMonths(data);
  const hasEnoughTimeBeforeDue = dueMonths > program.processingMaxMonths;

  if (hasEnoughTimeBeforeDue) {
    return {
      summary:
        "父母获得身份后就可以随时去香港生宝宝了，公立医院几乎全免费。宝宝在港出生，一步到位获得“香港永久居民身份”。以后不用续签，不用到港，全程在内地生活学习，也能享受本地生升学通道、80万本科学费补贴，低分入读内地985/211。进可攻退可守，是给宝宝最好的见面礼。",
      serviceItems: birthServiceItems,
      ctaTitle: "想知道具体所需材料，身份办理流程，香港生娃流程？",
      ctaCopy: "留下手机号或微信号，老师会把完整《赴港生子手册》发给你，并一对一解读。",
    };
  }

  return {
    summary:
      "家长获得香港身份，宝宝出生后可以一起获得身份。内地户口和香港身份同时持有。孩子可以享受香港免费的15年公立教育，以及香港本地生升学通道、80万本科学费补贴，也可以低分入读内地985/211。进可攻退可守，是给宝宝最好的见面礼。",
    serviceItems: [],
    ctaTitle: "想知道具体所需材料，身份办理流程？",
    ctaCopy: "留下手机号或微信号，老师会把完整《赴港生子手册》发给你，并一对一解读。",
  };
}

function evaluate(data) {
  const program = matchProgram(data);
  const reportContext = buildReportContext(data, program);

  return {
    title: "报告核心结论",
    summary: reportContext.summary,
    route: program.route,
    routeReason: `${program.reason} 获批率${program.approvalRate}。`,
    cycle: program.cycle,
    cycleNote: `${program.cycle}获批，具体以材料完整度和实际递交流程为准。`,
    cost: program.fee,
    costNoteHtml: `<span class="policy-note">政策即将收官</span><span class="original-price">${program.originalFee}</span>`,
    serviceItems: reportContext.serviceItems,
    ctaTitle: reportContext.ctaTitle,
    ctaCopy: reportContext.ctaCopy,
    assessment: data,
  };
}

function renderReport(report) {
  latestReport = report;
  form.hidden = true;
  panelHeader.hidden = true;
  reportPanel.hidden = false;
  document.querySelector("#reportTitle").textContent = report.title;
  document.querySelector("#reportSummary").textContent = report.summary;
  document.querySelector("#routeResult").textContent = report.route;
  document.querySelector("#routeReason").textContent = report.routeReason;
  document.querySelector("#cycleResult").textContent = report.cycle;
  document.querySelector("#cycleNote").textContent = report.cycleNote;
  document.querySelector("#costResult").textContent = report.cost;
  document.querySelector("#costNote").innerHTML = report.costNoteHtml;
  document.querySelector("#ctaTitle").textContent = report.ctaTitle;
  document.querySelector("#ctaCopy").textContent = report.ctaCopy;

  const servicePanel = document.querySelector("#servicePanel");
  const serviceList = document.querySelector("#serviceList");
  serviceList.innerHTML = "";

  if (report.serviceItems.length === 0) {
    servicePanel.hidden = true;
    reportPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  report.serviceItems.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    serviceList.appendChild(li);
  });
  servicePanel.hidden = false;
  reportPanel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function restartAssessment() {
  form.reset();
  form.hidden = false;
  panelHeader.hidden = false;
  reportPanel.hidden = true;
  latestReport = null;
  syncCompanyDetail("female");
  syncCompanyDetail("male");
  syncBirthPlanDetail();
  setStep(1);
}

function openLeadModal() {
  leadModal.hidden = false;
  leadFormWrap.hidden = false;
  leadSuccess.hidden = true;
  leadError.textContent = "";
  leadError.classList.remove("is-success");
  if (reportImagePreview) {
    reportImagePreview.hidden = true;
    reportImagePreview.removeAttribute("src");
  }
  document.querySelector("#advisorWechatText").textContent = advisorWechat;
  setTimeout(() => {
    const firstInput = leadModal.querySelector("input[name='leadName']");
    if (firstInput) {
      firstInput.focus();
    }
  }, 30);
}

function closeLeadModal() {
  leadModal.hidden = true;
}

async function copyAdvisorWechat() {
  try {
    await navigator.clipboard.writeText(advisorWechat);
    return true;
  } catch (error) {
    const fallback = document.createElement("textarea");
    fallback.value = advisorWechat;
    document.body.appendChild(fallback);
    fallback.select();
    const success = document.execCommand("copy");
    fallback.remove();
    return success;
  }
}

function sanitizeFileName(value) {
  return String(value || "客户")
    .trim()
    .replace(/[\\/:*?"<>|]/g, "")
    .slice(0, 24) || "客户";
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 99) {
  const chars = Array.from(String(text || ""));
  let line = "";
  let currentY = y;
  let lines = 0;

  for (let i = 0; i < chars.length; i += 1) {
    const testLine = line + chars[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines += 1;
      if (lines >= maxLines) {
        ctx.fillText(`${line.slice(0, Math.max(0, line.length - 1))}…`, x, currentY);
        return currentY + lineHeight;
      }
      ctx.fillText(line, x, currentY);
      line = chars[i];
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

function drawRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawInfoCard(ctx, x, y, width, label, value, note) {
  drawRoundedRect(ctx, x, y, width, 168, 28);
  ctx.fillStyle = "rgba(255, 255, 255, 0.07)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#37e38c";
  ctx.font = "700 26px 'Microsoft YaHei', 'PingFang SC', sans-serif";
  ctx.fillText(label, x + 34, y + 46);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 34px 'Microsoft YaHei', 'PingFang SC', sans-serif";
  wrapCanvasText(ctx, value, x + 34, y + 92, width - 68, 38, 2);

  ctx.fillStyle = "rgba(255, 255, 255, 0.66)";
  ctx.font = "500 22px 'Microsoft YaHei', 'PingFang SC', sans-serif";
  wrapCanvasText(ctx, note, x + 34, y + 136, width - 68, 28, 1);
}

function formatCompanyForImage(data, person) {
  const company = data[`${person}Company`];
  if (company !== "有") {
    return "无真实经营公司";
  }
  return `${data[`${person}Holding`] || "未填持股"} / ${data[`${person}Revenue`] || "未填营收"}`;
}

function formatBirthPlanForImage(data) {
  if (data.birthPlan !== "有") {
    return "暂无赴港生育计划";
  }
  const weeks = Number(data.pregnancyWeeks || 0);
  const weekText = weeks > 0 ? ` / ${weeks}周` : "";
  return `${data.pregnancyStage || "备孕中"}${weekText}`;
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("生成图片失败"));
      }
    }, "image/png", 0.96);
  });
}

async function buildReportImage(leadName) {
  if (!latestReport) {
    throw new Error("请先完成评估并生成报告");
  }

  const report = latestReport;
  const data = report.assessment || collectData();
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1900;
  const ctx = canvas.getContext("2d");

  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, "#263244");
  bg.addColorStop(0.48, "#111820");
  bg.addColorStop(1, "#070a0f");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const glow = ctx.createRadialGradient(930, 160, 20, 930, 160, 430);
  glow.addColorStop(0, "rgba(55, 227, 140, 0.22)");
  glow.addColorStop(1, "rgba(55, 227, 140, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, 560);

  ctx.fillStyle = "#37e38c";
  ctx.font = "900 30px 'Microsoft YaHei', 'PingFang SC', sans-serif";
  ctx.fillText("PRIVATE ASSESSMENT", 72, 96);

  ctx.fillStyle = "#ffffff";
  ctx.font = "950 62px 'Microsoft YaHei', 'PingFang SC', sans-serif";
  ctx.fillText("香港身份路径评估报告", 72, 176);

  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.font = "500 30px 'Microsoft YaHei', 'PingFang SC', sans-serif";
  ctx.fillText(`姓名：${leadName}`, 72, 236);
  ctx.fillText(`生成时间：${new Date().toLocaleDateString("zh-CN")}`, 72, 284);

  drawInfoCard(ctx, 72, 350, 936, "推荐通道", report.route, report.routeReason);
  drawInfoCard(ctx, 72, 550, 450, "办理周期", report.cycle, report.cycleNote);
  drawInfoCard(ctx, 558, 550, 450, "参考服务费", report.cost, "具体以材料评估和最终服务方案为准");

  drawRoundedRect(ctx, 72, 760, 936, 380, 32);
  ctx.fillStyle = "rgba(255, 255, 255, 0.055)";
  ctx.fill();
  ctx.strokeStyle = "rgba(55, 227, 140, 0.22)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#37e38c";
  ctx.font = "900 30px 'Microsoft YaHei', 'PingFang SC', sans-serif";
  ctx.fillText("核心结论", 112, 824);

  ctx.fillStyle = "#ffffff";
  ctx.font = "500 28px 'Microsoft YaHei', 'PingFang SC', sans-serif";
  wrapCanvasText(ctx, report.summary, 112, 880, 856, 46, 5);

  drawRoundedRect(ctx, 72, 1180, 936, 330, 32);
  ctx.fillStyle = "rgba(255, 255, 255, 0.045)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
  ctx.font = "800 26px 'Microsoft YaHei', 'PingFang SC', sans-serif";
  ctx.fillText("评估信息", 112, 1244);

  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.font = "500 24px 'Microsoft YaHei', 'PingFang SC', sans-serif";
  const infoLines = [
    `女方：${data.femaleEducation} / 社保${data.femaleSocial} / ${formatCompanyForImage(data, "female")}`,
    `男方：${data.maleEducation} / 社保${data.maleSocial} / ${formatCompanyForImage(data, "male")}`,
    `生育计划：${formatBirthPlanForImage(data)}`,
  ];
  let y = 1296;
  infoLines.forEach((line) => {
    y = wrapCanvasText(ctx, line, 112, y, 856, 36, 2) + 10;
  });

  drawRoundedRect(ctx, 72, 1550, 936, 250, 34);
  ctx.fillStyle = "rgba(55, 227, 140, 0.1)";
  ctx.fill();
  ctx.strokeStyle = "rgba(55, 227, 140, 0.36)";
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 34px 'Microsoft YaHei', 'PingFang SC', sans-serif";
  ctx.fillText("添加老师获取完整解读", 112, 1616);

  ctx.fillStyle = "rgba(255, 255, 255, 0.76)";
  ctx.font = "500 26px 'Microsoft YaHei', 'PingFang SC', sans-serif";
  wrapCanvasText(ctx, "把这张报告图片发送给老师，老师可根据你的评估结果继续确认材料、周期和赴港安排。", 112, 1670, 856, 38, 2);

  ctx.fillStyle = "#37e38c";
  ctx.font = "900 34px 'Microsoft YaHei', 'PingFang SC', sans-serif";
  ctx.fillText(`老师微信：${advisorWechat}`, 112, 1776);

  return {
    blob: await canvasToBlob(canvas),
    dataUrl: canvas.toDataURL("image/png", 0.96),
  };
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function isMobileBrowser() {
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

async function shareReportImage(blob, fileName) {
  if (typeof File !== "function" || typeof navigator.share !== "function") {
    return false;
  }

  const file = new File([blob], fileName, { type: "image/png" });
  const canShareFile =
    typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });

  if (!canShareFile) {
    return false;
  }

  await navigator.share({
    files: [file],
    title: "香港身份评估报告",
    text: "我的香港身份路径评估报告",
  });
  return true;
}

document.querySelectorAll('input[name="femaleCompany"]').forEach((input) => {
  input.addEventListener("change", () => syncCompanyDetail("female"));
});

document.querySelectorAll('input[name="maleCompany"]').forEach((input) => {
  input.addEventListener("change", () => syncCompanyDetail("male"));
});

document.querySelectorAll('input[name="birthPlan"]').forEach((input) => {
  input.addEventListener("change", syncBirthPlanDetail);
});

document.querySelectorAll('input[name="pregnancyStage"]').forEach((input) => {
  input.addEventListener("change", () => {
    setPregnancyWeeks(stageWeekDefaults[input.value] ?? getPregnancyWeeks());
  });
});

if (pregnancyWeeks) {
  pregnancyWeeks.addEventListener("input", () => {
    updatePregnancyWeekDisplay();
    setPregnancyStageByWeeks(getPregnancyWeeks());
  });
}

document.querySelectorAll(".option-card input").forEach((input) => {
  input.addEventListener("change", syncOptionState);
});

prevButton.addEventListener("click", () => {
  if (currentStep > 1) {
    setStep(currentStep - 1);
  }
});

nextButton.addEventListener("click", () => {
  if (!validateCurrentStep()) {
    return;
  }
  if (currentStep < totalSteps) {
    setStep(currentStep + 1);
    return;
  }
  renderReport(evaluate(collectData()));
});

document.querySelector("#restartButton").addEventListener("click", restartAssessment);
document.querySelector("#openLeadModal").addEventListener("click", openLeadModal);
document.querySelector("#closeLeadModal").addEventListener("click", closeLeadModal);

leadModal.addEventListener("click", (event) => {
  if (event.target === leadModal) {
    closeLeadModal();
  }
});

leadForm.addEventListener("submit", (event) => {
  event.preventDefault();
  leadError.textContent = "";
  leadError.classList.remove("is-success");
  const formData = new FormData(leadForm);
  const leadName = String(formData.get("leadName") || "").trim();

  if (!leadName) {
    leadError.textContent = "请先填写姓名或称呼";
    return;
  }

  if (!latestReport) {
    leadError.textContent = "请先完成评估并生成报告";
    return;
  }

  (async () => {
    const originalText = saveReportImageButton.textContent;
    saveReportImageButton.disabled = true;
    saveReportImageButton.textContent = "正在生成图片...";

    try {
      const image = await buildReportImage(leadName);
      const fileName = `香港身份评估报告-${sanitizeFileName(leadName)}.png`;

      if (reportImagePreview) {
        reportImagePreview.src = image.dataUrl;
        reportImagePreview.hidden = false;
      }

      await copyAdvisorWechat();
      let shared = false;
      try {
        shared = await shareReportImage(image.blob, fileName);
      } catch (error) {
        shared = false;
      }

      if (!shared && !isMobileBrowser()) {
        downloadBlob(image.blob, fileName);
      }

      leadError.textContent = shared
        ? "已打开系统保存/分享面板，请选择保存图片或发送给微信好友。老师微信也已复制。"
        : isMobileBrowser()
          ? "报告图片已生成。当前浏览器不支持一键写入相册，请长按下方图片选择保存图片或保存到相册；老师微信也已复制。"
          : "报告图片已生成并下载。老师微信也已复制。";
      leadError.classList.add("is-success");
    } catch (error) {
      leadError.textContent = error.message || "生成报告图片失败，请稍后重试";
    } finally {
      saveReportImageButton.disabled = false;
      saveReportImageButton.textContent = originalText;
    }
  })();
});

const copyWechatButton = document.querySelector("#copyWechatButton");
const copyWechatAfterSubmit = document.querySelector("#copyWechatAfterSubmit");

if (copyWechatButton) {
  copyWechatButton.addEventListener("click", async () => {
    leadError.classList.remove("is-success");
    const copied = await copyAdvisorWechat();
    leadError.textContent = copied
      ? `已复制老师微信：${advisorWechat}`
      : `老师微信：${advisorWechat}`;
    if (copied) {
      leadError.classList.add("is-success");
    }
  });
}

if (copyWechatAfterSubmit) {
  copyWechatAfterSubmit.addEventListener("click", async () => {
    const copied = await copyAdvisorWechat();
    copyWechatAfterSubmit.textContent = copied ? "已复制老师微信" : `老师微信：${advisorWechat}`;
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !leadModal.hidden) {
    closeLeadModal();
  }
});

setStep(1);
updatePregnancyWeekDisplay();
