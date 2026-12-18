import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  checkLoginRateLimit,
  clearLoginRateLimit,
  createAdminSessionToken,
  verifyAdminPin,
} from "@/lib/adminSession";

export async function POST(req: Request) {
  try {
    const forwarded = req.headers.get("x-forwarded-for") || "";
    const ip = forwarded.split(",")[0]?.trim() || "unknown";

    const rate = checkLoginRateLimit(ip);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: `Demasiadas tentativas. Aguarde ${rate.retryAfterSec ?? 60}s antes de tentar novamente.`,
        },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const pin = String(body?.pin || "");

    if (!verifyAdminPin(pin)) {
      return NextResponse.json(
        { ok: false, error: "PIN de Administrador incorreto." },
        { status: 401 }
      );
    }

    clearLoginRateLimit(ip);
    const token = createAdminSessionToken();
    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 12 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: "Erro ao validar autenticação." }, { status: 500 });
  }
}
