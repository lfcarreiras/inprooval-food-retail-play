import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminSession";
import { buildInproovalEmailHTML, escHtml } from "@/lib/inproovalEmailTemplate";

export async function POST(req: Request) {
  try {
    if (!isAdminRequest(req)) {
      return NextResponse.json(
        { ok: false, error: "Sessão de Administrador necessária para enviar credenciais." },
        { status: 401 }
      );
    }
    const body = await req.json();
    const {
      trainerName,
      trainerEmail,
      eventCode,
      clientName,
      startsAt,
      endsAt,
      trainerPin,
      participantPin,
      participantPinRequired,
      portalUrl,
    } = body;

    if (!trainerEmail || !eventCode) {
      return NextResponse.json(
        { ok: false, error: "Email do formador e código do evento são obrigatórios." },
        { status: 400 }
      );
    }

    const subject = `[Inprooval Supermarket Play] Credenciais do Evento ${eventCode}`;
    const textBody = [
      `Olá ${trainerName || "Formador"},`,
      ``,
      `Foi criado/atualizado o evento ${eventCode} (${clientName || "Workshop Inprooval"}) no Inprooval® Supermarket Play.`,
      ``,
      `Validade: ${startsAt ? new Date(startsAt).toLocaleString("pt-PT") : ""} até ${endsAt ? new Date(endsAt).toLocaleString("pt-PT") : ""}`,
      `Portal de Acesso: ${portalUrl || ""}`,
      ``,
      `--- CREDENCIAIS FORMADOR ---`,
      `Código do Evento: ${eventCode}`,
      `Password Formador: ${trainerPin}`,
      ``,
      `--- CREDENCIAIS PARTICIPANTES ---`,
      `Código do Evento: ${eventCode}`,
      `Password Participantes: ${participantPinRequired ? participantPin || "—" : "Sem PIN obrigatório"}`,
      `Postos disponíveis: Cliente 1, Cliente 2, Loja, Cafetaria, Pizzaria, Armazém, Entreposto, Administrativo, Fábrica e Observadores 1–5.`,
      ``,
      `No final do workshop, aceda ao cockpit "Avaliação da Formação" para fechar a avaliação e receber o relatório consolidado por email.`,
      ``,
      `Inprooval® · inprooval.pt`,
    ].join("\n");

    const fmtDate = (iso?: string) => {
      if (!iso) return "—";
      try {
        return new Date(iso).toLocaleString("pt-PT", { dateStyle: "short", timeStyle: "short" });
      } catch {
        return iso;
      }
    };
    const isTrial = String(eventCode || "").toUpperCase().startsWith("TRL");
    const safePortalUrl = portalUrl || "https://inprooval-food-retail-play.vercel.app/s/ypengwhmmdf2df85dgcdxdu74avhwx9m";

    const bodyHtml = `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;margin-bottom:20px;">
        <tr>
          <td style="padding:16px 20px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td style="padding-bottom:8px;font-size:12px;color:#64748B;text-transform:uppercase;letter-spacing:0.6px;font-weight:700;">Código do Evento</td>
                <td align="right" style="padding-bottom:8px;font-size:14px;font-weight:700;color:#0F172A;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${escHtml(String(eventCode || "—"))}</td>
              </tr>
              <tr>
                <td style="padding-bottom:8px;font-size:12px;color:#64748B;border-top:1px solid #E2E8F0;padding-top:8px;">Cliente / Organização</td>
                <td align="right" style="padding-bottom:8px;font-size:13px;font-weight:600;color:#1E293B;border-top:1px solid #E2E8F0;padding-top:8px;">${escHtml(String(clientName || "—"))}</td>
              </tr>
              <tr>
                <td style="font-size:12px;color:#64748B;border-top:1px solid #E2E8F0;padding-top:8px;">Validade da Licença</td>
                <td align="right" style="font-size:13px;font-weight:600;color:#0F172A;border-top:1px solid #E2E8F0;padding-top:8px;">${escHtml(fmtDate(startsAt))} → ${escHtml(fmtDate(endsAt))}</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:22px;">
        <tr>
          <td width="48%" valign="top" style="background-color:#F0F9FF;border:1px solid #BAE6FD;border-radius:12px;padding:16px;">
            <p style="margin:0 0 6px 0;font-size:11px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;color:#0284C7;">Formador (Torre Controlo)</p>
            <p style="margin:0 0 4px 0;font-size:12px;color:#475569;">${escHtml(String(trainerName || "Formador"))}</p>
            <p style="margin:0;font-size:20px;font-weight:700;letter-spacing:1.2px;color:#0F172A;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${escHtml(String(trainerPin || "—"))}</p>
          </td>
          <td width="4%"></td>
          <td width="48%" valign="top" style="background-color:#ECFDF5;border:1px solid #A7F3D0;border-radius:12px;padding:16px;">
            <p style="margin:0 0 6px 0;font-size:11px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;color:#059669;">Participantes (Postos)</p>
            <p style="margin:0 0 4px 0;font-size:12px;color:#475569;">${participantPinRequired ? "PIN obrigatório na entrada" : "Entrada direta (sem PIN)"}</p>
            <p style="margin:0;font-size:20px;font-weight:700;letter-spacing:1.2px;color:#0F172A;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${participantPinRequired ? escHtml(String(participantPin || "—")) : "Livre"}</p>
          </td>
        </tr>
      </table>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:22px;">
        <tr>
          <td align="center">
            <a href="${escHtml(safePortalUrl)}" target="_blank" style="display:inline-block;background-color:#0F172A;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:13px 28px;border-radius:10px;letter-spacing:0.2px;">
              Aceder ao Portal Supermarket Play →
            </a>
          </td>
        </tr>
      </table>

      <div style="border-top:1px solid #E6E6E8;padding-top:16px;">
        <p style="margin:0 0 8px 0;font-size:12px;font-weight:700;color:#111114;text-transform:uppercase;letter-spacing:0.6px;">Postos da Simulação Lean</p>
        <p style="margin:0;font-size:13px;line-height:1.6;color:#52525B;">
          Clientes • Loja • Cafetaria • Pizzaria • Armazém • Entreposto • Administrativo • Fábrica • Observadores • Avaliação Final
        </p>
      </div>
    `;

    const htmlBody = buildInproovalEmailHTML({
      pageTitle: subject,
      badgeTop: isTrial ? "LICENÇA TRIAL" : "WORKSHOP OFICIAL",
      badgeSub: String(eventCode || "SUPERMARKET PLAY"),
      eyebrow: "INPROOVAL® SUPERMARKET PLAY",
      heading: isTrial ? "Acesso Trial Ativado" : "Credenciais de Workshop",
      subtitle: `Olá ${String(trainerName || "Formador")}, seguem os dados de acesso e credenciais para a sessão de simulação Lean.`,
      bodyHtml,
      supportNote: "Este e-mail contém credenciais de acesso geradas automaticamente pelo sistema Inprooval® Supermarket Play.",
    });

    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey) {
      const fromAddr = process.env.RESEND_FROM_EMAIL || "Inprooval Supermarket Play <sistema@inprooval.pt>";
      const bccAddr = (process.env.RESEND_BCC_EMAIL || "geral@inprooval.pt").trim();
      const includeBcc = bccAddr && bccAddr.toLowerCase() !== String(trainerEmail).trim().toLowerCase();
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddr,
          reply_to: "Inprooval Suporte <suporte@inprooval.pt>",
          to: [trainerEmail],
          ...(includeBcc ? { bcc: [bccAddr] } : {}),
          subject,
          html: htmlBody,
          text: textBody,
        }),
      });
      if (res.ok) {
        return NextResponse.json({ ok: true, sentVia: "resend" });
      }
      const errDetail = await res.text().catch(() => "");
      console.error("[send-trainer-invite] Resend error:", res.status, errDetail);
      const mailtoUrl = `mailto:${encodeURIComponent(trainerEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(textBody)}`;
      return NextResponse.json({
        ok: false,
        sentVia: "mailto_fallback",
        mailtoUrl,
        resendStatus: res.status,
        resendError: errDetail || `HTTP ${res.status}`,
        message: `Resend recusou o envio (HTTP ${res.status}): ${errDetail}`,
      });
    }

    const mailtoUrl = `mailto:${encodeURIComponent(trainerEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(textBody)}`;
    return NextResponse.json({
      ok: true,
      sentVia: "mailto_fallback",
      mailtoUrl,
      message: "RESEND_API_KEY não configurada no servidor; disponível link direto de email.",
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Erro ao processar envio." }, { status: 500 });
  }
}
