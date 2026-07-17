/**
 * Minimal email driver. Switches on EMAIL_DRIVER (default 'console').
 *  - console: pretty-prints the email to the dev-server terminal, surfacing any
 *    URL found in the body on its own line so magic links are easy to grab.
 *  - resend: real delivery via the Resend REST API (plain fetch, no SDK dep).
 */
export interface SendEmailArgs {
  to: string
  subject: string
  text: string
  html?: string
}

const URL_RE = /https?:\/\/[^\s<>"')]+/g

function extractUrls(args: SendEmailArgs): string[] {
  const found = new Set<string>()
  for (const match of args.text.matchAll(URL_RE)) found.add(match[0])
  if (args.html) for (const match of args.html.matchAll(URL_RE)) found.add(match[0])
  return [...found]
}

function sendViaConsole(args: SendEmailArgs): void {
  const urls = extractUrls(args)
  const lines = [
    '',
    '┌─────────────────────────────────────────────────────────────',
    '│ 📧  EMAIL (console driver)',
    `│ To:      ${args.to}`,
    `│ Subject: ${args.subject}`,
    '├─────────────────────────────────────────────────────────────',
    ...args.text.split('\n').map((l) => `│ ${l}`),
  ]
  if (urls.length) {
    lines.push('├─────────────────────────────────────────────────────────────')
    lines.push('│ 🔗  Links:')
    for (const url of urls) lines.push(`│ ${url}`)
  }
  lines.push('└─────────────────────────────────────────────────────────────', '')
  // eslint-disable-next-line no-console
  console.log(lines.join('\n'))
}

// ---------------------------------------------------------------------------
// Resend — branded HTML template for link emails (magic links / invites).
// ---------------------------------------------------------------------------
const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) =>
    c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;',
  )

/**
 * Dark-navy branded template with a crimson accent bar, ITI wordmark, and a
 * gold call-to-action button. Used only when the email body contains a URL and
 * the caller didn't supply its own `html`. The prose is the plain-text body
 * with the (button-ified) URL line removed so it doesn't read twice.
 */
function brandedLinkHtml(args: SendEmailArgs, url: string): string {
  const paragraphs = args.text
    .split('\n')
    .filter((line) => line.trim() && line.trim() !== url)
    .map(
      (line) =>
        `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#b8bdd0;">${escapeHtml(line)}</p>`,
    )
    .join('')

  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background-color:#0b0f1c;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#0b0f1c;">
      <tr><td align="center" style="padding:40px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background-color:#161d33;border-radius:16px;overflow:hidden;">
          <tr><td style="height:6px;background:linear-gradient(90deg,#a4232e 0%,#ff4d5a 45%,#f2c464 100%);"></td></tr>
          <tr><td style="padding:36px 36px 32px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
            <p style="margin:0 0 24px;font-size:15px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#f2c464;">ITI · Class of 2026</p>
            <h1 style="margin:0 0 20px;font-size:22px;line-height:1.3;color:#f7f4ee;font-weight:700;">${escapeHtml(args.subject)}</h1>
            ${paragraphs}
            <table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 8px;">
              <tr><td style="border-radius:10px;background:linear-gradient(135deg,#f2c464 0%,#b8863b 100%);">
                <a href="${escapeHtml(url)}" style="display:inline-block;padding:14px 32px;font-size:16px;font-weight:700;color:#0b0f1c;text-decoration:none;border-radius:10px;">Sign in →</a>
              </td></tr>
            </table>
            <p style="margin:22px 0 0;font-size:12px;line-height:1.5;color:#6b7189;">If the button doesn't work, copy this link into your browser:<br><a href="${escapeHtml(url)}" style="color:#8a90a8;word-break:break-all;">${escapeHtml(url)}</a></p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`
}

async function sendViaResend(args: SendEmailArgs): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.EMAIL_FROM
  if (!apiKey) throw new Error('RESEND_API_KEY is not set (required for EMAIL_DRIVER=resend)')
  if (!from) throw new Error('EMAIL_FROM is not set (required for EMAIL_DRIVER=resend)')

  const [url] = extractUrls(args)
  const html = args.html ?? (url ? brandedLinkHtml(args, url) : undefined)

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: args.to,
      subject: args.subject,
      text: args.text,
      ...(html ? { html } : {}),
    }),
  })

  if (!res.ok) {
    // Resend returns { name, message, statusCode } on error — surface the
    // message so it lands in sendInvites' failed[] report.
    let detail = `${res.status} ${res.statusText}`
    try {
      const body = (await res.json()) as { message?: string; name?: string }
      if (body?.message) detail = body.message
    } catch {
      // non-JSON error body — keep the status line
    }
    throw new Error(`Resend send failed: ${detail}`)
  }
}

export async function sendEmail(args: SendEmailArgs): Promise<void> {
  const driver = process.env.EMAIL_DRIVER ?? 'console'
  if (driver === 'resend') {
    await sendViaResend(args)
    return
  }
  sendViaConsole(args)
}
