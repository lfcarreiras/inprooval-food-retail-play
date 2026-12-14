import { NextRequest, NextResponse } from "next/server";

function getClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  const raw =
    (xff ? xff.split(",")[0]?.trim() : "") ||
    req.headers.get("x-real-ip")?.trim() ||
    "127.0.0.1";
  if (raw === "::1" || raw === "::ffff:127.0.0.1") return "127.0.0.1";
  return raw;
}

async function callSupabaseRpc(fnName: string, payload: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return { ok: false, error: "Supabase não configurado no servidor." };
  }
  const res = await fetch(`${url}/rest/v1/rpc/${fnName}`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      error: (data as { message?: string })?.message || `Erro Supabase (${res.status})`,
    };
  }
  return data;
}

export async function GET(req: NextRequest) {
  const eventCode = (req.nextUrl.searchParams.get("eventCode") || "").trim().toUpperCase();
  if (!eventCode) {
    return NextResponse.json({ ok: false, error: "eventCode obrigatório" }, { status: 400 });
  }
  const clientIp = getClientIp(req);
  const data = await callSupabaseRpc("rp_get_evaluations", {
    p_event_code: eventCode,
    p_client_ip: clientIp,
  });
  return NextResponse.json({ ...data, client_ip: clientIp });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || "submit");
  const eventCode = String(body.eventCode || "").trim().toUpperCase();
  const clientIp = getClientIp(req);

  if (!eventCode) {
    return NextResponse.json({ ok: false, error: "eventCode obrigatório" }, { status: 400 });
  }

  if (action === "close") {
    const data = await callSupabaseRpc("rp_close_evaluation", {
      p_event_code: eventCode,
    });
    return NextResponse.json(data);
  }

  if (action === "reopen") {
    const data = await callSupabaseRpc("rp_reopen_evaluation", {
      p_event_code: eventCode,
    });
    return NextResponse.json(data);
  }

  const data = await callSupabaseRpc("rp_submit_evaluation", {
    p_event_code: eventCode,
    p_participant_name: String(body.participantName || "Anónimo"),
    p_score_dinamica: Number(body.dinamica || 9),
    p_score_aplicabilidade: Number(body.aplicabilidade || 9),
    p_score_facilitacao: Number(body.facilitacao || 9),
    p_score_global: Number(body.globalScore || 9),
    p_comment: String(body.comment || ""),
    p_client_ip: clientIp,
  });

  return NextResponse.json({ ...data, client_ip: clientIp });
}
