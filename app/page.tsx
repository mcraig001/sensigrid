'use client';
import { useState } from 'react';
import Link from 'next/link';

export default function LandingPage() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setState('loading');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          source: new URLSearchParams(window.location.search).get('utm_source') ?? 'direct',
          referrer: document.referrer || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Something went wrong');
      setState('done');
      setMessage("You're on the list. We'll email you when beta opens.");
    } catch (err: unknown) {
      setState('error');
      setMessage(err instanceof Error ? err.message : 'Something went wrong. Try again.');
    }
  }

  return (
    <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh' }}>
      {/* Nav */}
      <nav style={{ borderBottom: '1px solid var(--border)', padding: '0 24px' }}>
        <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 56 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <GridIcon />
            <span style={{ fontWeight: 700, letterSpacing: '-0.02em', fontSize: 18 }}>SensiGrid</span>
          </div>
          <a href="/app" style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 500, textDecoration: 'none', border: '1px solid var(--accent)', padding: '5px 14px', borderRadius: 6, transition: 'background 0.15s' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(34,211,165,0.08)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
            Try beta →
          </a>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ maxWidth: 720, margin: '0 auto', padding: '88px 24px 64px' }}>
        <div style={{ display: 'inline-block', background: 'rgba(34,211,165,0.1)', color: 'var(--accent)', fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', padding: '4px 12px', borderRadius: 99, marginBottom: 24, textTransform: 'uppercase' }}>
          Early Access
        </div>

        <h1 style={{ fontSize: 'clamp(32px, 5vw, 52px)', fontWeight: 800, lineHeight: 1.1, letterSpacing: '-0.03em', marginBottom: 20 }}>
          Run sensitivities on Excel models{' '}
          <span style={{ color: 'var(--accent)' }}>without wrecking your file.</span>
        </h1>

        <p style={{ fontSize: 18, color: 'var(--text-muted)', lineHeight: 1.65, marginBottom: 32, maxWidth: 580 }}>
          Upload your .xlsx. Pick inputs. Pick an output. Get a tornado chart and a clean export
          in 60 seconds. Your original file stays untouched.
        </p>

        {/* Email capture */}
        {state === 'done' ? (
          <div style={{ background: 'rgba(34,211,165,0.1)', border: '1px solid rgba(34,211,165,0.3)', borderRadius: 10, padding: '16px 20px', color: 'var(--accent)', fontWeight: 500 }}>
            ✓ {message}
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              type="email"
              required
              placeholder="your@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              style={{
                flex: '1 1 220px', padding: '12px 16px', borderRadius: 8, fontSize: 15,
                background: 'var(--bg-surface)', border: '1px solid var(--border)',
                color: 'var(--text)', outline: 'none', minWidth: 200,
              }}
            />
            <button
              type="submit"
              disabled={state === 'loading'}
              style={{
                padding: '12px 24px', borderRadius: 8, fontSize: 15, fontWeight: 600,
                background: state === 'loading' ? 'var(--accent-dim)' : 'var(--accent)',
                color: '#000', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap',
              }}
            >
              {state === 'loading' ? 'Joining…' : 'Get early access'}
            </button>
          </form>
        )}
        {state === 'error' && (
          <p style={{ marginTop: 10, fontSize: 13, color: '#f87171' }}>{message}</p>
        )}
        <p style={{ marginTop: 12, fontSize: 12, color: 'var(--text-dim)' }}>
          No credit card. No spam. Unsubscribe anytime.
        </p>
        <p style={{ marginTop: 16, fontSize: 14, color: 'var(--text-dim)' }}>
          Already want to try it?{' '}
          <a href="/app" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>Open the tool →</a>
        </p>
      </section>

      {/* Problem */}
      <section style={{ background: 'var(--bg-surface)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '60px 24px' }}>
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <h2 style={{ fontSize: 13, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: 24 }}>The problem</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[
              'Data tables balloon your file from 2MB to 80MB',
              'Recalc takes 3+ minutes every time you tweak an assumption',
              'So you stop running sensitivities. And your board deck suffers.',
            ].map((text, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                <span style={{ color: '#ef4444', fontWeight: 700, marginTop: 2, flexShrink: 0 }}>✗</span>
                <p style={{ fontSize: 17, color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section style={{ maxWidth: 720, margin: '0 auto', padding: '72px 24px' }}>
        <h2 style={{ fontSize: 13, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: 40 }}>How it works</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 32 }}>
          {[
            { n: '01', title: 'Drop your .xlsx', body: 'Drag and drop your Excel model. Nothing is stored — your file is parsed in memory and discarded.' },
            { n: '02', title: 'Click your cells', body: 'Click input variables and your output cell. Set ranges or use our ±20% default.' },
            { n: '03', title: 'Download results', body: 'Get a tornado chart, heatmap, and a fresh .xlsx with the full scenario matrix.' },
          ].map(({ n, title, body }) => (
            <div key={n}>
              <div style={{ fontSize: 36, fontWeight: 800, color: 'var(--border)', letterSpacing: '-0.04em', marginBottom: 12, fontVariantNumeric: 'tabular-nums' }}>{n}</div>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8, margin: '0 0 8px' }}>{title}</h3>
              <p style={{ fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.6, margin: 0 }}>{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing preview */}
      <section style={{ background: 'var(--bg-surface)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '72px 24px' }}>
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <h2 style={{ fontSize: 13, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: 8 }}>Pricing</h2>
          <p style={{ color: 'var(--text-dim)', fontSize: 14, marginBottom: 36 }}>Early access is free. Paid plans launch with beta.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
            {[
              { plan: 'Individual', price: '$29/mo', desc: 'Unlimited runs. 1 user.' },
              { plan: 'Team', price: '$99/mo', desc: '5 seats. Run history. Shareable links.', highlight: true },
              { plan: 'Enterprise', price: 'Custom', desc: 'SSO, audit trail, on-prem option.' },
            ].map(({ plan, price, desc, highlight }) => (
              <div key={plan} style={{
                padding: '20px 20px', borderRadius: 10,
                background: highlight ? 'rgba(34,211,165,0.06)' : 'var(--bg-raised)',
                border: highlight ? '1px solid rgba(34,211,165,0.3)' : '1px solid var(--border)',
              }}>
                <div style={{ fontSize: 13, color: highlight ? 'var(--accent)' : 'var(--text-muted)', fontWeight: 600, marginBottom: 4 }}>{plan}</div>
                <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 6 }}>{price}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Credibility */}
      <section style={{ maxWidth: 720, margin: '0 auto', padding: '64px 24px' }}>
        <blockquote style={{ borderLeft: '3px solid var(--accent)', paddingLeft: 20, margin: 0 }}>
          <p style={{ fontSize: 18, fontStyle: 'italic', color: 'var(--text-muted)', lineHeight: 1.65, marginBottom: 12 }}>
            "Built by an FP&A director who got tired of killing models with data tables."
          </p>
        </blockquote>

        {/* Second CTA */}
        <div style={{ marginTop: 48 }}>
          <p style={{ fontSize: 16, color: 'var(--text-muted)', marginBottom: 16 }}>Ready to stop dreading sensitivity runs?</p>
          {state === 'done' ? (
            <div style={{ color: 'var(--accent)', fontWeight: 500 }}>✓ You&apos;re on the list.</div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input
                type="email"
                required
                placeholder="your@email.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                style={{
                  flex: '1 1 220px', padding: '12px 16px', borderRadius: 8, fontSize: 15,
                  background: 'var(--bg-surface)', border: '1px solid var(--border)',
                  color: 'var(--text)', outline: 'none',
                }}
              />
              <button type="submit" disabled={state === 'loading'}
                style={{ padding: '12px 24px', borderRadius: 8, fontSize: 15, fontWeight: 600, background: 'var(--accent)', color: '#000', border: 'none', cursor: 'pointer' }}>
                Get early access
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--border)', padding: '24px', textAlign: 'center' }}>
        <p style={{ fontSize: 12, color: 'var(--text-dim)', margin: 0 }}>
          Auriflow Digital LLC · © 2026 ·{' '}
          <Link href="/privacy" style={{ color: 'var(--text-dim)', textDecoration: 'underline' }}>Privacy</Link>
        </p>
      </footer>
    </div>
  );
}

function GridIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <rect x="2" y="2" width="9" height="9" rx="2" fill="#22d3a5" opacity="0.9" />
      <rect x="13" y="2" width="9" height="9" rx="2" fill="#22d3a5" opacity="0.5" />
      <rect x="2" y="13" width="9" height="9" rx="2" fill="#22d3a5" opacity="0.5" />
      <rect x="13" y="13" width="9" height="9" rx="2" fill="#22d3a5" opacity="0.2" />
    </svg>
  );
}
