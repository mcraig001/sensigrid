'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';

interface ScenarioResult {
  inputs: Record<string, number>;
  outputValue: number | string | null;
}

interface AnalyzeResponse {
  ok: boolean;
  scenarios: number;
  elapsed: number;
  baseline: number | string | null;
  inputs: { sheet: string; address: string; min: number; max: number; steps: number }[];
  output: { sheet: string; address: string };
  results: ScenarioResult[];
}

interface UploadData {
  filename: string;
}

function fmt(v: number | string | null): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'number') {
    if (Math.abs(v) >= 1e9) return (v / 1e9).toFixed(2) + 'B';
    if (Math.abs(v) >= 1e6) return (v / 1e6).toFixed(2) + 'M';
    if (Math.abs(v) >= 1e3) return v.toLocaleString(undefined, { maximumFractionDigits: 2 });
    return parseFloat(v.toPrecision(6)).toString();
  }
  return String(v);
}

function numVal(v: number | string | null): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') { const n = parseFloat(v); if (isFinite(n)) return n; }
  return 0;
}

// Build tornado data: for each input, hold all others at base and find min/max output
function buildTornado(data: AnalyzeResponse): { label: string; low: number; high: number; base: number; swing: number }[] {
  const base = numVal(data.baseline);
  const inputKeys = data.inputs.map(i => `${i.sheet}!${i.address}`);

  return data.inputs.map((inp, idx) => {
    const key = inputKeys[idx];
    // Filter results where this input is at extremes and others are at mid
    const otherMids = data.inputs.map((oi, oi_idx) => ({
      key: inputKeys[oi_idx],
      mid: (oi.min + oi.max) / 2,
    })).filter((_, i2) => i2 !== idx);

    const relevantResults = data.results.filter(r => {
      return otherMids.every(({ key: k, mid }) => Math.abs((r.inputs[k] ?? 0) - mid) < Math.abs((data.inputs.find(i2 => `${i2.sheet}!${i2.address}` === k)!.max - data.inputs.find(i2 => `${i2.sheet}!${i2.address}` === k)!.min)) * 0.01 + 1e-9);
    });

    if (relevantResults.length === 0) {
      // Fall back: all results for this input
      const allForInput = data.results;
      const vals = allForInput.map(r => numVal(r.outputValue));
      return { label: inp.address, low: Math.min(...vals) - base, high: Math.max(...vals) - base, base, swing: Math.max(...vals) - Math.min(...vals) };
    }

    const vals = relevantResults.map(r => numVal(r.outputValue));
    const low = Math.min(...vals);
    const high = Math.max(...vals);
    return {
      label: data.inputs.length > 1 ? `${inp.sheet}!${inp.address}` : inp.address,
      low: low - base,
      high: high - base,
      base,
      swing: high - low,
    };
  }).sort((a, b) => b.swing - a.swing);
}

// Build heatmap data for exactly 2 inputs
function buildHeatmap(data: AnalyzeResponse): { x: number; y: number; v: number }[] {
  return data.results.map(r => ({
    x: r.inputs[`${data.inputs[0].sheet}!${data.inputs[0].address}`] ?? 0,
    y: r.inputs[`${data.inputs[1].sheet}!${data.inputs[1].address}`] ?? 0,
    v: numVal(r.outputValue),
  }));
}

