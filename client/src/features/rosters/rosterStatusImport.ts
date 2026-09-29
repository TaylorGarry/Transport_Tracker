import * as XLSX from "xlsx";

export interface ParsedRosterStatusRow {
  employeeId: string;
  rosterDate: string;
  rosterStatus: string;
  sheetName: string;
  rowNumber: number;
}

export interface ParsedRosterStatusWorkbook {
  rows: ParsedRosterStatusRow[];
  warnings: string[];
}

const EMPLOYEE_ID_HEADERS = new Set([
  "employeeid",
  "employee id",
  "empid",
  "emp id",
  "employee no",
  "employee number",
  "pseudo name",
]);

const normalizeHeader = (value: unknown) => String(value ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "");

const formatDateOnly = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const parseNumericDate = (value: number): Date | null => {
  const parsed = XLSX.SSF.parse_date_code(value);
  if (!parsed) return null;
  return new Date(parsed.y, parsed.m - 1, parsed.d);
};

const parseHeaderDate = (value: unknown, baseYear: number): Date | null => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return parseNumericDate(value);
  }

  const text = String(value ?? "").trim();
  if (!text) return null;

  const iso = Date.parse(text);
  if (!Number.isNaN(iso) && /\d{4}/.test(text)) {
    const parsed = new Date(iso);
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }

  const dotted = text.match(/^(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?/);
  if (dotted) {
    const day = Number(dotted[1]);
    const month = Number(dotted[2]) - 1;
    const year = dotted[3] ? Number(dotted[3].length === 2 ? `20${dotted[3]}` : dotted[3]) : baseYear;
    return new Date(year, month, day);
  }

  const withWeekday = text.match(/^(\d{1,2})\s+([A-Za-z]{3,9})(?:\s+(\d{2,4}))?/);
  if (withWeekday) {
    const day = Number(withWeekday[1]);
    const monthMap: Record<string, number> = {
      jan: 0,
      january: 0,
      feb: 1,
      february: 1,
      mar: 2,
      march: 2,
      apr: 3,
      april: 3,
      may: 4,
      jun: 5,
      june: 5,
      jul: 6,
      july: 6,
      aug: 7,
      august: 7,
      sep: 8,
      sept: 8,
      september: 8,
      oct: 9,
      october: 9,
      nov: 10,
      november: 10,
      dec: 11,
      december: 11,
    };
    const month = monthMap[withWeekday[2].toLowerCase()];
    if (typeof month === "number") {
      const year = withWeekday[3] ? Number(withWeekday[3].length === 2 ? `20${withWeekday[3]}` : withWeekday[3]) : baseYear;
      return new Date(year, month, day);
    }
  }

  return null;
};

const findHeaderRow = (
  rows: unknown[][],
  baseYear: number,
): { rowIndex: number; employeeIndex: number; dateIndices: number[] } | null => {
  let best: { rowIndex: number; employeeIndex: number; dateIndices: number[] } | null = null;

  for (const [rowIndex, row] of rows.slice(0, 30).entries()) {
    const employeeIndex = row.findIndex((cell) => EMPLOYEE_ID_HEADERS.has(normalizeHeader(cell)));
    if (employeeIndex < 0) continue;

    const dateIndices = row
      .map((cell: unknown, cellIndex: number) => (parseHeaderDate(cell, baseYear) ? cellIndex : -1))
      .filter((index: number) => index >= 0);
    if (dateIndices.length === 0) continue;
    if (!best || dateIndices.length > best.dateIndices.length) {
      best = { rowIndex, employeeIndex, dateIndices };
    }
  }

  return best;
};

const toWorkbookRows = (sheetName: string, sheetRows: unknown[][], baseYear: number): ParsedRosterStatusRow[] => {
  const header = findHeaderRow(sheetRows, baseYear);
  if (!header) return [];

  const headerRow = sheetRows[header.rowIndex] ?? [];
  const dateColumns = header.dateIndices
    .map((columnIndex) => {
      const rosterDate = parseHeaderDate(headerRow[columnIndex], baseYear);
      return rosterDate ? { columnIndex, rosterDate: formatDateOnly(rosterDate) } : null;
    })
    .filter((value): value is { columnIndex: number; rosterDate: string } => Boolean(value));

  const rows: ParsedRosterStatusRow[] = [];
  for (let rowIndex = header.rowIndex + 1; rowIndex < sheetRows.length; rowIndex += 1) {
    const row = sheetRows[rowIndex] ?? [];
    const employeeId = String(row[header.employeeIndex] ?? "").trim();
    if (!employeeId) continue;

    dateColumns.forEach(({ columnIndex, rosterDate }) => {
      const rawStatus = String(row[columnIndex] ?? "").trim();
      if (!rawStatus) return;
      rows.push({
        employeeId,
        rosterDate,
        rosterStatus: rawStatus.toUpperCase(),
        sheetName,
        rowNumber: rowIndex + 1,
      });
    });
  }

  return rows;
};

export const parseRosterStatusWorkbook = async (file: File, baseDate: string | Date): Promise<ParsedRosterStatusWorkbook> => {
  const arrayBuffer = await file.arrayBuffer();
  const workbook = XLSX.read(arrayBuffer, { type: "array", cellDates: true });
  const baseYear = new Date(baseDate).getFullYear();
  const rowsByKey = new Map<string, ParsedRosterStatusRow>();
  const warnings: string[] = [];

  workbook.SheetNames.forEach((sheetName) => {
    const sheet = workbook.Sheets[sheetName];
    const sheetRows = XLSX.utils.sheet_to_json(sheet, { header: 1, blankrows: false, defval: "" }) as unknown[][];
    const parsedRows = toWorkbookRows(sheetName, sheetRows, baseYear);
    if (parsedRows.length === 0) {
      warnings.push(`${sheetName}: no employee ID/date matrix detected.`);
      return;
    }
    parsedRows.forEach((row) => {
      rowsByKey.set(`${row.employeeId}|${row.rosterDate}`, row);
    });
  });

  return {
    rows: Array.from(rowsByKey.values()),
    warnings,
  };
};
