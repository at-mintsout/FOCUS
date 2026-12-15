import * as XLSX from 'xlsx';
import { CompletedLinkRecord } from '../types/sop';

function formatRows(records: CompletedLinkRecord[]) {
  return records.map((item, index) => ({
    'S.No': index + 1,
    Date: new Date(item.completedAt).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    }),
    Category: item.category,
    'Project / Run': item.projectTitle,
    'Completed Step': item.stepTitle,
    'Proof Link': item.proofLink,
    Notes: item.notes || '-',
  }));
}

export function exportRecordsToCSV(records: CompletedLinkRecord[]) {
  const rows = formatRows(records);
  if (rows.length === 0) return;

  const headers = Object.keys(rows[0]) as Array<keyof (typeof rows)[0]>;
  const csvLines = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((header) => {
          const val = String(row[header] ?? '').replace(/"/g, '""');
          return `"${val}"`;
        })
        .join(',')
    ),
  ];

  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `sop-proof-links-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportRecordsToExcel(records: CompletedLinkRecord[]) {
  const rows = formatRows(records);
  if (rows.length === 0) return;

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 6 },
    { wch: 14 },
    { wch: 16 },
    { wch: 28 },
    { wch: 30 },
    { wch: 45 },
    { wch: 28 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Proof Links');
  XLSX.writeFile(
    workbook,
    `sop-proof-links-${new Date().toISOString().slice(0, 10)}.xlsx`
  );
}

export function exportFullBackupJSON(payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `sop-focus-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}