function downloadCSV(data: AnalyzeResponse, filename: string) {
  const inputKeys = data.inputs.map(i => `${i.sheet}!${i.address}`);
  const header = [...inputKeys, `${data.output.sheet}!${data.output.address}`].join(',');
  const rows = data.results.map(r =>
    [...inputKeys.map(k => r.inputs[k] ?? ''), r.outputValue ?? ''].join(',')
  );
  const csv = [header, ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.replace('.xlsx', '') + '_sensitivity.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export default function ResultsPage({ params }: { params: Promise<{ uuid: string }> }) {
  const [uuid, setUuid] = useState('');
  const [analysisData, setAnalysisData] = useState<AnalyzeResponse | null>(null);
  const [uploadData, setUploadData] = useState<UploadData | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'tornado' | 'table' | 'heatmap'>('tornado');

  useEffect(() => {
    params.then(p => setUuid(p.uuid));
  }, [params]);

  useEffect(() => {
    if (!uuid) return;
    const rawResults = sessionStorage.getItem(`sg_results_${uuid}`);
    const rawUpload = sessionStorage.getItem(`sg_upload_${uuid}`);
    if (!rawResults) { setError('No results found. Please run the analysis again.'); return; }
    try {
      setAnalysisData(JSON.parse(rawResults));
      if (rawUpload) setUploadData(JSON.parse(rawUpload));
    } catch { setError('Could not load results.'); }
  }, [uuid]);

  const handleDownloadCSV = useCallback(() => {
    if (!analysisData || !uploadData) return;
    downloadCSV(analysisData, uploadData.filename);
  }, [analysisData, uploadData]);

  if (error) return (
    <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <p style={{ color: '#fca5a5', marginBottom: 16 }}>{error}</p>
      <Link href="/app" style={{ color: 'var(--accent)', fontSize: 14 }}>← Start over</Link>
    </div>
  );

  if (!analysisData) return (
    <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Spinner />
    </div>
  );

  const tornado = buildTornado(analysisData);
  const showHeatmap = analysisData.inputs.length === 2;
  const heatmap = showHeatmap ? buildHeatmap(analysisData) : [];

  const tabs: { key: typeof tab; label: string }[] = [
    { key: 'tornado', label: 'Tornado chart' },
    ...(showHeatmap ? [{ key: 'heatmap' as const, label: 'Heatmap' }] : []),
    { key: 'table', label: 'Data table' },
  ];

  return (
    <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Nav */}
      <nav style={{ borderBottom: '1px solid var(--border)', padding: '0 24px', position: 'sticky', top: 0, zIndex: 50, background: 'var(--bg)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 52 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Link href={`/app/${uuid}/config`} style={{ color: 'var(--text-dim)', fontSize: 13, textDecoration: 'none' }}>← Edit ranges</Link>
            <span style={{ color: 'var(--border)' }}>|</span>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              {analysisData.scenarios} scenarios · {analysisData.elapsed}ms
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={handleDownloadCSV}
              style={{ background: 'var(--bg-raised)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 7, padding: '6px 14px', fontSize: 13, cursor: 'pointer', fontWeight: 500 }}
            >
              ↓ CSV
            </button>
            <Link
              href={`/app/${uuid}/download`}
              style={{ background: 'var(--accent)', color: '#000', borderRadius: 7, padding: '6px 14px', fontSize: 13, textDecoration: 'none', fontWeight: 700, display: 'inline-block' }}
            >
              ↓ Excel
            </Link>
          </div>
        </div>
      </nav>

      <main style={{ flex: 1, maxWidth: 1100, margin: '0 auto', width: '100%', padding: '32px 24px' }}>
        {/* Header */}
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 4 }}>Sensitivity Results</h1>
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
            <Stat label="Output cell" value={`${analysisData.output.sheet}!${analysisData.output.address}`} mono />
            <Stat label="Baseline" value={fmt(typeof analysisData.baseline === 'number' ? analysisData.baseline : null)} />
            <Stat label="Range" value={`${fmt(Math.min(...analysisData.results.map(r => numVal(r.outputValue))))} — ${fmt(Math.max(...analysisData.results.map(r => numVal(r.outputValue))))}`} />
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', marginBottom: 28 }}>
          {tabs.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              style={{
                padding: '8px 20px',
                background: 'transparent',
                border: 'none',
                borderBottom: tab === t.key ? '2px solid var(--accent)' : '2px solid transparent',
                color: tab === t.key ? 'var(--text)' : 'var(--text-muted)',
                cursor: 'pointer',
                fontSize: 14,
                fontWeight: tab === t.key ? 600 : 400,
                transition: 'all 0.15s',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tornado chart */}
        {tab === 'tornado' && (
          <div>
            <p style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 20 }}>
              Bars show how much the output changes when each input moves from min to max, holding others at midpoint.
            </p>
            <ResponsiveContainer width="100%" height={Math.max(240, tornado.length * 52)}>
              <BarChart data={tornado} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 120 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={v => fmt(v)}
                  tick={{ fill: 'var(--text-dim)', fontSize: 11 }}
                  axisLine={{ stroke: 'var(--border)' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  tick={{ fill: 'var(--text-muted)', fontSize: 12, fontFamily: 'ui-monospace, monospace' }}
                  axisLine={false}
                  tickLine={false}
                  width={120}
                />
                <Tooltip
                  formatter={(v) => [fmt(typeof v === 'number' ? v : null), 'Δ from baseline']}
                  contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13 }}
                  labelStyle={{ color: 'var(--text)', fontWeight: 600 }}
                />
                <Bar dataKey="high" name="Upside" stackId="a" radius={[0, 4, 4, 0]}>
                  {tornado.map((entry, i) => (
                    <Cell key={i} fill={entry.high >= 0 ? '#22d3a5' : '#ef4444'} fillOpacity={0.85} />
                  ))}
                </Bar>
                <Bar dataKey="low" name="Downside" stackId="b" radius={[4, 0, 0, 4]}>
                  {tornado.map((entry, i) => (
                    <Cell key={i} fill={entry.low <= 0 ? '#ef4444' : '#22d3a5'} fillOpacity={0.7} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>

            {/* Swing table below chart */}
            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 24, fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {['Input', 'Min output', 'Max output', 'Swing'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--text-dim)', fontWeight: 600, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tornado.map(row => (
                  <tr key={row.label} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '8px 12px', fontFamily: 'ui-monospace, monospace', color: 'var(--text)' }}>{row.label}</td>
                    <td style={{ padding: '8px 12px', color: '#fca5a5' }}>{fmt(row.base + row.low)}</td>
                    <td style={{ padding: '8px 12px', color: '#6ee7b7' }}>{fmt(row.base + row.high)}</td>
                    <td style={{ padding: '8px 12px', color: 'var(--accent)', fontWeight: 700 }}>{fmt(row.swing)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Heatmap (2 inputs only) */}
        {tab === 'heatmap' && showHeatmap && (
          <HeatmapView data={heatmap} inputs={analysisData.inputs} />
        )}

        {/* Data table */}
        {tab === 'table' && (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {analysisData.inputs.map(i => (
                    <th key={`${i.sheet}!${i.address}`} style={thStyle}>{i.sheet}!{i.address}</th>
                  ))}
                  <th style={{ ...thStyle, color: '#c084fc' }}>{analysisData.output.sheet}!{analysisData.output.address}</th>
                </tr>
              </thead>
              <tbody>
                {analysisData.results.map((r, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                    {analysisData.inputs.map(i => {
                      const k = `${i.sheet}!${i.address}`;
                      return <td key={k} style={tdStyle}>{fmt(r.inputs[k] ?? null)}</td>;
                    })}
                    <td style={{ ...tdStyle, color: '#d8b4fe', fontWeight: 600 }}>{fmt(r.outputValue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}

function HeatmapView({ data, inputs }: {
  data: { x: number; y: number; v: number }[];
  inputs: { sheet: string; address: string; min: number; max: number; steps: number }[];
}) {
  const xVals = [...new Set(data.map(d => d.x))].sort((a, b) => a - b);
  const yVals = [...new Set(data.map(d => d.y))].sort((a, b) => a - b);
  const allV = data.map(d => d.v);
  const minV = Math.min(...allV);
  const maxV = Math.max(...allV);

  function color(v: number): string {
    const t = maxV === minV ? 0.5 : (v - minV) / (maxV - minV);
    // interpolate #ef4444 → #22d3a5
    const r = Math.round(239 + (34 - 239) * t);
    const g = Math.round(68 + (211 - 68) * t);
    const b = Math.round(68 + (165 - 68) * t);
    return `rgb(${r},${g},${b})`;
  }

  const cellSize = Math.max(36, Math.min(72, Math.floor(560 / Math.max(xVals.length, yVals.length))));

  return (
    <div>
      <p style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 16 }}>
        Color shows output value. Red = low, teal = high.
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ ...thStyle, minWidth: 80 }}>{inputs[1].address} ↓ / {inputs[0].address} →</th>
              {xVals.map(x => <th key={x} style={{ ...thStyle, minWidth: cellSize }}>{parseFloat(x.toPrecision(3))}</th>)}
            </tr>
          </thead>
          <tbody>
            {yVals.map(y => (
              <tr key={y}>
                <td style={{ ...thStyle, minWidth: 80 }}>{parseFloat(y.toPrecision(3))}</td>
                {xVals.map(x => {
                  const cell = data.find(d => d.x === x && d.y === y);
                  const v = cell?.v ?? null;
                  return (
                    <td key={x} title={v !== null ? fmt(v) : '—'} style={{
                      width: cellSize,
                      height: cellSize,
                      background: v !== null ? color(v) : 'var(--bg-surface)',
                      textAlign: 'center',
                      fontSize: 10,
                      color: '#000',
                      fontWeight: 600,
                      border: '1px solid rgba(0,0,0,0.1)',
                    }}>
                      {v !== null ? fmt(v) : '—'}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Stat({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <div style={{ fontSize: 11, color: 'var(--text-dim)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 14, color: 'var(--text)', fontFamily: mono ? 'ui-monospace, monospace' : undefined }}>{value}</div>
    </div>
  );
}

const thStyle: React.CSSProperties = {
  padding: '8px 10px',
  textAlign: 'left',
  color: 'var(--text-dim)',
  fontWeight: 600,
  fontSize: 11,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  fontFamily: 'ui-monospace, monospace',
  borderBottom: '1px solid var(--border)',
};

const tdStyle: React.CSSProperties = {
  padding: '7px 10px',
  fontFamily: 'ui-monospace, monospace',
  color: 'var(--text-muted)',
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
