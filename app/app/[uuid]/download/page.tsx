'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function DownloadPage({ params }: { params: Promise<{ uuid: string }> }) {
  const [uuid, setUuid] = useState('');
  const [status, setStatus] = useState<'loading' | 'done' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    params.then(p => setUuid(p.uuid));
  }, [params]);

  useEffect(() => {
    if (!uuid) return;

    const rawResults = sessionStorage.getItem(`sg_results_${uuid}`);
    const rawUpload = sessionStorage.getItem(`sg_upload_${uuid}`);

    if (!rawResults || !rawUpload) {
      setErrorMsg('Session data not found. Please run the analysis first.');
      setStatus('error');
      return;
    }

    const results = JSON.parse(rawResults);
    const upload = JSON.parse(rawUpload);

    fetch('/api/download', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ results, filename: upload.filename }),
    })
      .then(async res => {
        if (!res.ok) {
          const j = await res.json().catch(() => ({}));
          throw new Error(j.error ?? 'Download failed');
        }
        return res.blob();
      })
      .then(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const base = upload.filename?.replace('.xlsx', '') ?? 'model';
        a.download = `${base}_sensitivity.xlsx`;
        a.click();
        URL.revokeObjectURL(url);
        setStatus('done');
      })
      .catch(err => {
        setErrorMsg(err instanceof Error ? err.message : 'Download failed');
        setStatus('error');
      });
  }, [uuid]);

  return (
    <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }}>
      {status === 'loading' && (
        <>
          <Spinner />
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Generating Excel file…</p>
        </>
      )}
      {status === 'done' && (
        <>
          <div style={{ fontSize: 40 }}>✓</div>
          <p style={{ fontSize: 16, fontWeight: 700 }}>Download started</p>
          <Link href={`/app/${uuid}/results`} style={{ color: 'var(--accent)', fontSize: 14, textDecoration: 'none' }}>← Back to results</Link>
        </>
      )}
      {status === 'error' && (
        <>
          <p style={{ color: '#fca5a5' }}>{errorMsg}</p>
          <Link href={`/app/${uuid}/results`} style={{ color: 'var(--accent)', fontSize: 14 }}>← Back to results</Link>
        </>
      )}
    </div>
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
