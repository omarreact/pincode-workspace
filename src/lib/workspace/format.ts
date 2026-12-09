export const ROLE_LABEL: Record<string, string> = {
  super_admin: "Super Admin",
  admin: "Administrator",
  project_manager: "Project Manager",
  developer: "Developer",
  designer: "Designer",
  viewer: "Viewer",
};

export const PROJECT_STATUS_LABEL: Record<string, string> = {
  planning: "Planning",
  active: "Active",
  on_hold: "On Hold",
  in_review: "In Review",
  completed: "Completed",
  archived: "Archived",
};

export const TASK_STATUS_LABEL: Record<string, string> = {
  backlog: "Backlog",
  todo: "Todo",
  in_progress: "In Progress",
  in_review: "In Review",
  testing: "Testing",
  blocked: "Blocked",
  completed: "Completed",
};

export const PRIORITY_LABEL: Record<string, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

export const DOC_LABEL: Record<string, string> = {
  documentation: "Project Documentation",
  technical: "Technical Notes",
  meeting: "Meeting Notes",
  sop: "Standard Operating Procedures",
  decision: "Decision Records",
};

export const TASK_STATUSES = Object.keys(TASK_STATUS_LABEL);
export const PROJECT_STATUSES = Object.keys(PROJECT_STATUS_LABEL);
export const PRIORITIES = Object.keys(PRIORITY_LABEL);
export const ROLES = Object.keys(ROLE_LABEL);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function labelOf(map: Record<string, string>, value: string) {
  return map[value] ?? value.replaceAll("_", " ");
}

export function shortDate(value: string | null | undefined) {
  if (!value) return "—";
  const day = value.slice(0, 10);
  const [year, month, date] = day.split("-");
  const index = Number(month) - 1;
  if (!year || !MONTHS[index] || !date) return day;
  return `${MONTHS[index]} ${Number(date)}, ${year}`;
}

export function shortStamp(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return shortDate(value);
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${shortDate(value)} ${hh}:${mm}`;
}

export function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function isOverdue(due: string | null | undefined, status: string) {
  if (!due || status === "completed") return false;
  return due.slice(0, 10) < todayIso();
}

export function bytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 * 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  return `${(value / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function minutesLabel(value: number) {
  if (!value) return "0m";
  const hours = Math.floor(value / 60);
  const mins = value % 60;
  if (!hours) return `${mins}m`;
  if (!mins) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function errText(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function csvEscape(value: string | number) {
  const text = String(value ?? "");
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

export function downloadText(name: string, mime: string, text: string) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadBase64(name: string, mime: string, content: string) {
  const binary = atob(content);
  const bytesOut = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytesOut[index] = binary.charCodeAt(index);
  const blob = new Blob([bytesOut], { type: mime || "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export function fileToBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.readAsDataURL(file);
  });
}

function pdfEscape(value: string) {
  return value.replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)");
}

export function downloadPdf(name: string, title: string, lines: string[]) {
  const body = [`${title}`, "", ...lines].slice(0, 48);
  const commands = ["BT", "/F1 11 Tf", "50 780 Td", "14 TL"];
  body.forEach((line, index) => {
    const text = pdfEscape(line.slice(0, 110));
    commands.push(index === 0 ? `(${text}) Tj` : `T* (${text}) Tj`);
  });
  commands.push("ET");
  const stream = commands.join("\n");
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Count 1 /Kids [3 0 R] >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
    `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const object of objects) {
    offsets.push(pdf.length);
    pdf += object;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let index = 1; index < offsets.length; index += 1) {
    pdf += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  downloadText(name, "application/pdf", pdf);
}
