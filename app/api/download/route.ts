import { NextRequest } from 'next/server';
import * as XLSX from 'xlsx';

interface ScenarioResult {
  inputs: Record<string, number>;
  outputValue: number | string | null;
}

interface AnalyzeResponse {
  scenarios: number;
  elapsed: number;
  baseline: number | string | null;
  inputs: { sheet: string; address: string; min: number; max: number; steps: number }[];
  output: { sheet: string; address: string };
  results: ScenarioResult[];
}

function numVal(v: number | string | null): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') { const n = parseFloat(v); if (isFinite(n)) return n; }
  return 0;
}

export async function POST(req: NextRequest) {
  try {
    const { results, filename } = await req.json() as { results: AnalyzeResponse; filename: string };

    if (!results || !results.inputs || !results.results) {
      return Response.json({ error: 'Invalid data' }, { status: 400 });
    }

    const wb = XLSX.utils.book_new();
    const inputKeys = results.inputs.map(i => `${i.sheet}!${i.address}`);

    // ── Sheet 1: Summary ──────────────────────────────────────────
    const summaryRows = [
      ['SensiGrid Sensitivity Analysis'],
      [''],
      ['Source file', filename ?? 'model.xlsx'],
      ['Output cell', `${results.output.sheet}!${results.output.address}`],
      ['Baseline value', results.baseline],
      ['Scenarios run', results.scenarios],
      ['Analysis time (ms)', results.elapsed],
      [''],
      ['Inputs'],
      ['Cell', 'Min', 'Max', 'Steps'],
      ...results.inputs.map(i => [
        `${i.sheet}!${i.address}`,
        i.min,
        i.max,
        i.steps,
      ]),
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
    wsSummary['!cols'] = [{ wch: 28 }, { wch: 14 }, { wch: 14 }, { wch: 10 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

    // ── Sheet 2: Scenarios (full data table) ─────────────────────
    const scenarioHeader = [...inputKeys, `${results.output.sheet}!${results.output.address}`];
    const scenarioRows = [
      scenarioHeader,
      ...results.results.map(r => [
        ...inputKeys.map(k => r.inputs[k] ?? null),
        r.outputValue,
      ]),
    ];
    const wsScenarios = XLSX.utils.aoa_to_sheet(scenarioRows);
    wsScenarios['!cols'] = scenarioHeader.map(() => ({ wch: 18 }));
    XLSX.utils.book_append_sheet(wb, wsScenarios, 'Scenarios');

    // ── Sheet 3: Tornado ─────────────────────────────────────────
    const base = numVal(results.baseline);
    const tornadoHeader = ['Input cell', 'Min output', 'Max output', 'Swing', 'Swing %'];
    const tornadoRows = results.inputs.map(inp => {
      const key = `${inp.sheet}!${inp.address}`;
      const vals = results.results.map(r => numVal(r.outputValue));
      const low = Math.min(...vals);
      const high = Math.max(...vals);
      const swing = high - low;
      return [
        key,
        low,
        high,
        swing,
        base !== 0 ? swing / Math.abs(base) : null,
      ];
    }).sort((a, b) => (numVal(b[3] as number | string | null) - numVal(a[3] as number | string | null)));

    const wsTornado = XLSX.utils.aoa_to_sheet([tornadoHeader, ...tornadoRows]);
    wsTornado['!cols'] = [{ wch: 24 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, wsTornado, 'Tornado');

    // ── Build and stream ──────────────────────────────────────────
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    return new Response(buf, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${(filename ?? 'model').replace('.xlsx', '')}_sensitivity.xlsx"`,
      },
    });
  } catch (err) {
    console.error('Download API error:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
