type EmailTemplate = {
	eyebrow: string;
	title: string;
	message: string;
	button: string;
	url: string;
	note: string;
};

const escapeHtml = (value: string) =>
	value.replace(
		/[&<>"']/g,
		(character) =>
			({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
				character
			] ?? character,
	);

export function emailTemplate({
	eyebrow,
	title,
	message,
	button,
	url,
	note,
}: EmailTemplate) {
	const link = escapeHtml(url);
	return `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:#f5f6f6;color:#202829;font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${escapeHtml(message)}</div>
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#f5f6f6;"><tr><td align="center" style="padding:40px 16px;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:560px;background:#ffffff;border:1px solid #e5e9e9;">
      <tr><td style="padding:30px 32px;border-bottom:1px solid #e5e9e9;font-family:'Courier New',Courier,monospace;font-size:13px;font-weight:700;letter-spacing:-0.02em;">FISCAL DE BOLSO<span style="color:#849093;"> / ${escapeHtml(eyebrow)}</span></td></tr>
      <tr><td style="padding:40px 32px 36px;">
        <h1 style="margin:0 0 18px;font-family:'Courier New',Courier,monospace;font-size:28px;line-height:1.25;font-weight:500;letter-spacing:-0.04em;">${escapeHtml(title)}</h1>
        <p style="margin:0 0 28px;color:#647174;font-size:15px;line-height:1.7;">${escapeHtml(message)}</p>
        <table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="#263032" style="background:#263032;"><a href="${link}" style="display:inline-block;padding:14px 22px;color:#ffffff;font-family:'Courier New',Courier,monospace;font-size:13px;font-weight:700;text-decoration:none;">${escapeHtml(button)} &rarr;</a></td></tr></table>
        <p style="margin:28px 0 0;color:#647174;font-size:12px;line-height:1.6;">${escapeHtml(note)}</p>
      </td></tr>
      <tr><td style="padding:22px 32px;border-top:1px solid #e5e9e9;color:#849093;font-size:11px;line-height:1.6;">Se o botão não funcionar, copie este link:<br><a href="${link}" style="color:#263032;word-break:break-all;">${link}</a></td></tr>
    </table>
    <p style="margin:20px 0 0;color:#849093;font-size:11px;">Fiscal de Bolso · Suas despesas, organizadas na web.</p>
  </td></tr></table>
</body>
</html>`;
}
