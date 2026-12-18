import { NextResponse } from "next/server";
import { buildInproovalEmailHTML, escHtml } from "@/lib/inproovalEmailTemplate";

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

    const fmtScore = (val: unknown) => {
      const n = Number(val);
      return Number.isFinite(n) ? n.toFixed(1) : "—";
    };
    type CommentItem = string | { participant_name?: string; score_global?: number; comment?: string };
    const commentsList: CommentItem[] = Array.isArray(comments)
      ? comments.filter((c) => {
          if (typeof c === "string") return c.trim().length > 0;
          return Boolean(c && (c.participant_name || c.comment));
        })
      : [];
    const commentsHtml = commentsList.length > 0
      ? commentsList.map((c) => {
          if (typeof c === "string") {
            return `
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #E6E6E8;font-size:13px;line-height:1.55;color:#27272A;">
              “${escHtml(c)}”
            </td>
          </tr>`;
          }
          const name = c.participant_name || "Participante";
          const score = Number.isFinite(Number(c.score_global)) ? `${Number(c.score_global)}/10` : "";
          const text = (c.comment || "").trim();
          return `
          <tr>
            <td style="padding:12px 0;border-bottom:1px solid #E6E6E8;font-size:13px;line-height:1.55;color:#27272A;">
              <div style="margin-bottom:4px;font-size:12px;font-weight:700;color:#0F172A;">
                ${escHtml(name)}${score ? ` <span style="display:inline-block;margin-left:6px;padding:1px 7px;border-radius:999px;background-color:#F0F9FF;border:1px solid #BAE6FD;color:#0284C7;font-size:11px;font-weight:700;">${escHtml(score)}</span>` : ""}
              </div>
              <div style="color:${text ? "#27272A" : "#71717A"};font-style:${text ? "normal" : "italic"};">
                ${text ? `“${escHtml(text)}”` : "Sem comentário escrito."}
              </div>
            </td>
          </tr>`;
        }).join("")
      : `<tr><td style="padding:10px 0;font-size:13px;color:#71717A;">Sem comentários qualitativos registados.</td></tr>`;

    const bodyHtml = `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;margin-bottom:20px;">
        <tr>
          <td style="padding:14px 18px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td style="font-size:12px;color:#64748B;">Código do Evento</td>
                <td align="right" style="font-size:13px;font-weight:700;color:#0F172A;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${escHtml(String(eventCode || "—"))}</td>
              </tr>
              <tr>
                <td style="font-size:12px;color:#64748B;padding-top:6px;">Cliente / Empresa</td>
                <td align="right" style="font-size:13px;font-weight:600;color:#1E293B;padding-top:6px;">${escHtml(String(clientName || "—"))}</td>
              </tr>
              <tr>
                <td style="font-size:12px;color:#64748B;padding-top:6px;">Total de Respostas</td>
                <td align="right" style="font-size:13px;font-weight:700;color:#0284C7;padding-top:6px;">${escHtml(String(totalResponses ?? 0))} participante(s)</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:22px;">
        <tr>
          <td width="23.5%" align="center" style="background-color:#F0F9FF;border:1px solid #BAE6FD;border-radius:12px;padding:14px 8px;">
            <p style="margin:0 0 4px 0;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;color:#0284C7;">Global</p>
            <p style="margin:0;font-size:22px;font-weight:700;color:#0F172A;">${escHtml(fmtScore(avgGlobal))}</p>
            <p style="margin:2px 0 0 0;font-size:10px;color:#64748B;">/ 10</p>
          </td>
          <td width="2%"></td>
          <td width="23.5%" align="center" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:14px 8px;">
            <p style="margin:0 0 4px 0;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;color:#475569;">Dinâmica</p>
            <p style="margin:0;font-size:22px;font-weight:700;color:#0F172A;">${escHtml(fmtScore(avgDinamica))}</p>
            <p style="margin:2px 0 0 0;font-size:10px;color:#64748B;">/ 10</p>
          </td>
          <td width="2%"></td>
          <td width="23.5%" align="center" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:14px 8px;">
            <p style="margin:0 0 4px 0;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;color:#475569;">Aplicação</p>
            <p style="margin:0;font-size:22px;font-weight:700;color:#0F172A;">${escHtml(fmtScore(avgAplicabilidade))}</p>
            <p style="margin:2px 0 0 0;font-size:10px;color:#64748B;">/ 10</p>
          </td>
          <td width="2%"></td>
          <td width="23.5%" align="center" style="background-color:#ECFDF5;border:1px solid #A7F3D0;border-radius:12px;padding:14px 8px;">
            <p style="margin:0 0 4px 0;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;color:#059669;">Facilitação</p>
            <p style="margin:0;font-size:22px;font-weight:700;color:#0F172A;">${escHtml(fmtScore(avgFacilitacao))}</p>
            <p style="margin:2px 0 0 0;font-size:10px;color:#64748B;">/ 10</p>
          </td>
        </tr>
      </table>

      <div style="border-top:1px solid #E6E6E8;padding-top:16px;">
        <p style="margin:0 0 8px 0;font-size:12px;font-weight:700;color:#111114;text-transform:uppercase;letter-spacing:0.6px;">Comentários dos Participantes</p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
          ${commentsHtml}
        </table>
      </div>
    `;

    const htmlBody = buildInproovalEmailHTML({
      pageTitle: subject,
      badgeTop: "AVALIAÇÃO FINAL",
      badgeSub: String(eventCode || "SUPERMARKET PLAY"),
      eyebrow: "RELATÓRIO CONSOLIDADO DE FORMAÇÃO",
      heading: "Resultados da Avaliação",
      subtitle: `Olá ${String(trainerName || "Formador")}, a avaliação da sessão foi encerrada. Segue o resumo consolidado das respostas dos participantes.`,
      bodyHtml,
      supportNote: "Relatório gerado automaticamente após o fecho da avaliação no cockpit do Formador.",
    });

    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey && trainerEmail) {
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
      console.error("[send-evaluation-report] Resend error:", res.status, errDetail);
      const mailtoUrl = trainerEmail
        ? `mailto:${encodeURIComponent(trainerEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(textBody)}`
        : "";
      return NextResponse.json({
        ok: false,
        sentVia: "mailto_fallback",
        mailtoUrl,
        resendStatus: res.status,
        resendError: errDetail || `HTTP ${res.status}`,
      });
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
