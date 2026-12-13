export const pad = (n) => String(n).padStart(2, "0");

export function dayKey(value = new Date()) {
  const d = value instanceof Date ? value : new Date(value);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function startOfDay(value = new Date()) {
  const d = value instanceof Date ? new Date(value) : new Date(value);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(value = new Date()) {
  const d = startOfDay(value);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function addDays(value, days) {
  const d = new Date(value);
  d.setDate(d.getDate() + days);
  return d;
}

export function isSameDay(a, b) {
  return dayKey(a) === dayKey(b);
}

export function fmtDate(value, opts = { month: "short", day: "numeric" }) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", opts);
}

export function fmtTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export function fmtDateTime(value) {
  if (!value) return "";
  return `${fmtDate(value)} · ${fmtTime(value)}`;
}

export function daysUntil(value) {
  if (!value) return null;
  const target = startOfDay(value);
  const today = startOfDay(new Date());
  return Math.round((target - today) / 86400000);
}

export function nextAnnual(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  const today = startOfDay(new Date());
  const next = new Date(today.getFullYear(), d.getMonth(), d.getDate());
  if (next < today) next.setFullYear(today.getFullYear() + 1);
  return next;
}

export function weekDays(value = new Date(), weekStart = "monday") {
  const d = startOfDay(value);
  const offset = weekStart === "sunday" ? d.getDay() : (d.getDay() + 6) % 7;
  const first = addDays(d, -offset);
  return Array.from({ length: 7 }, (_, i) => addDays(first, i));
}

export function minutesBetween(start, end) {
  const a = new Date(start).getTime();
  const b = new Date(end).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.max(0, Math.round((b - a) / 60000));
}