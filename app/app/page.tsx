'use client';
import { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const MAX_FILE_BYTES = 20 * 1024 * 1024; // 20MB

export default function AppPage() {
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const handleFile = useCallback(async (file: File) => {
    setError('');
    if (!file.name.match(/\.xlsx?$/i)) {
      setError('Only .xlsx files are supported for now.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('File too large. Maximum size is 20MB.');
      return;
    }
    if (file.size === 0) {
      setError('File appears to be empty.');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const json = await res.json();

      if (!res.ok) throw new Error(json.error ?? 'Upload failed');
      sessionStorage.setItem(`sg_upload_${json.id}`, JSON.stringify(json));
      router.push(`/app/${json.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed. Try again.');
      setUploading(false);
    }
  }, [router]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const onDrag = useCallback((e: React.DragEvent, active: boolean) => {
    e.preventDefault();
    setDragActive(active);
  }, []);

  return (
    <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Nav */}
      <nav style={{ borderBottom: '1px solid var(--border)', padding: '0 24px' }}>
        <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 52 }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none', color: 'var(--text)' }}>
            <GridIcon />
            <span style={{ fontWeight: 700, letterSpacing: '-0.02em', fontSize: 16 }}>SensiGrid</span>
          </Link>
          <span style={{ fontSize: 12, background: 'rgba(34,211,165,0.1)', padding: '3px 10px', borderRadius: 99, fontWeight: 600, color: 'var(--accent)' }}>
            Beta
          </span>
        </div>
      </nav>

      {/* Main */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 24px' }}>
        <div style={{ maxWidth: 560, width: '100%' }}>
          <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 8, textAlign: 'center' }}>
            Upload your Excel model
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 15, textAlign: 'center', marginBottom: 36, lineHeight: 1.6 }}>
            Your file is parsed in-browser memory. It is not stored. Your original stays untouched.
          </p>

          {/* Drop zone */}
          <div
            onDrop={onDrop}
            onDragEnter={e => onDrag(e, true)}
            onDragOver={e => onDrag(e, true)}
            onDragLeave={e => onDrag(e, false)}
            onClick={() => !uploading && fileRef.current?.click()}
            style={{
              border: `2px dashed ${dragActive ? 'var(--accent)' : 'var(--border)'}`,
              borderRadius: 12,
              padding: '56px 32px',
              textAlign: 'center',
              cursor: uploading ? 'default' : 'pointer',
              background: dragActive ? 'rgba(34,211,165,0.05)' : 'var(--bg-surface)',
              transition: 'all 0.15s ease',
              position: 'relative',
            }}
          >
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls"
              style={{ display: 'none' }}
              onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            />
            {uploading ? (
              <div>
                <Spinner />
                <p style={{ marginTop: 16, color: 'var(--text-muted)', fontSize: 14 }}>Parsing your model…</p>
              </div>
            ) : (
              <div>
                <div style={{ fontSize: 40, marginBottom: 16 }}>📊</div>
                <p style={{ fontWeight: 600, marginBottom: 6, fontSize: 16 }}>
                  {dragActive ? 'Drop it here' : 'Drop your .xlsx here'}
                </p>
                <p style={{ color: 'var(--text-dim)', fontSize: 13 }}>
                  or <span style={{ color: 'var(--accent)', textDecoration: 'underline' }}>browse your computer</span>
                </p>
                <p style={{ color: 'var(--text-dim)', fontSize: 12, marginTop: 16 }}>Max 20MB · .xlsx only</p>
              </div>
            )}
          </div>

          {error && (
            <div style={{ marginTop: 16, padding: '12px 16px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, color: '#fca5a5', fontSize: 14 }}>
              {error}
            </div>
          )}

          {/* How it works reminder */}
          <div style={{ marginTop: 40, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            {[
              { n: '1', text: 'Upload model' },
              { n: '2', text: 'Select cells' },
              { n: '3', text: 'Get results' },
            ].map(({ n, text }) => (
              <div key={n} style={{ textAlign: 'center', padding: '12px 8px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8 }}>
                <div style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 700, marginBottom: 4 }}>STEP {n}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{text}</div>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer style={{ borderTop: '1px solid var(--border)', padding: '16px 24px', textAlign: 'center' }}>
        <p style={{ fontSize: 11, color: 'var(--text-dim)', margin: 0 }}>
          Auriflow Digital LLC · © 2026 ·{' '}
          <Link href="/privacy" style={{ color: 'var(--text-dim)' }}>Privacy</Link>
        </p>
      </footer>
    </div>
  );
}

function GridIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <rect x="2" y="2" width="9" height="9" rx="2" fill="#22d3a5" opacity="0.9" />
      <rect x="13" y="2" width="9" height="9" rx="2" fill="#22d3a5" opacity="0.5" />
      <rect x="2" y="13" width="9" height="9" rx="2" fill="#22d3a5" opacity="0.5" />
      <rect x="13" y="13" width="9" height="9" rx="2" fill="#22d3a5" opacity="0.2" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" style={{ animation: 'spin 0.8s linear infinite', display: 'inline-block' }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <circle cx="16" cy="16" r="12" stroke="var(--border)" strokeWidth="2.5" />
      <path d="M16 4a12 12 0 0 1 12 12" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
