import { and, count, desc, like, or } from "drizzle-orm";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import { getDb } from "@/db";
import { leads } from "@/db/schema";
import { isRuntimeAdminEmail } from "@/lib/admin-authorization";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "请先登录" }, { status: 401 });
  if (!isRuntimeAdminEmail(user.email)) return Response.json({ error: "当前账号没有后台权限" }, { status: 403 });

  const url = new URL(request.url);
  const query = (url.searchParams.get("q") || "").trim().slice(0, 80);
  const page = Math.max(1, Number.parseInt(url.searchParams.get("page") || "1", 10) || 1);
  const pageSize = Math.min(100, Math.max(10, Number.parseInt(url.searchParams.get("pageSize") || "25", 10) || 25));
  const filter = query ? or(like(leads.leadName, `%${query}%`), like(leads.contactValue, `%${query}%`)) : undefined;
  const db = getDb();
  const [rows, totals] = await Promise.all([
    db.select().from(leads).where(filter ? and(filter) : undefined).orderBy(desc(leads.createdAt)).limit(pageSize).offset((page - 1) * pageSize),
    db.select({ value: count() }).from(leads).where(filter ? and(filter) : undefined),
  ]);

  return Response.json(
    { leads: rows, page, pageSize, total: totals[0]?.value ?? 0 },
    { headers: { "Cache-Control": "no-store" } },
  );
}
