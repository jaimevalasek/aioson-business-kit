import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { processOutbox } from "@/lib/services/outbox-processor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Trigger HTTP do worker (wiring serverless/cron externo). Protegido por segredo.
export async function POST(req: Request) {
  const provided = req.headers.get("x-jobs-secret");
  if (!env.JOBS_TRIGGER_SECRET || provided !== env.JOBS_TRIGGER_SECRET) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const result = await processOutbox();
  return NextResponse.json({ ok: true, ...result });
}
