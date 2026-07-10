"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BIRTH_PLAN_OPTIONS,
  COMPANY_OPTIONS,
  EDUCATION_OPTIONS,
  EMPTY_ASSESSMENT,
  HOLDING_OPTIONS,
  PREGNANCY_STAGE_OPTIONS,
  REVENUE_OPTIONS,
  SOCIAL_OPTIONS,
  evaluateAssessment,
  type AssessmentData,
  type AssessmentReport,
} from "@/lib/assessment";
import { buildReportImage, safeFileName } from "@/lib/report-image";

const ADVISOR_WECHAT = "HK-hifly8082";
const STEP_TITLES = ["双方学历", "双方社保", "真实经营公司", "赴港生育计划"];
const STAGE_WEEKS: Record<string, number> = { "备孕中": 0, "已怀孕三个月": 12, "已怀孕六个月": 24, "已怀孕六个月以上": 28 };

type AssessmentKey = keyof AssessmentData;

function OptionGrid({ name, value, options, compact = false, onChange }: { name: string; value: string; options: readonly string[]; compact?: boolean; onChange: (value: string) => void }) {
  return (
    <div className={`option-grid${compact ? " compact" : ""}`}>
      {options.map((option) => (
        <label className={`option-card${value === option ? " is-selected" : ""}`} key={option}>
          <input type="radio" name={name} value={option} checked={value === option} onChange={() => onChange(option)} />
          <span>{option}</span>
        </label>
      ))}
    </div>
  );
}

function Question({ index, title, copy, children }: { index: string; title: string; copy: string; children: React.ReactNode }) {
  return (
    <div className="question-block">
      <div className="question-heading">
        <span className="question-index">{index}</span>
        <div><h3>{title}</h3><p>{copy}</p></div>
      </div>
      {children}
    </div>
  );
}

