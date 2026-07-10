import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { leads } from "@/db/schema";
import { validateLeadSubmission, type LeadSubmissionInput } from "@/lib/lead-validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 50_000) return Response.json({ error: "提交内容过大" }, { status: 413 });

  let input: LeadSubmissionInput;
  try {
    input = (await request.json()) as LeadSubmissionInput;
  } catch {
    return Response.json({ error: "提交内容格式无效" }, { status: 400 });
  }

  const validation = validateLeadSubmission(input);
  if (!validation.ok) return Response.json({ error: validation.error }, { status: 400 });
  if (validation.isSpam || !validation.record) return Response.json({ ok: true }, { status: 201 });

  const db = getDb();
  try {
    await db.insert(leads).values(validation.record);
    return Response.json({ ok: true, leadId: validation.record.id }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? `${error.message}\n${error.cause instanceof Error ? error.cause.message : ""}` : "";
    if (message.includes("UNIQUE constraint failed") || message.includes("leads_submission_id_unique")) {
      const existing = await db.select({ id: leads.id }).from(leads).where(eq(leads.submissionId, validation.record.submissionId)).limit(1);
      return Response.json({ ok: true, duplicate: true, leadId: existing[0]?.id ?? null }, { status: 200, headers: { "Cache-Control": "no-store" } });
    }
    return Response.json({ error: "暂时无法保存，请稍后重试" }, { status: 500 });
  }
}
