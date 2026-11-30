import type { ReportRow } from "../../types/database";

function csvCell(value: string | number | null) {
  let text = value === null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function exportReportsCsv(reports: ReportRow[]) {
  const columns: { label: string; value: (report: ReportRow) => string | number | null }[] = [
    { label: "Report code", value: (report) => report.code },
    { label: "Type", value: (report) => report.type },
    { label: "Status", value: (report) => report.status },
    { label: "Note", value: (report) => report.note },
    { label: "Latitude", value: (report) => report.lat },
    { label: "Longitude", value: (report) => report.lng },
    { label: "Submitted at", value: (report) => report.created_at },
    { label: "In progress at", value: (report) => report.in_progress_at },
    { label: "Cleaned at", value: (report) => report.cleaned_at },
    { label: "Before photo URL", value: (report) => report.photo_url },
    { label: "After photo URL", value: (report) => report.after_photo_url },
  ];
  const csv = [
    columns.map((column) => csvCell(column.label)).join(","),
    ...reports.map((report) => columns.map((column) => csvCell(column.value(report))).join(",")),
  ].join("\r\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `sugbolimpyo-reports-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
