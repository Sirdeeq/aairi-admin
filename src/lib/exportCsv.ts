export function downloadCsv(filename: string, rows: Array<Record<string, string | number | null>>) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const body = rows
    .map((row) =>
      headers
        .map((header) => {
          const value = row[header] ?? '';
          return `"${String(value).replaceAll('"', '""')}"`;
        })
        .join(','),
    )
    .join('\n');
  const blob = new Blob([`${headers.join(',')}\n${body}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
