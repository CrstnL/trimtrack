// send-promo-emails: emails the "welcome back" discount to customers whose promo has not been emailed yet.
// Called once a day by pg_cron (pg_net). Uses the service role key that Supabase injects, never the browser.
// Secrets to set in Supabase: RESEND_API_KEY (required), RESEND_FROM (optional), SITE_URL (optional).
import { createClient } from 'npm:@supabase/supabase-js@2'

const SITE_URL = (Deno.env.get('SITE_URL') ?? 'https://trimtrack-three.vercel.app').replace(/\/$/, '')
const FROM = Deno.env.get('RESEND_FROM') ?? 'TrimTrack <onboarding@resend.dev>'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

function html(name: string, pct: string, code: string, until: string, bookUrl: string, unsubUrl: string) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background-color:#1e3344;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#1e3344;padding:32px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#2b465b;border:1px solid #aec8d9;border-radius:16px;overflow:hidden;">
<tr><td style="background-color:#aec8d9;padding:22px 32px;text-align:center;"><span style="font-family:Impact,'Arial Black',Arial,sans-serif;font-size:30px;letter-spacing:2px;color:#ffffff;">TRIM</span><span style="font-family:Impact,'Arial Black',Arial,sans-serif;font-size:30px;letter-spacing:2px;color:#1e3344;">TRACK</span>
<div style="font-size:11px;letter-spacing:3px;color:#1e3344;margin-top:4px;">BARBERSHOP &amp; SALON BOOKING</div></td></tr>
<tr><td style="padding:36px 32px 8px 32px;text-align:center;">
<h1 style="margin:0 0 14px 0;font-family:Impact,'Arial Black',Arial,sans-serif;font-weight:normal;font-size:30px;letter-spacing:1px;color:#aec8d9;">WE MISS YOU, ${esc(name.toUpperCase())}!</h1>
<p style="margin:0 0 22px 0;font-size:15px;line-height:24px;color:#eef4f8;">It has been a month since your last visit. Time for a fresh look? Book again and we will take <strong style="color:#ffffff;">${esc(pct)}% off</strong> your next appointment.</p>
<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 24px auto;"><tr><td style="border:2px dashed #aec8d9;border-radius:10px;padding:14px 28px;text-align:center;">
<div style="font-size:11px;letter-spacing:2px;color:#a3b8c8;">YOUR OFFER</div>
<div style="font-family:Impact,'Arial Black',Arial,sans-serif;font-size:34px;letter-spacing:1px;color:#ffffff;">${esc(pct)}% OFF</div>
<div style="font-size:12px;color:#a3b8c8;margin-top:4px;">Code ${esc(code)} &middot; valid until ${esc(until)}</div></td></tr></table>
<table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr><td style="background-color:#aec8d9;border-radius:6px;">
<a href="${bookUrl}" target="_blank" style="display:inline-block;padding:14px 34px;font-size:15px;font-weight:bold;letter-spacing:1px;color:#1e3344;text-decoration:none;text-transform:uppercase;">Book my visit</a></td></tr></table>
<p style="margin:24px 0 0 0;font-size:13px;line-height:20px;color:#a3b8c8;">Log in and book as usual. The discount is applied automatically, no code needed. One use per customer.</p></td></tr>
<tr><td style="padding:22px 32px 30px 32px;"><p style="margin:0;font-size:12px;line-height:18px;color:#a3b8c8;border-top:1px solid #375670;padding-top:16px;">Do not want reminders like this? <a href="${unsubUrl}" style="color:#aec8d9;">Unsubscribe</a></p></td></tr>
</table><p style="margin:18px 0 0 0;font-size:11px;color:#a3b8c8;">&copy; TrimTrack</p></td></tr></table></body></html>`
}

Deno.serve(async () => {
  const key = Deno.env.get('RESEND_API_KEY')
  if (!key) return Response.json({ sent: 0, skipped: 'RESEND_API_KEY is not set' })

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: promos, error } = await db
    .from('customer_promos')
    .select('id, code, discount_percent, expires_at, unsubscribe_token, customer:profiles!customer_id(full_name, email, marketing_opt_out, is_active)')
    .is('email_sent_at', null)
    .is('used_appointment_id', null)
    .gt('expires_at', new Date().toISOString())
    .limit(50)
  if (error) return Response.json({ error: error.message }, { status: 500 })

  let sent = 0
  const failed: string[] = []
  for (const p of promos ?? []) {
    // deno-lint-ignore no-explicit-any
    const c = (p as any).customer
    if (!c?.email || c.marketing_opt_out || !c.is_active) {
      await db.from('customer_promos').update({ email_sent_at: new Date().toISOString() }).eq('id', p.id) // nothing to send; do not retry
      continue
    }
    const pct = String(Number(p.discount_percent))
    const until = new Date(p.expires_at).toLocaleDateString('en-PH', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric' })
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM,
        to: [c.email],
        subject: `We miss you! Enjoy ${pct}% off your next visit`,
        html: html(c.full_name.split(' ')[0], pct, p.code, until, `${SITE_URL}/book`, `${SITE_URL}/unsubscribe?token=${p.unsubscribe_token}`),
      }),
    })
    if (res.ok) {
      await db.from('customer_promos').update({ email_sent_at: new Date().toISOString() }).eq('id', p.id)
      sent++
    } else {
      failed.push(`${p.id}: ${res.status}`)
    }
  }
  return Response.json({ sent, failed })
})
