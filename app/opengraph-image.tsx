import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'SensiGrid — Sensitivity Analysis Without Wrecking Your Excel Model';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OGImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 1200, height: 630,
          background: '#0a0a0a',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '72px 88px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Grid accent background */}
        <div style={{
          position: 'absolute', right: 0, top: 0, width: 500, height: 630,
          opacity: 0.06,
          background: 'repeating-linear-gradient(0deg,transparent,transparent 39px,#22d3a5 39px,#22d3a5 40px),repeating-linear-gradient(90deg,transparent,transparent 39px,#22d3a5 39px,#22d3a5 40px)',
          display: 'flex',
        }} />

        {/* Logo mark */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 40 }}>
          <div style={{
            width: 44, height: 44, display: 'flex', flexWrap: 'wrap', gap: 4,
          }}>
            {[0.9, 0.5, 0.5, 0.2].map((op, i) => (
              <div key={i} style={{ width: 19, height: 19, borderRadius: 4, background: `rgba(34,211,165,${op})` }} />
            ))}
          </div>
          <span style={{ color: '#f2f2f2', fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em' }}>SensiGrid</span>
        </div>

        <h1 style={{
          color: '#f2f2f2', fontSize: 52, fontWeight: 800,
          lineHeight: 1.1, letterSpacing: '-0.03em',
          margin: '0 0 24px',
          maxWidth: 780,
        }}>
          Run sensitivities on Excel models{' '}
          <span style={{ color: '#22d3a5' }}>without wrecking your file.</span>
        </h1>

        <p style={{ color: '#8b8b8b', fontSize: 22, lineHeight: 1.5, margin: 0, maxWidth: 640 }}>
          Upload .xlsx → pick inputs → get tornado chart in 60 seconds
        </p>

        <div style={{
          position: 'absolute', bottom: 48, left: 88, right: 88,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <span style={{ color: '#333', fontSize: 16 }}>sensigrid.auriflowstudio.com</span>
          <div style={{
            background: '#22d3a5', color: '#000', fontSize: 16, fontWeight: 700,
            padding: '10px 24px', borderRadius: 8,
          }}>
            Get early access →
          </div>
        </div>
      </div>
    ),
    size,
  );
}
