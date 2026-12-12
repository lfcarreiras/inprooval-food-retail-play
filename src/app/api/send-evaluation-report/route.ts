import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      trainerName,
      trainerEmail,
      eventCode,
      clientName,
      totalResponses,
      avgGlobal,
      avgDinamica,
      avgAplicabilidade,
      avgFacilitacao,
      comments,
    } = body;

    if (!eventCode) {
      return NextResponse.json({ ok: false, error: "Código do evento obrigatório." }, { status: 400 });
    }

    const subject = `[Inprooval Supermarket Play] Relatório de Avaliações — ${eventCode}`;
    const commentLines = Array.isArray(comments) && comments.length > 0
      ? comments.map((c: { participant_name: string; score_global: number; comment: string }) =>
          `- ${c.participant_name} (${c.score_global}/10): ${c.comment || "Sem comentário"}`
        )
      : ["- Sem comentários escritos."];

    const textBody = [
      `Olá ${trainerName || "Formador"},`,
      ``,
      `A avaliação do evento ${eventCode} (${clientName || "Workshop Inprooval"}) foi encerrada.`,
      ``,
      `--- RESUMO CONSOLIDADO (ESCALA 1 A 10) ---`,
      `Total de Respostas: ${totalResponses}`,
      `Média Global da Formação: ${avgGlobal} / 10`,
      `• Dinâmica & Clareza do Jogo: ${avgDinamica} / 10`,
      `• Aplicabilidade ao Trabalho Real: ${avgAplicabilidade} / 10`,
      `• Qualidade da Facilitação: ${avgFacilitacao} / 10`,
      ``,
      `--- COMENTÁRIOS DOS PARTICIPANTES ---`,
      ...commentLines,
      ``,
      `Inprooval® · inprooval.pt`,
    ].join("\n");

    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey && trainerEmail) {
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

    const mailtoUrl = trainerEmail
      ? `mailto:${encodeURIComponent(trainerEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(textBody)}`
      : "";
    return NextResponse.json({
      ok: true,
      sentVia: "mailto_fallback",
      mailtoUrl,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Erro ao enviar relatório." }, { status: 500 });
  }
}
