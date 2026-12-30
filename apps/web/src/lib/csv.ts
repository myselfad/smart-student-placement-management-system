type Column<T> = [header: string, value: (row: T) => unknown];

function cell(value: unknown): string {
  let text = value == null ? '' : String(value);
  // Stop spreadsheets from running user-entered text as a formula
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv<T>(rows: T[], columns: Column<T>[]): string {
  return [columns.map(([header]) => cell(header)), ...rows.map((row) => columns.map(([, value]) => cell(value(row))))]
    .map((line) => line.join(','))
    .join('\r\n');
}

export function downloadCsv<T>(name: string, rows: T[], columns: Column<T>[]) {
  // The BOM makes Excel read names with accents correctly
  const url = URL.createObjectURL(new Blob(['\uFEFF' + toCsv(rows, columns)], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
