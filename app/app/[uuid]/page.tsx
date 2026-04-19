'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface SheetPreview {
  rows: (string | number | boolean | null)[][];
  maxRow: number;
  maxCol: number;
}

interface UploadData {
  id: string;
  sheets: string[];
  preview: Record<string, SheetPreview>;
  filename: string;
}

export interface CellRef {
  sheet: string;
  row: number;
  col: number;
  address: string; // e.g. "A1"
  displayValue: string;
  role: 'input' | 'output';
}

function encodeAddress(row: number, col: number): string {
  let colStr = '';
  let c = col;
  while (c >= 0) {
    colStr = String.fromCharCode(65 + (c % 26)) + colStr;
    c = Math.floor(c / 26) - 1;
  }
  return `${colStr}${row + 1}`;
}

export default function WorkbookPage({ params }: { params: Promise<{ uuid: string }> }) {
  const router = useRouter();
  const [uuid, setUuid] = useState<string>('');
  const [data, setData] = useState<UploadData | null>(null);
  const [error, setError] = useState('');
  const [activeSheet, setActiveSheet] = useState('');
  const [selectedCells, setSelectedCells] = useState<CellRef[]>([]);
  const [mode, setMode] = useState<'input' | 'output'>('input');

  useEffect(() => {
    params.then(p => setUuid(p.uuid));
  }, [params]);

  useEffect(() => {
    if (!uuid) return;
    // Load upload data from sessionStorage (set during upload redirect)
    const raw = sessionStorage.getItem(`sg_upload_${uuid}`);
    if (!raw) {
      setError('Session expired or not found. Please upload your file again.');
      return;
    }
    try {
      const parsed: UploadData = JSON.parse(raw);
      setData(parsed);
      setActiveSheet(parsed.sheets[0] ?? '');
    } catch {
      setError('Could not load workbook data.');
    }
  }, [uuid]);

  const toggleCell = useCallback((sheet: string, row: number, col: number, value: string | number | boolean | null) => {
    const address = encodeAddress(row, col);
    const key = `${sheet}!${address}`;
    const display = value !== null && value !== undefined ? String(value) : '';

    setSelectedCells(prev => {
      const existing = prev.find(c => `${c.sheet}!${c.address}` === key);
      if (existing) {
        if (existing.role === mode) {
          // Remove
          return prev.filter(c => `${c.sheet}!${c.address}` !== key);
        } else {
          // Switch role
          return prev.map(c => `${c.sheet}!${c.address}` === key ? { ...c, role: mode } : c);
        }
      }
      return [...prev, { sheet, row, col, address, displayValue: display, role: mode }];
    });
  }, [mode]);

  const inputs = selectedCells.filter(c => c.role === 'input');
  const outputs = selectedCells.filter(c => c.role === 'output');
  const canProceed = inputs.length >= 1 && outputs.length === 1;

  const proceed = useCallback(() => {
    if (!data || !canProceed) return;
    sessionStorage.setItem(`sg_cells_${uuid}`, JSON.stringify(selectedCells));
    router.push(`/app/${uuid}/config`);
  }, [data, canProceed, uuid, selectedCells, router]);

  if (error) {
    return (
      <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <p style={{ color: '#fca5a5', marginBottom: 16 }}>{error}</p>
        <Link href="/app" style={{ color: 'var(--accent)', fontSize: 14 }}>← Upload again</Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Spinner />
      </div>
    );
  }

  const sheet = data.preview[activeSheet];
  const rows = sheet?.rows ?? [];

  return (
    <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Nav */}
      <nav style={{ borderBottom: '1px solid var(--border)', padding: '0 24px', position: 'sticky', top: 0, zIndex: 50, background: 'var(--bg)' }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 52 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Link href="/app" style={{ color: 'var(--text-dim)', fontSize: 13, textDecoration: 'none' }}>← New file</Link>
            <span style={{ color: 'var(--border)' }}>|</span>
            <span style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{data.filename}</span>
          </div>
          <button
            onClick={proceed}
            disabled={!canProceed}
            style={{
              background: canProceed ? 'var(--accent)' : 'var(--bg-raised)',
              color: canProceed ? '#000' : 'var(--text-dim)',
              border: 'none',
              borderRadius: 8,
              padding: '7px 20px',
              fontWeight: 700,
              fontSize: 14,
              cursor: canProceed ? 'pointer' : 'not-allowed',
              transition: 'all 0.15s',
            }}
          >
            Configure ranges →
          </button>
        </div>
      </nav>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Sidebar */}
        <aside style={{ width: 240, borderRight: '1px solid var(--border)', padding: 16, display: 'flex', flexDirection: 'column', gap: 16, overflowY: 'auto', flexShrink: 0 }}>
          {/* Mode toggle */}
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-dim)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Selecting</div>
            <div style={{ display: 'flex', borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)' }}>
              {(['input', 'output'] as const).map(m => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  style={{
                    flex: 1,
                    padding: '7px 0',
                    background: mode === m ? (m === 'input' ? '#2563eb' : '#7c3aed') : 'transparent',
                    color: mode === m ? '#fff' : 'var(--text-dim)',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 13,
                    fontWeight: 600,
                    transition: 'all 0.15s',
                  }}
                >
                  {m === 'input' ? 'Input' : 'Output'}
                </button>
              ))}
            </div>
            <p style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 8, lineHeight: 1.5 }}>
              {mode === 'input'
                ? 'Click cells to mark as inputs (cells you want to vary).'
                : 'Click one cell to mark as the output (the result you care about).'}
            </p>
          </div>

          {/* Selected inputs */}
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#60a5fa', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Inputs ({inputs.length})
            </div>
            {inputs.length === 0
              ? <p style={{ fontSize: 12, color: 'var(--text-dim)' }}>None selected</p>
              : inputs.map(c => (
                  <div key={`${c.sheet}!${c.address}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 0', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                    <span style={{ color: '#93c5fd' }}>{c.sheet !== activeSheet ? `${c.sheet}!` : ''}{c.address}</span>
                    <span style={{ color: 'var(--text-muted)', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.displayValue}</span>
                  </div>
                ))
            }
          </div>

          {/* Selected output */}
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#c084fc', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Output ({outputs.length}/1)
            </div>
            {outputs.length === 0
              ? <p style={{ fontSize: 12, color: 'var(--text-dim)' }}>None selected</p>
              : outputs.map(c => (
                  <div key={`${c.sheet}!${c.address}`} style={{ padding: '4px 0', fontSize: 12 }}>
                    <span style={{ color: '#d8b4fe' }}>{c.sheet !== activeSheet ? `${c.sheet}!` : ''}{c.address}</span>
                    <span style={{ color: 'var(--text-muted)', marginLeft: 8 }}>{c.displayValue}</span>
                  </div>
                ))
            }
          </div>

          {!canProceed && (
            <p style={{ fontSize: 11, color: 'var(--text-dim)', lineHeight: 1.5, marginTop: 'auto' }}>
              Select at least 1 input and exactly 1 output to continue.
            </p>
          )}
        </aside>

        {/* Grid area */}
        <main style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
          {/* Sheet tabs */}
          {data.sheets.length > 1 && (
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', padding: '0 16px', background: 'var(--bg-surface)', flexShrink: 0 }}>
              {data.sheets.map(s => (
                <button
                  key={s}
                  onClick={() => setActiveSheet(s)}
                  style={{
                    padding: '8px 16px',
                    background: 'transparent',
                    border: 'none',
                    borderBottom: activeSheet === s ? '2px solid var(--accent)' : '2px solid transparent',
                    color: activeSheet === s ? 'var(--text)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    fontSize: 13,
                    fontWeight: activeSheet === s ? 600 : 400,
                    transition: 'all 0.15s',
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Spreadsheet grid */}
          <div style={{ overflow: 'auto', flex: 1 }}>
            {rows.length === 0 ? (
              <div style={{ padding: 32, color: 'var(--text-dim)', textAlign: 'center', fontSize: 14 }}>This sheet appears to be empty.</div>
            ) : (
              <table style={{ borderCollapse: 'collapse', fontSize: 12, fontFamily: 'ui-monospace, monospace', minWidth: '100%' }}>
                <thead>
                  <tr>
                    <th style={{ ...headerCellStyle, minWidth: 40, position: 'sticky', left: 0, zIndex: 10, background: 'var(--bg-surface)' }}></th>
                    {rows[0].map((_, ci) => (
                      <th key={ci} style={{ ...headerCellStyle, minWidth: 90 }}>{encodeAddress(0, ci).replace(/\d+$/, '')}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, ri) => (
                    <tr key={ri}>
                      <td style={{ ...headerCellStyle, position: 'sticky', left: 0, zIndex: 5, background: 'var(--bg-surface)' }}>{ri + 1}</td>
                      {row.map((cell, ci) => {
                        const address = encodeAddress(ri, ci);
                        const key = `${activeSheet}!${address}`;
                        const selected = selectedCells.find(c => `${c.sheet}!${c.address}` === key);
                        return (
                          <td
                            key={ci}
                            onClick={() => toggleCell(activeSheet, ri, ci, cell)}
                            style={{
                              ...dataCellStyle,
                              background: selected
                                ? selected.role === 'input' ? 'rgba(37,99,235,0.25)' : 'rgba(124,58,237,0.25)'
                                : undefined,
                              outline: selected
                                ? selected.role === 'input' ? '1px solid #3b82f6' : '1px solid #8b5cf6'
                                : undefined,
                              cursor: 'pointer',
                            }}
                          >
                            {cell !== null && cell !== undefined ? String(cell) : ''}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {sheet && sheet.maxRow > 199 && (
            <div style={{ padding: '8px 16px', borderTop: '1px solid var(--border)', fontSize: 11, color: 'var(--text-dim)', background: 'var(--bg-surface)', flexShrink: 0 }}>
              Showing first 200 rows of {sheet.maxRow + 1} total. All rows are available for analysis.
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

const headerCellStyle: React.CSSProperties = {
  padding: '4px 8px',
  background: 'var(--bg-surface)',
  border: '1px solid var(--border)',
  color: 'var(--text-dim)',
  fontWeight: 600,
  fontSize: 11,
  textAlign: 'center',
  userSelect: 'none',
};

const dataCellStyle: React.CSSProperties = {
  padding: '3px 8px',
  border: '1px solid var(--border)',
  color: 'var(--text)',
  maxWidth: 200,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  transition: 'background 0.1s',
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
