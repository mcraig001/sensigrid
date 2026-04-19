'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { CellRef } from '../page';

interface InputConfig {
  cell: CellRef;
  baseValue: number;
  min: number;
  max: number;
  steps: number;
}

interface UploadData {
  id: string;
  sheets: string[];
  filename: string;
}

function parseNumeric(val: string | number | boolean | null): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = typeof val === 'number' ? val : parseFloat(String(val).replace(/[,$%]/g, ''));
  return isFinite(n) ? n : null;
}

export default function ConfigPage({ params }: { params: Promise<{ uuid: string }> }) {
  const router = useRouter();
  const [uuid, setUuid] = useState('');
  const [uploadData, setUploadData] = useState<UploadData | null>(null);
  const [cells, setCells] = useState<CellRef[]>([]);
  const [configs, setConfigs] = useState<InputConfig[]>([]);
  const [output, setOutput] = useState<CellRef | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    params.then(p => setUuid(p.uuid));
  }, [params]);

  useEffect(() => {
    if (!uuid) return;

    const rawUpload = sessionStorage.getItem(`sg_upload_${uuid}`);
    const rawCells = sessionStorage.getItem(`sg_cells_${uuid}`);

    if (!rawUpload || !rawCells) {
      setError('Session expired. Please upload your file again.');
      return;
    }

    const upload: UploadData = JSON.parse(rawUpload);
    const cellList: CellRef[] = JSON.parse(rawCells);

    setUploadData(upload);
    setCells(cellList);

    const inputs = cellList.filter(c => c.role === 'input');
    const out = cellList.find(c => c.role === 'output') ?? null;
    setOutput(out);

    const initConfigs: InputConfig[] = inputs.map(cell => {
      const base = parseNumeric(cell.displayValue) ?? 0;
      const delta = Math.abs(base) * 0.2 || 1;
      return {
        cell,
        baseValue: base,
        min: parseFloat((base - delta).toPrecision(6)),
        max: parseFloat((base + delta).toPrecision(6)),
        steps: 5,
      };
    });
    setConfigs(initConfigs);
  }, [uuid]);

  const update = useCallback((idx: number, field: keyof Omit<InputConfig, 'cell' | 'baseValue'>, value: string) => {
    setConfigs(prev => prev.map((c, i) => {
      if (i !== idx) return c;
      const num = parseFloat(value);
      return { ...c, [field]: isNaN(num) ? c[field] : field === 'steps' ? Math.max(2, Math.min(20, Math.round(num))) : num };
    }));
  }, []);

  const runAnalysis = useCallback(async () => {
    if (!uploadData || !output) return;

    const payload = {
      id: uuid,
      inputs: configs.map(c => ({
        sheet: c.cell.sheet,
        address: c.cell.address,
        row: c.cell.row,
        col: c.cell.col,
        min: c.min,
        max: c.max,
        steps: c.steps,
      })),
      output: {
        sheet: output.sheet,
        address: output.address,
        row: output.row,
        col: output.col,
      },
    };

    sessionStorage.setItem(`sg_config_${uuid}`, JSON.stringify(configs));

    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? 'Analysis failed.');
      return;
    }

    sessionStorage.setItem(`sg_results_${uuid}`, JSON.stringify(json));
    router.push(`/app/${uuid}/results`);
  }, [uploadData, output, configs, uuid, router]);

  if (error) {
    return (
      <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <p style={{ color: '#fca5a5', marginBottom: 16 }}>{error}</p>
        <Link href="/app" style={{ color: 'var(--accent)', fontSize: 14 }}>← Start over</Link>
      </div>
    );
  }

  if (!uploadData) {
    return (
      <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Spinner />
      </div>
    );
  }

  const scenarioCount = configs.reduce((acc, c) => acc * c.steps, 1);
  const tooMany = scenarioCount > 1000;

  return (
    <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Nav */}
      <nav style={{ borderBottom: '1px solid var(--border)', padding: '0 24px', position: 'sticky', top: 0, zIndex: 50, background: 'var(--bg)' }}>
        <div style={{ maxWidth: 800, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 52 }}>
          <Link href={`/app/${uuid}`} style={{ color: 'var(--text-dim)', fontSize: 13, textDecoration: 'none' }}>← Back to selection</Link>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{uploadData.filename}</span>
        </div>
      </nav>

      <main style={{ flex: 1, maxWidth: 800, margin: '0 auto', width: '100%', padding: '40px 24px' }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 6 }}>Configure input ranges</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 32, lineHeight: 1.6 }}>
          Set the range to test for each input. The analysis will calculate the output for every scenario.
        </p>

        {/* Output reminder */}
        {output && (
          <div style={{ marginBottom: 32, padding: '12px 16px', background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.25)', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#c084fc', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Output</span>
            <span style={{ color: '#d8b4fe', fontFamily: 'ui-monospace, monospace', fontSize: 13 }}>{output.sheet}!{output.address}</span>
            <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>= {output.displayValue}</span>
          </div>
        )}

        {/* Input config cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 32 }}>
          {configs.map((cfg, i) => (
            <div key={`${cfg.cell.sheet}!${cfg.cell.address}`} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '20px 24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                <span style={{ background: 'rgba(37,99,235,0.2)', color: '#93c5fd', padding: '2px 8px', borderRadius: 4, fontFamily: 'ui-monospace, monospace', fontSize: 13, fontWeight: 700 }}>
                  {cfg.cell.sheet}!{cfg.cell.address}
                </span>
                <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>base = <strong style={{ color: 'var(--text)' }}>{cfg.baseValue}</strong></span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Min value</span>
                  <input
                    type="number"
                    value={cfg.min}
                    onChange={e => update(i, 'min', e.target.value)}
                    style={inputStyle}
                  />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Max value</span>
                  <input
                    type="number"
                    value={cfg.max}
                    onChange={e => update(i, 'max', e.target.value)}
                    style={inputStyle}
                  />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Steps</span>
                  <input
                    type="number"
                    min={2}
                    max={20}
                    value={cfg.steps}
                    onChange={e => update(i, 'steps', e.target.value)}
                    style={inputStyle}
                  />
                </label>
              </div>

              {/* Step preview */}
              <div style={{ marginTop: 12, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {Array.from({ length: cfg.steps }, (_, k) => {
                  const v = cfg.min + (cfg.max - cfg.min) * k / (cfg.steps - 1);
                  return (
                    <span key={k} style={{ fontSize: 10, padding: '2px 6px', background: 'var(--bg-raised)', borderRadius: 4, color: 'var(--text-dim)', fontFamily: 'ui-monospace, monospace' }}>
                      {parseFloat(v.toPrecision(4))}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Scenario count + run button */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', background: 'var(--bg-surface)', border: `1px solid ${tooMany ? 'rgba(239,68,68,0.3)' : 'var(--border)'}`, borderRadius: 12 }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>
              {scenarioCount.toLocaleString()} scenarios
              {tooMany && <span style={{ color: '#fca5a5', marginLeft: 8, fontSize: 12 }}>⚠ Reduce steps to stay under 1,000</span>}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              {configs.map(c => `${c.cell.address}: ${c.steps} steps`).join(' × ')}
            </div>
          </div>
          <button
            onClick={runAnalysis}
            disabled={tooMany}
            style={{
              background: tooMany ? 'var(--bg-raised)' : 'var(--accent)',
              color: tooMany ? 'var(--text-dim)' : '#000',
              border: 'none',
              borderRadius: 8,
              padding: '10px 28px',
              fontWeight: 700,
              fontSize: 15,
              cursor: tooMany ? 'not-allowed' : 'pointer',
              transition: 'all 0.15s',
            }}
          >
            Run analysis →
          </button>
        </div>
      </main>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  background: 'var(--bg-raised)',
  border: '1px solid var(--border)',
  borderRadius: 6,
  padding: '8px 10px',
  color: 'var(--text)',
  fontSize: 14,
  fontFamily: 'ui-monospace, monospace',
  width: '100%',
  boxSizing: 'border-box',
};

function Spinner() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" style={{ animation: 'spin 0.8s linear infinite', display: 'inline-block' }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <circle cx="16" cy="16" r="12" stroke="var(--border)" strokeWidth="2.5" />
      <path d="M16 4a12 12 0 0 1 12 12" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
