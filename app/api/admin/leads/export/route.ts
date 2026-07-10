import { inArray } from "drizzle-orm";
import writeExcelFile from "write-excel-file/universal";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import { getDb } from "@/db";
import { leads } from "@/db/schema";
import { isRuntimeAdminEmail } from "@/lib/admin-authorization";
import { buildExcelSheet } from "@/lib/excel";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "请先登录" }, { status: 401 });
  if (!isRuntimeAdminEmail(user.email)) return Response.json({ error: "当前账号没有后台权限" }, { status: 403 });

  let body: { ids?: unknown };
  try {
    body = (await request.json()) as { ids?: unknown };
  } catch {
    return Response.json({ error: "导出请求格式无效" }, { status: 400 });
  }
  const ids = Array.isArray(body.ids)
    ? [...new Set(body.ids.filter((id): id is string => typeof id === "string" && id.length <= 64))]
    : [];
  if (ids.length === 0) return Response.json({ error: "请至少选择一位客户" }, { status: 400 });
  if (ids.length > 500) return Response.json({ error: "单次最多导出 500 位客户" }, { status: 400 });

  const db = getDb();
  const found = await db.select().from(leads).where(inArray(leads.id, ids));
  const byId = new Map(found.map((lead) => [lead.id, lead]));
  const ordered = ids.map((id) => byId.get(id)).filter((lead): lead is NonNullable<typeof lead> => Boolean(lead));
  if (ordered.length === 0) return Response.json({ error: "没有找到所选客户" }, { status: 404 });

  const blob = await writeExcelFile(buildExcelSheet(ordered), {
    columns: [18, 14, 12, 20, 10, 18, 12, 12, 12, 12, 12, 14, 14, 12, 14, 14, 12, 14, 8, 28, 45, 14, 16, 60, 60].map((width) => ({ width })),
  }).toBlob();
  const date = new Date().toISOString().slice(0, 10);
  return new Response(blob, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="hk-leads-${date}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
