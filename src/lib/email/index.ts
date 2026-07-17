/**
 * Minimal email driver. Switches on EMAIL_DRIVER (default 'console').
 *  - console: pretty-prints the email to the dev-server terminal, surfacing any
 *    URL found in the body on its own line so magic links are easy to grab.
 *  - resend: real delivery — stubbed until the Resend phase.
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

function sendViaResend(_args: SendEmailArgs): never {
  throw new Error(
    'The Resend email driver is not implemented yet. Set EMAIL_DRIVER=console for local development.',
  )
}

export async function sendEmail(args: SendEmailArgs): Promise<void> {
  const driver = process.env.EMAIL_DRIVER ?? 'console'
  if (driver === 'resend') {
    sendViaResend(args)
    return
  }
  sendViaConsole(args)
}
