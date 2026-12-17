/**
 * Template Oficial de E-mails Automáticos Inprooval® Supermarket Play
 * Design System Editorial Swiss Neo-Modernist v2.0 (Inprooval® · EyeQ Lda)
 */

export function escHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildInproovalEmailHTML({
  pageTitle,
  badgeTop,
  badgeSub,
  eyebrow,
  heading,
  subtitle,
  bodyHtml,
  supportNote,
}: {
  pageTitle: string;
  badgeTop: string;
  badgeSub: string;
  eyebrow: string;
  heading: string;
  subtitle: string;
  bodyHtml: string;
  supportNote: string;
}): string {
  return `<!DOCTYPE html>
<html lang="pt">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escHtml(pageTitle)}</title>
</head>
<body style="margin: 0; padding: 32px 16px; background-color: #FAFAFB; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0F172A; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 620px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #E6E6E8; border-radius: 20px; overflow: hidden;">

    <!-- Cabeçalho Editorial Branco: Logo Inprooval® + Metadado -->
    <tr>
      <td style="padding: 26px 32px 22px 32px; border-bottom: 1px solid #E6E6E8;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td align="left" valign="middle">
              <a href="https://www.inprooval.pt" target="_blank" style="text-decoration: none;">
                <img src="https://www.inprooval.pt/assets/logo_email_hd.png" alt="Inprooval®" width="136" style="width: 136px; height: auto; display: block; border: 0;" />
              </a>
            </td>
            <td align="right" valign="middle" style="font-family: 'JetBrains Mono', 'Courier New', monospace; font-size: 11px; color: #5F6168; line-height: 1.5;">
              <span style="color: #10B981; font-weight: 600;">${escHtml(badgeTop)}</span><br />
              ${escHtml(badgeSub)}
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Conteúdo Principal -->
    <tr>
      <td style="padding: 32px;">
        <div style="font-family: 'JetBrains Mono', 'Courier New', monospace; font-size: 11px; font-weight: 500; color: #0EA5E9; letter-spacing: 0.04em; margin-bottom: 8px;">
          ${escHtml(eyebrow)}
        </div>
        <h1 style="margin: 0 0 6px 0; font-size: 24px; font-weight: 600; letter-spacing: -0.03em; line-height: 1.15; color: #0F172A;">
          ${escHtml(heading)}<span style="color: #0EA5E9;">.</span>
        </h1>
        <p style="margin: 0 0 24px 0; font-family: 'JetBrains Mono', 'Courier New', monospace; font-size: 12px; color: #5F6168;">
          ${escHtml(subtitle)}
        </p>

        ${bodyHtml}

        <!-- Bloco de Suporte -->
        <div style="background-color: #FAFAFB; border: 1px solid #E6E6E8; border-left: 3px solid #0EA5E9; border-radius: 12px; padding: 16px 18px; margin-bottom: 26px;">
          <div style="font-family: 'JetBrains Mono', 'Courier New', monospace; font-size: 11px; font-weight: 600; color: #0F172A; letter-spacing: 0.04em; margin-bottom: 6px;">
            Informação &amp; Suporte Técnico
          </div>
          <p style="margin: 0; font-size: 12.5px; color: #5F6168; line-height: 1.55;">
            ${escHtml(supportNote)}
          </p>
          <p style="margin: 10px 0 0 0; font-size: 12.5px; color: #5F6168; line-height: 1.55;">
            <strong style="color: #0F172A; font-weight: 600;">Suporte direto Inprooval®:</strong><br />
            Responda a este email ou contacte <a href="mailto:suporte@inprooval.pt" style="color: #0EA5E9; text-decoration: none; font-weight: 500;">suporte@inprooval.pt</a> · <a href="tel:+351935241876" style="color: #0F172A; text-decoration: none; font-weight: 500;">+351 935 241 876</a>
          </p>
        </div>

        <!-- Assinatura Editorial Inprooval® v2.0 -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top: 1px solid #E6E6E8; padding-top: 20px;">
          <tr>
            <td valign="middle" style="padding-top: 20px; width: 155px; padding-right: 18px;">
              <a href="https://www.inprooval.pt" target="_blank" style="text-decoration: none;">
                <img src="https://www.inprooval.pt/assets/logo_email_hd.png" alt="Inprooval®" width="136" style="width: 136px; height: auto; display: block; border: 0;" />
              </a>
            </td>
            <td valign="middle" style="padding-top: 20px; border-left: 1px solid #E6E6E8; padding-left: 18px;">
              <div style="font-family: 'JetBrains Mono', 'Courier New', monospace; font-size: 10.5px; color: #0EA5E9; letter-spacing: 0.04em;">
                Estratégia · Processos · Tecnologia
              </div>
              <div style="font-size: 12px; color: #0F172A; font-weight: 500; margin-top: 4px;">
                Inprooval® é operada por EyeQ Lda
              </div>
              <div style="font-size: 11.5px; color: #5F6168; margin-top: 3px;">
                <a href="https://www.inprooval.pt" style="color: #0F172A; text-decoration: none;">www.inprooval.pt</a>
                <span style="color: #E6E6E8; margin: 0 5px;">·</span>
                <a href="mailto:suporte@inprooval.pt" style="color: #0EA5E9; text-decoration: none;">suporte@inprooval.pt</a>
                <span style="color: #E6E6E8; margin: 0 5px;">·</span>
                <a href="tel:+351935241876" style="color: #5F6168; text-decoration: none;">+351 935 241 876</a>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
