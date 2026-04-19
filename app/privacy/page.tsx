import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy — SensiGrid',
  description: 'SensiGrid privacy policy. What we collect, how we use it, and your rights.',
  robots: { index: false },
};

export default function PrivacyPage() {
  return (
    <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh' }}>
      <nav style={{ borderBottom: '1px solid var(--border)', padding: '16px 24px' }}>
        <Link href="/" style={{ color: 'var(--accent)', textDecoration: 'none', fontSize: 14, fontWeight: 500 }}>← SensiGrid</Link>
      </nav>
      <main style={{ maxWidth: 680, margin: '0 auto', padding: '56px 24px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 8 }}>Privacy Policy</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 40 }}>Last updated: April 2026 · Auriflow Digital LLC</p>

        {[
          {
            title: 'What we collect',
            body: 'When you join the early access list we collect only your email address, the page source you arrived from (UTM parameter), and your referrer URL. We do not collect your name, payment information, or any other personal data at signup.',
          },
          {
            title: 'How we use it',
            body: 'Your email is used exclusively to send you a confirmation that you joined the list, and to notify you when the beta opens. We do not send marketing emails beyond product updates you signed up for.',
          },
          {
            title: 'Data processors',
            body: 'We use two sub-processors: Supabase (database, hosted on AWS in the United States) and Resend (transactional email). Neither processor receives your data for any purpose other than the services described above.',
          },
          {
            title: 'File uploads',
            body: 'When you use the SensiGrid analysis tool, your uploaded Excel files are parsed in memory on our servers and are not stored permanently. Files are deleted from temporary storage within minutes of the analysis completing.',
          },
          {
            title: 'No tracking',
            body: 'We do not use Google Analytics, Facebook Pixel, or any third-party tracking cookies. We do not build advertising profiles.',
          },
          {
            title: 'Your rights',
            body: 'You may request deletion of your data at any time by emailing privacy@auriflowstudio.com. We will delete your record from our database within 30 days.',
          },
          {
            title: 'Contact',
            body: 'Auriflow Digital LLC · Wyoming, USA · privacy@auriflowstudio.com',
          },
        ].map(({ title, body }) => (
          <section key={title} style={{ marginBottom: 36 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>{title}</h2>
            <p style={{ color: 'var(--text-muted)', lineHeight: 1.7, fontSize: 15, margin: 0 }}>{body}</p>
          </section>
        ))}
      </main>
    </div>
  );
}
