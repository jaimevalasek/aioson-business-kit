import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { testConnection } from "@/lib/services/aioson-client";

export async function POST() {
  const session = await getSession();
  if (!session.operator) {
    return NextResponse.json({ ok: false, error: "Não autorizado" }, { status: 401 });
  }

  const result = await testConnection();
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error });
  }
  return NextResponse.json({ ok: true, apps: result.data.length });
}
