import { NextRequest } from 'next/server';
import { randomUUID } from 'crypto';
import { writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import * as XLSX from 'xlsx';

const MAX_FILE_BYTES = 20 * 1024 * 1024; // 20MB
const MAX_PREVIEW_ROWS = 200;
const MAX_PREVIEW_COLS = 100;

export async function POST(req: NextRequest) {
  try {
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return Response.json({ error: 'Invalid multipart request' }, { status: 400 });
    }

    const fileField = formData.get('file');
    if (!fileField || !(fileField instanceof File)) {
      return Response.json({ error: 'No file provided' }, { status: 400 });
    }

    const file = fileField as File;

    if (!file.name.match(/\.xlsx?$/i)) {
      return Response.json({ error: 'Only .xlsx files are supported' }, { status: 400 });
    }
    if (file.size > MAX_FILE_BYTES) {
      return Response.json({ error: 'File too large. Maximum size is 20MB.' }, { status: 400 });
    }
    if (file.size === 0) {
      return Response.json({ error: 'File appears to be empty.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Parse with SheetJS
    let workbook: XLSX.WorkBook;
    try {
      workbook = XLSX.read(buffer, {
        type: 'buffer',
        cellFormula: true,
        cellNF: true,
        cellStyles: false,
        sheetStubs: false,
      });
    } catch (parseErr: unknown) {
      const msg = parseErr instanceof Error ? parseErr.message : 'Could not parse file';
      if (msg.toLowerCase().includes('password') || msg.toLowerCase().includes('encrypt')) {
        return Response.json({ error: 'Password-protected files are not supported.' }, { status: 422 });
      }
      return Response.json({ error: 'Could not parse Excel file. Make sure it is a valid .xlsx.' }, { status: 422 });
    }

    const sheets = workbook.SheetNames;
    if (sheets.length === 0) {
      return Response.json({ error: 'Workbook contains no sheets.' }, { status: 422 });
    }

    // Build preview grid for each sheet (capped)
    const preview: Record<string, {
      rows: (string | number | boolean | null)[][];
      maxRow: number;
      maxCol: number;
    }> = {};

    for (const sheetName of sheets) {
      const ws = workbook.Sheets[sheetName];
      const ref = ws['!ref'];
      if (!ref) {
        preview[sheetName] = { rows: [], maxRow: 0, maxCol: 0 };
        continue;
      }

      const range = XLSX.utils.decode_range(ref);
      const maxRow = Math.min(range.e.r, MAX_PREVIEW_ROWS - 1);
      const maxCol = Math.min(range.e.c, MAX_PREVIEW_COLS - 1);

      const rows: (string | number | boolean | null)[][] = [];
      for (let r = range.s.r; r <= maxRow; r++) {
        const row: (string | number | boolean | null)[] = [];
        for (let c = range.s.c; c <= maxCol; c++) {
          const cellAddr = XLSX.utils.encode_cell({ r, c });
          const cell = ws[cellAddr];
          if (!cell) {
            row.push(null);
          } else {
            // Prefer formatted text, fall back to raw value
            row.push(cell.w !== undefined ? cell.w : (cell.v !== undefined ? cell.v : null));
          }
        }
        rows.push(row);
      }

      preview[sheetName] = {
        rows,
        maxRow: range.e.r,
        maxCol: range.e.c,
      };
    }

    // Store file in /tmp with UUID
    const id = randomUUID();
    const tmpPath = join(tmpdir(), `sg_${id}.xlsx`);
    await writeFile(tmpPath, buffer);

    return Response.json({
      id,
      sheets,
      preview,
      filename: file.name,
    });
  } catch (err) {
    console.error('Upload API error:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
