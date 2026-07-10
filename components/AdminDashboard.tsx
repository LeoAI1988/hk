"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { LeadRecord } from "@/db/schema";

type LeadResponse = { leads: LeadRecord[]; page: number; pageSize: number; total: number };

function displayDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("zh-CN", { hour12: false });
}

function DetailGrid({ lead }: { lead: LeadRecord }) {
  const items = [
    ["女方学历", lead.femaleEducation], ["男方学历", lead.maleEducation], ["女方社保", lead.femaleSocial], ["男方社保", lead.maleSocial],
    ["女方公司", lead.femaleCompany === "有" ? `${lead.femaleHolding} / ${lead.femaleRevenue}` : "没有"],
    ["男方公司", lead.maleCompany === "有" ? `${lead.maleHolding} / ${lead.maleRevenue}` : "没有"],
    ["赴港生育计划", lead.birthPlan], ["孕育阶段", lead.pregnancyStage || "—"], ["孕周", lead.pregnancyWeeks ? `${lead.pregnancyWeeks} 周` : "—"],
    ["推荐通道", lead.reportRoute], ["办理周期", lead.reportCycle], ["参考服务费", lead.reportCost],
  ];
  return <div className="admin-detail-grid">{items.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}<div className="admin-detail-wide"><span>推荐理由</span><p>{lead.reportReason}</p></div><div className="admin-detail-wide"><span>报告核心结论</span><p>{lead.reportSummary}</p></div></div>;
}

export function AdminDashboard({ userEmail, signOutPath }: { userEmail: string; signOutPath: string }) {
  const [result, setResult] = useState<LeadResponse>({ leads: [], page: 1, pageSize: 25, total: 0 });
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/admin/leads?page=${page}&pageSize=25&q=${encodeURIComponent(search)}`, { cache: "no-store" });
      const payload = (await response.json()) as LeadResponse & { error?: string };
      if (!response.ok) throw new Error(payload.error || "无法读取客户资料");
      setResult(payload);
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "无法读取客户资料");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  // Loading is driven by URL-equivalent local state, so fetch after page/search changes.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  const pageIds = useMemo(() => result.leads.map((lead) => lead.id), [result.leads]);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));

  function toggle(id: string) {
    setSelected((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  }

  function togglePage() {
    setSelected((current) => {
      const next = new Set(current);
      if (allPageSelected) pageIds.forEach((id) => next.delete(id)); else pageIds.forEach((id) => next.add(id));
      return next;
    });
  }

  async function exportSelected() {
    if (selected.size === 0) return;
    setExporting(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/leads/export", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: [...selected] }) });
      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error || "导出失败");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `香港评估客户-${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
      setMessage(`已导出 ${selected.size} 位客户`);
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "导出失败");
    } finally {
      setExporting(false);
    }
  }

  return (
    <main className="admin-shell">
      <header className="admin-header"><div><p className="eyebrow">LEAD MANAGEMENT</p><h1>客户留资后台</h1><p>共 {result.total} 条客户记录</p></div><div className="admin-account"><span>{userEmail}</span><a href={signOutPath}>退出登录</a></div></header>
      <section className="admin-toolbar admin-card"><form onSubmit={(event) => { event.preventDefault(); setLoading(true); setMessage(""); setPage(1); setSearch(query.trim()); }}><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索称呼或联系方式" maxLength={80} /><button className="secondary-button" type="submit">搜索</button></form><div className="admin-toolbar-actions"><span>已选 {selected.size} 位</span><button className="primary-button" type="button" disabled={selected.size === 0 || exporting} onClick={exportSelected}>{exporting ? "正在导出…" : "导出所选 Excel"}</button></div></section>
      {message && <p className="admin-message" role="status">{message}</p>}
      <section className="admin-card admin-table-card">
        {loading ? <div className="admin-empty">正在读取客户资料…</div> : result.leads.length === 0 ? <div className="admin-empty">暂无客户记录</div> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th><input type="checkbox" checked={allPageSelected} onChange={togglePage} aria-label="全选当前页" /></th><th>提交时间</th><th>称呼</th><th>联系方式</th><th>孕育计划</th><th>推荐通道</th><th>详情</th></tr></thead><tbody>{result.leads.map((lead) => <tr key={lead.id}><td><input type="checkbox" checked={selected.has(lead.id)} onChange={() => toggle(lead.id)} aria-label={`选择 ${lead.leadName}`} /></td><td>{displayDate(lead.createdAt)}</td><td><strong>{lead.leadName}</strong></td><td><span className="admin-contact-type">{lead.contactType}</span>{lead.contactValue}</td><td>{lead.birthPlan === "有" ? `${lead.pregnancyStage}${lead.pregnancyWeeks ? ` / ${lead.pregnancyWeeks}周` : ""}` : "无"}</td><td>{lead.reportRoute}</td><td><details><summary>查看</summary><DetailGrid lead={lead} /></details></td></tr>)}</tbody></table></div>}
        <footer className="admin-pagination"><button className="secondary-button small" type="button" disabled={page <= 1} onClick={() => { setLoading(true); setMessage(""); setPage((value) => value - 1); }}>上一页</button><span>第 {page} / {totalPages} 页</span><button className="secondary-button small" type="button" disabled={page >= totalPages} onClick={() => { setLoading(true); setMessage(""); setPage((value) => value + 1); }}>下一页</button></footer>
      </section>
    </main>
  );
}
