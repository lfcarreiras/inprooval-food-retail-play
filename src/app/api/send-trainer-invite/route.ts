import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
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

    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey) {
      const fromAddr = process.env.RESEND_FROM_EMAIL || "Inprooval Supermarket Play <onboarding@resend.dev>";
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddr,
          to: [trainerEmail],
          subject,
          text: textBody,
        }),
      });
      if (res.ok) {
        return NextResponse.json({ ok: true, sentVia: "resend" });
      }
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
