import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email: string = (body.email ?? '').trim().toLowerCase();
    const source: string = (body.source ?? 'direct').slice(0, 100);
    const referrer: string = (body.referrer ?? '').slice(0, 500);
    const userAgent = req.headers.get('user-agent') ?? '';

    // Validate
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ error: 'Valid email required' }, { status: 400 });
    }

    const db = supabaseAdmin();

    // Insert lead (ignore duplicate)
    const { error: dbErr } = await db
      .from('val_sensigrid_leads')
      .insert({ email, source, referrer, user_agent: userAgent });

    if (dbErr) {
      if (dbErr.code === '23505') {
        // Already on the list — still send confirmation silently
        return Response.json({ ok: true, message: 'Already on the list.' });
      }
      console.error('DB error:', dbErr);
      return Response.json({ error: 'Database error' }, { status: 500 });
    }

    // Send confirmation email
    try {
      await resend.emails.send({
        from: 'SensiGrid <noreply@auriflowstudio.com>',
        to: email,
        subject: "You're on the SensiGrid early access list",
        html: `
          <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;background:#0a0a0a;color:#f2f2f2;border-radius:12px">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:28px">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <rect x="2" y="2" width="9" height="9" rx="2" fill="#22d3a5" opacity="0.9"/>
                <rect x="13" y="2" width="9" height="9" rx="2" fill="#22d3a5" opacity="0.5"/>
                <rect x="2" y="13" width="9" height="9" rx="2" fill="#22d3a5" opacity="0.5"/>
                <rect x="13" y="13" width="9" height="9" rx="2" fill="#22d3a5" opacity="0.2"/>
              </svg>
              <strong style="font-size:16px;letter-spacing:-0.02em">SensiGrid</strong>
            </div>
            <h1 style="font-size:22px;font-weight:700;margin:0 0 16px;letter-spacing:-0.02em">You're on the list.</h1>
            <p style="color:#8b8b8b;line-height:1.65;margin:0 0 20px">
              We'll email you when beta opens. You're getting in early — pricing and limits will be
              more generous for the first cohort.
            </p>
            <p style="color:#8b8b8b;line-height:1.65;margin:0 0 32px">
              Hit reply if you want to tell us what sensitivity analysis use cases you wish were better.
              We read every reply.
            </p>
            <hr style="border:none;border-top:1px solid #2a2a2a;margin:0 0 24px"/>
            <p style="color:#555;font-size:12px;margin:0">
              Auriflow Digital LLC · You're receiving this because you signed up at sensigrid.auriflowstudio.com
            </p>
          </div>
        `,
      });
    } catch (emailErr) {
      // Log but don't fail the request
      console.error('Email send failed:', emailErr);
    }

    // Log to agent_log
    try {
      await db.from('agent_log').insert({
        agent_name: 'sensigrid_leads',
        venture: 'sensigrid',
        action: 'signup',
        status: 'ok',
        result: `New signup: ${email}`,
        metadata: { email, source },
      });
    } catch { /* non-critical */ }

    return Response.json({ ok: true, message: "You're on the list." });
  } catch (err) {
    console.error('Leads API error:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
