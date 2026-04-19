import { NextRequest } from 'next/server';
import { readFile } from 'fs/promises';
import { supabaseAdmin } from '@/lib/supabase';
import { tmpdir } from 'os';
import { join } from 'path';
import * as XLSX from 'xlsx';
import HyperFormula from 'hyperformula';

const MAX_SCENARIOS = 1000;

interface CellTarget {
  sheet: string;
  address: string;
  row: number;
  col: number;
}

interface InputSpec extends CellTarget {
  min: number;
  max: number;
  steps: number;
}

interface AnalyzeRequest {
  id: string;
  inputs: InputSpec[];
  output: CellTarget;
}

interface ScenarioResult {
  inputs: Record<string, number>;
  outputValue: number | string | null;
}

function linspace(min: number, max: number, steps: number): number[] {
  if (steps <= 1) return [min];
  return Array.from({ length: steps }, (_, i) => min + (max - min) * i / (steps - 1));
}

function cartesian<T>(arrays: T[][]): T[][] {
  return arrays.reduce<T[][]>(
    (acc, curr) => acc.flatMap(a => curr.map(b => [...a, b])),
    [[]]
  );
}

export async function POST(req: NextRequest) {
  const t0 = Date.now();
  try {
    const body: AnalyzeRequest = await req.json();
    const { id, inputs, output } = body;

    if (!id || !inputs?.length || !output) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Load xlsx from /tmp
    const tmpPath = join(tmpdir(), `sg_${id}.xlsx`);
    let buffer: Buffer;
    try {
      buffer = await readFile(tmpPath);
    } catch {
      return Response.json({ error: 'Session expired — please upload your file again.' }, { status: 404 });
    }

    // Parse with SheetJS (raw values + formulas)
    const workbook = XLSX.read(buffer, {
      type: 'buffer',
      cellFormula: true,
      cellNF: false,
      cellStyles: false,
      dense: false,
    });

    // Build HyperFormula sheets object
    const sheetsData: Record<string, (string | number | boolean | null)[][]> = {};
    for (const sheetName of workbook.SheetNames) {
      const ws = workbook.Sheets[sheetName];
      const ref = ws['!ref'];
      if (!ref) { sheetsData[sheetName] = []; continue; }

      const range = XLSX.utils.decode_range(ref);
      const rows: (string | number | boolean | null)[][] = [];

      for (let r = range.s.r; r <= range.e.r; r++) {
        const row: (string | number | boolean | null)[] = [];
        for (let c = range.s.c; c <= range.e.c; c++) {
          const cellAddr = XLSX.utils.encode_cell({ r, c });
          const cell = ws[cellAddr];
          if (!cell) {
            row.push(null);
          } else if (cell.f) {
            // Formula — prepend '='
            row.push(`=${cell.f}`);
          } else {
            row.push(cell.v !== undefined ? cell.v : null);
          }
        }
        rows.push(row);
      }
      sheetsData[sheetName] = rows;
    }

    // Validate scenario count
    const totalScenarios = inputs.reduce((acc, inp) => acc * inp.steps, 1);
    if (totalScenarios > MAX_SCENARIOS) {
      return Response.json({ error: `Too many scenarios: ${totalScenarios}. Maximum is ${MAX_SCENARIOS}.` }, { status: 400 });
    }

    // Init HyperFormula
    const hf = HyperFormula.buildFromSheets(sheetsData, {
      licenseKey: 'gpl-v3',
      useColumnIndex: false,
    });

    // Map sheet names to HF sheet IDs
    const sheetIdMap: Record<string, number> = {};
    for (const sheetName of workbook.SheetNames) {
      const id2 = hf.getSheetId(sheetName);
      if (id2 !== undefined) sheetIdMap[sheetName] = id2;
    }

    // Validate that input/output cells exist in our sheet map
    for (const inp of inputs) {
      if (sheetIdMap[inp.sheet] === undefined) {
        return Response.json({ error: `Sheet "${inp.sheet}" not found in workbook.` }, { status: 422 });
      }
    }
    if (sheetIdMap[output.sheet] === undefined) {
      return Response.json({ error: `Output sheet "${output.sheet}" not found in workbook.` }, { status: 422 });
    }

    const outputSheetId = sheetIdMap[output.sheet];

    // Read baseline output
    const baselineOutput = hf.getCellValue({ sheet: outputSheetId, row: output.row, col: output.col });

    // Build value arrays for each input
    const valueArrays = inputs.map(inp => linspace(inp.min, inp.max, inp.steps));
    const combos = cartesian(valueArrays);

    // Run scenarios
    const results: ScenarioResult[] = [];

    for (const combo of combos) {
      // Apply all input values in batch
      const changes = combo.map((val, i) => ({
        sheet: sheetIdMap[inputs[i].sheet],
        row: inputs[i].row,
        col: inputs[i].col,
        val,
      }));

      // Use setCellContents for each change
      for (const ch of changes) {
        hf.setCellContents({ sheet: ch.sheet, row: ch.row, col: ch.col }, [[ch.val]]);
      }

      const outputVal = hf.getCellValue({ sheet: outputSheetId, row: output.row, col: output.col });

      const inputMap: Record<string, number> = {};
      for (let i = 0; i < inputs.length; i++) {
        inputMap[`${inputs[i].sheet}!${inputs[i].address}`] = combo[i];
      }

      results.push({
        inputs: inputMap,
        outputValue: typeof outputVal === 'object' && outputVal !== null
          ? ('value' in outputVal ? (outputVal as { value: unknown }).value as number : String(outputVal))
          : typeof outputVal === 'boolean' ? (outputVal ? 1 : 0) : (outputVal as number | string | null),
      });
    }

    hf.destroy();

    const elapsed = Date.now() - t0;
    console.log(`[analyze] ${totalScenarios} scenarios in ${elapsed}ms`);

    // Log to agent_log (non-blocking)
    supabaseAdmin().from('agent_log').insert({
      agent_name: 'sensigrid_analyze',
      venture: 'sensigrid',
      action: 'analyze',
      status: 'ok',
      result: `${totalScenarios} scenarios in ${elapsed}ms`,
      metadata: { scenarios: totalScenarios, elapsed, inputs: inputs.length },
    }).then(() => {}, () => {});

    return Response.json({
      ok: true,
      scenarios: totalScenarios,
      elapsed,
      baseline: baselineOutput,
      inputs: inputs.map(inp => ({
        sheet: inp.sheet,
        address: inp.address,
        min: inp.min,
        max: inp.max,
        steps: inp.steps,
      })),
      output: { sheet: output.sheet, address: output.address },
      results,
    });
  } catch (err) {
    console.error('Analyze API error:', err);
    const msg = err instanceof Error ? err.message : 'Internal server error';
    if (msg.includes('circular') || msg.includes('CYCLE')) {
      return Response.json({ error: 'Circular reference detected in the model.' }, { status: 422 });
    }
    return Response.json({ error: 'Analysis failed: ' + msg }, { status: 500 });
  }
}
