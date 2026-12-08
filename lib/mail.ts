import nodemailer, { type Transporter } from "nodemailer";

/** Sends email through the owner's Gmail with an app password. Set GMAIL_USER and GMAIL_APP_PASSWORD in Vercel. */
export const mailReady = () => !!(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);

let transport: Transporter | null = null;
function tx() {
  transport ??= nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
  });
  return transport;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** The sign-in / verification email: one button, a plain link, and why they got it. */
export async function sendLoginEmail(to: string, name: string, link: string, isNew: boolean) {
  const subject = isNew ? "Confirm your email for Prodscope" : "Your Prodscope sign-in link";
  const action = isNew ? "Confirm my email" : "Sign in to Prodscope";
  const intro = isNew
    ? "Thanks for signing up. Confirm your email to save your progress on every device."
    : "Here's your link to sign in. No password needed.";
  const text = `Hi ${name},\n\n${intro}\n\n${action}: ${link}\n\nThis link works once and expires in 30 minutes. If you didn't ask for it, you can ignore this email.\n\nProdscope, the practice gym for product thinking\nFirstbeam Labs, Bengaluru`;
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#18181b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border-radius:16px;padding:32px" cellpadding="0" cellspacing="0">
<tr><td style="font-size:20px;font-weight:800;padding-bottom:16px">prodscope</td></tr>
<tr><td style="font-size:16px;line-height:24px;padding-bottom:8px">Hi ${esc(name)},</td></tr>
<tr><td style="font-size:16px;line-height:24px;padding-bottom:24px">${esc(intro)}</td></tr>
<tr><td style="padding-bottom:24px"><a href="${esc(link)}" style="display:inline-block;background:#16a34a;color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:14px 24px;border-radius:12px">${action}</a></td></tr>
<tr><td style="font-size:14px;line-height:20px;color:#52525b;padding-bottom:16px">This link works once and expires in 30 minutes. If the button doesn't work, copy this into your browser:<br><a href="${esc(link)}" style="color:#4f46e5;word-break:break-all">${esc(link)}</a></td></tr>
<tr><td style="font-size:13px;line-height:20px;color:#71717a;border-top:1px solid #e4e4e7;padding-top:16px">If you didn't ask for this, ignore this email; nothing will happen. Prodscope, Firstbeam Labs, Bengaluru, India.</td></tr>
</table></td></tr></table></body></html>`;
  await tx().sendMail({ from: { name: "Prodscope", address: process.env.GMAIL_USER! }, to, subject, text, html });
}