export function AssessmentApp() {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<AssessmentData>({ ...EMPTY_ASSESSMENT });
  const [error, setError] = useState("");
  const [report, setReport] = useState<AssessmentReport | null>(null);
  const [leadOpen, setLeadOpen] = useState(false);
  const [leadName, setLeadName] = useState("");
  const [contactType, setContactType] = useState("微信号");
  const [contactValue, setContactValue] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [leadStatus, setLeadStatus] = useState("");
  const [leadSuccess, setLeadSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [preview, setPreview] = useState("");
  const [submittedName, setSubmittedName] = useState("");
  const submissionId = useRef(crypto.randomUUID());
  const formStartedAt = useRef(0);

  const weekProgress = useMemo(() => `${Math.min(100, Math.max(0, (data.pregnancyWeeks / 40) * 100))}%`, [data.pregnancyWeeks]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setLeadOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  function setField(key: AssessmentKey, value: string | number) {
    setData((current) => ({ ...current, [key]: value }));
  }

  function setCompany(person: "female" | "male", value: string) {
    setData((current) => ({
      ...current,
      [`${person}Company`]: value,
      [`${person}Holding`]: value === "有" ? current[`${person}Holding`] : "",
      [`${person}Revenue`]: value === "有" ? current[`${person}Revenue`] : "",
    }));
  }

  function setStage(stage: string) {
    setData((current) => ({ ...current, pregnancyStage: stage, pregnancyWeeks: STAGE_WEEKS[stage] ?? 0 }));
  }

  function setWeeks(weeks: number) {
    const stage = weeks === 0 ? "备孕中" : weeks < 20 ? "已怀孕三个月" : weeks < 28 ? "已怀孕六个月" : "已怀孕六个月以上";
    setData((current) => ({ ...current, pregnancyWeeks: weeks, pregnancyStage: stage }));
  }

  function validateStep() {
    if (step === 1 && (!data.femaleEducation || !data.maleEducation)) return "请选择夫妻双方学历";
    if (step === 2 && (!data.femaleSocial || !data.maleSocial)) return "请选择夫妻双方社保年限";
    if (step === 3) {
      if (!data.femaleCompany || !data.maleCompany) return "请选择夫妻双方是否有真实经营公司";
      if (data.femaleCompany === "有" && (!data.femaleHolding || !data.femaleRevenue)) return "请完整填写女方公司资料";
      if (data.maleCompany === "有" && (!data.maleHolding || !data.maleRevenue)) return "请完整填写男方公司资料";
    }
    if (step === 4) {
      if (!data.birthPlan) return "请选择是否有计划去香港生宝宝";
      if (data.birthPlan === "有" && !data.pregnancyStage) return "请选择当前孕育阶段";
    }
    return "";
  }

  function next() {
    const message = validateStep();
    if (message) return setError(message);
    setError("");
    if (step < 4) return setStep(step + 1);
    try {
      setReport(evaluateAssessment(data));
      window.setTimeout(() => document.querySelector("#reportPanel")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "无法生成报告");
    }
  }

  function restart() {
    setData({ ...EMPTY_ASSESSMENT });
    setStep(1);
    setReport(null);
    setError("");
    setLeadSuccess(false);
    setPreview("");
  }

  function openLead() {
    submissionId.current = crypto.randomUUID();
    formStartedAt.current = Date.now();
    setLeadStatus("");
    setLeadSuccess(false);
    setPreview("");
    setLeadOpen(true);
  }

  async function submitLead(event: React.FormEvent) {
    event.preventDefault();
    if (!report) return setLeadStatus("请先完成评估并生成报告");
    setSubmitting(true);
    setLeadStatus("");
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId: submissionId.current, leadName, contactType, contactValue, consent, website, formStartedAt: formStartedAt.current, assessment: data }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "提交失败，请稍后重试");
      setSubmittedName(leadName);
      setLeadSuccess(true);
      setLeadStatus("");
    } catch (caught) {
      setLeadStatus(caught instanceof Error ? caught.message : "提交失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyWechat() {
    try {
      await navigator.clipboard.writeText(ADVISOR_WECHAT);
      setLeadStatus(`已复制老师微信：${ADVISOR_WECHAT}`);
    } catch {
      setLeadStatus(`老师微信：${ADVISOR_WECHAT}`);
    }
  }

  async function saveImage() {
    if (!report) return;
    try {
      setLeadStatus("正在生成报告图片…");
      const image = await buildReportImage(report, submittedName || leadName || "客户");
      setPreview(image.dataUrl);
      const fileName = `香港身份评估报告-${safeFileName(submittedName || leadName)}.png`;
      const file = new File([image.blob], fileName, { type: "image/png" });
      let shared = false;
      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        try {
          await navigator.share({ title: "香港身份评估报告", text: "我的香港身份路径评估报告", files: [file] });
          shared = true;
        } catch (caught) {
          if (caught instanceof DOMException && caught.name !== "AbortError") throw caught;
        }
      }
      if (!shared && !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)) {
        const url = URL.createObjectURL(image.blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = fileName;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      await copyWechat();
      setLeadStatus(shared ? "已打开系统分享面板，老师微信也已复制。" : "报告图片已生成；如未自动保存，请长按下方图片保存。老师微信也已复制。");
    } catch (caught) {
      setLeadStatus(caught instanceof Error ? caught.message : "生成报告图片失败，请稍后重试");
    }
  }

  return (
    <main className="app-shell">
      <section className="workspace" aria-label="香港身份与赴港生育路径评估">
        <aside className="intro-panel">
          <div className="visual-frame"><img src="/hk-assessment-cover-premium.png" alt="香港城市天际线与家庭规划视觉" className="cover-image" /></div>
          <div className="intro-copy"><p className="eyebrow">PRIVATE ASSESSMENT</p><h1>香港身份与赴港生育路径评估</h1><p className="intro-text">面向家庭资产配置、子女教育与赴港生育规划，快速判断适合的香港身份路径。</p></div>
          <div className="metric-grid" aria-label="评估内容"><div><strong>4</strong><span>项核心条件</span></div><div><strong>3</strong><span>分钟完成</span></div><div><strong>0</strong><span>元领取解读</span></div></div>
          <p className="notice">本结果仅用于前期筛查，具体方案以材料核验、政策要求和专业老师评估为准。</p>
        </aside>

        <section className="assessment-panel">
          {!report && <>
            <header className="panel-header"><div><p className="eyebrow">在线评估</p><h2>{STEP_TITLES[step - 1]}</h2></div><div className="progress-meter" aria-label="填写进度"><span>{step}/4</span><div className="progress-track"><span style={{ width: `${step * 25}%` }} /></div></div></header>
            <form noValidate onSubmit={(event) => event.preventDefault()}>
              <section className="form-step is-active">
                {step === 1 && <>
                  <Question index="01" title="女方学历" copy="选择最高学历"><OptionGrid name="femaleEducation" value={data.femaleEducation} options={EDUCATION_OPTIONS} onChange={(value) => setField("femaleEducation", value)} /></Question>
                  <Question index="02" title="男方学历" copy="选择最高学历"><OptionGrid name="maleEducation" value={data.maleEducation} options={EDUCATION_OPTIONS} onChange={(value) => setField("maleEducation", value)} /></Question>
                </>}
                {step === 2 && <>
                  <Question index="03" title="女方社保年限" copy="按大陆社保累计情况选择"><OptionGrid name="femaleSocial" value={data.femaleSocial} options={SOCIAL_OPTIONS} onChange={(value) => setField("femaleSocial", value)} /></Question>
                  <Question index="04" title="男方社保年限" copy="按大陆社保累计情况选择"><OptionGrid name="maleSocial" value={data.maleSocial} options={SOCIAL_OPTIONS} onChange={(value) => setField("maleSocial", value)} /></Question>
                </>}
                {step === 3 && (["female", "male"] as const).map((person, index) => <Question key={person} index={index === 0 ? "05" : "06"} title={`${index === 0 ? "女方" : "男方"}名下是否有真实经营公司`} copy="包含本人持股并参与经营的公司">
                  <OptionGrid name={`${person}Company`} value={data[`${person}Company`]} options={COMPANY_OPTIONS} compact onChange={(value) => setCompany(person, value)} />
                  {data[`${person}Company`] === "有" && <div className="company-detail"><label><span>{index === 0 ? "女方" : "男方"}持股比例</span><select value={data[`${person}Holding`]} onChange={(event) => setField(`${person}Holding`, event.target.value)}><option value="">请选择</option>{HOLDING_OPTIONS.map((value) => <option value={value} key={value}>{value.replace("-", " 到 ")}</option>)}</select></label><label><span>近一年公司营收</span><select value={data[`${person}Revenue`]} onChange={(event) => setField(`${person}Revenue`, event.target.value)}><option value="">请选择</option>{REVENUE_OPTIONS.map((value) => <option value={value} key={value}>{value}</option>)}</select></label></div>}
                </Question>)}
                {step === 4 && <>
                  <Question index="07" title="是否有计划去香港生宝宝" copy="用于判断身份办理周期和生育时间安排"><OptionGrid name="birthPlan" value={data.birthPlan} options={BIRTH_PLAN_OPTIONS} compact onChange={(value) => setData((current) => ({ ...current, birthPlan: value, pregnancyStage: value === "有" ? current.pregnancyStage : "", pregnancyWeeks: value === "有" ? current.pregnancyWeeks : 0 }))} /></Question>
                  {data.birthPlan === "有" && <Question index="08" title="当前孕育阶段" copy="用于判断到预产期的时间是否覆盖身份办理周期"><OptionGrid name="pregnancyStage" value={data.pregnancyStage} options={PREGNANCY_STAGE_OPTIONS} onChange={setStage} /><div className="pregnancy-week-panel"><div className="week-slider-head"><div><span className="slider-label">当前孕周数</span><strong>{data.pregnancyWeeks === 0 ? "备孕中" : `${data.pregnancyWeeks} 周`}</strong></div><p>{data.pregnancyWeeks === 0 ? "备孕阶段可保持 0 周；已怀孕可拖动选择具体孕周。" : `距离预产期约 ${Math.max(0, 40 - data.pregnancyWeeks)} 周，用于匹配后续赴港安排。`}</p></div><input type="range" min="0" max="40" step="1" value={data.pregnancyWeeks} onChange={(event) => setWeeks(Number(event.target.value))} aria-label="当前孕周数" style={{ "--range-progress": weekProgress } as React.CSSProperties} /><div className="week-scale" aria-hidden="true"><span>备孕</span><span>12周</span><span>24周</span><span>40周</span></div></div></Question>}
                </>}
              </section>
              <p className="form-error" role="alert" aria-live="polite">{error}</p>
              <footer className="form-actions"><button type="button" className="secondary-button" style={{ visibility: step === 1 ? "hidden" : "visible" }} onClick={() => { setError(""); setStep(step - 1); }}>上一步</button><button type="button" className="primary-button" onClick={next}>{step === 4 ? "生成评估报告" : "下一步"}</button></footer>
            </form>
          </>}

          {report && <section className="report-panel" id="reportPanel">
            <header className="report-header"><div><p className="eyebrow">ASSESSMENT REPORT</p><h2>{report.title}</h2></div><button type="button" className="secondary-button small" onClick={restart}>重新评估</button></header>
            <p className="report-summary">{report.summary}</p>
            <div className="report-grid"><article className="result-item"><span className="result-label">获取香港身份的通道</span><strong>{report.route}</strong><p>{report.routeReason}</p></article><article className="result-item"><span className="result-label">办理周期</span><strong>{report.cycle}</strong><p>{report.cycleNote}</p></article><article className="result-item"><span className="result-label">服务费</span><strong>{report.cost}</strong><p><span className="policy-note">政策即将收官</span><span className="original-price">{report.originalFee}</span></p></article></div>
            {report.serviceItems.length > 0 && <article className="flow-panel"><div><span className="result-label">服务内容</span></div><ul>{report.serviceItems.map((item) => <li key={item}>{item}</li>)}</ul></article>}
            <section className="cta-strip"><div><p className="eyebrow">免费领取</p><h3>{report.ctaTitle}</h3><p>{report.ctaCopy}</p></div><button type="button" className="primary-button" onClick={openLead}>领取完整手册</button></section>
          </section>}
        </section>
      </section>

      {leadOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setLeadOpen(false); }}>
        <section className="lead-modal" role="dialog" aria-modal="true" aria-labelledby="leadTitle"><button type="button" className="icon-button" onClick={() => setLeadOpen(false)} aria-label="关闭">×</button>
          {!leadSuccess ? <div><p className="eyebrow">免费领取</p><h2 id="leadTitle">完整手册 + 老师解读</h2><p className="modal-copy">留下微信号或手机号，老师会主动联系，并根据你的评估结果发送完整手册。</p>
            <form onSubmit={submitLead}><label><span>称呼</span><input type="text" value={leadName} onChange={(event) => setLeadName(event.target.value)} placeholder="例如：王女士" autoComplete="name" maxLength={50} required /></label><label><span>联系方式</span><select value={contactType} onChange={(event) => setContactType(event.target.value)}><option value="微信号">微信号</option><option value="手机号">手机号</option></select></label><label><span>微信号或手机号</span><input type="text" value={contactValue} onChange={(event) => setContactValue(event.target.value)} placeholder="填写后老师主动联系" autoComplete="tel" maxLength={80} required /></label><label className="honeypot" aria-hidden="true"><span>网站</span><input type="text" value={website} onChange={(event) => setWebsite(event.target.value)} tabIndex={-1} autoComplete="off" /></label><label className="consent-line"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} required /><span>同意将联系方式和评估答案用于发送报告及老师联系，不作其他用途。</span></label><p className="form-error" role="alert" aria-live="polite">{leadStatus}</p><button type="submit" className="primary-button full-width" disabled={submitting}>{submitting ? "正在提交…" : "提交并领取"}</button><button type="button" className="text-button" onClick={copyWechat}>也可以直接复制老师微信</button></form>
          </div> : <div className="lead-success"><span className="success-mark">✓</span><h2>已收到你的信息</h2><p>老师会根据你的评估结果，发送完整手册并做免费解读。</p><div className="wechat-card"><span>老师微信</span><strong>{ADVISOR_WECHAT}</strong></div><button type="button" className="primary-button full-width" onClick={saveImage}>保存/分享报告图片</button><button type="button" className="secondary-button full-width" onClick={copyWechat}>复制老师微信</button><p className={`form-error${leadStatus.startsWith("已") || leadStatus.startsWith("报告") ? " is-success" : ""}`}>{leadStatus}</p>{preview && <><img src={preview} className="report-preview" alt="评估报告图片预览" /><p className="helper-copy">如手机未自动保存，请长按图片选择保存到相册。</p></>}</div>}
        </section>
      </div>}
    </main>
  );
}
