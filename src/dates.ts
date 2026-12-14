// Due dates are plain "YYYY-MM-DD" strings with no time or time zone.

// True only for a real calendar date, so "2026-02-30" is rejected.
export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

// The date on this computer's clock. (toISOString would give the UTC date instead.)
export function toDateString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// The date that many days later.
export function addDays(value: string, days: number): string {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// A task due today is not overdue yet.
export function isOverdue(dueDate: string, today: string): boolean {
  return dueDate < today;
}

// For example "Dec 20, 2026".
export function formatDueDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// The database records when things happen in UTC, written "YYYY-MM-DD HH:MM:SS".
export function parseTimestamp(value: string): Date {
  return new Date(`${value.replace(" ", "T")}Z`);
}

// The date and time on this computer's clock, for example "Dec 14, 2026, 1:30 PM".
export function formatTimestamp(value: string): string {
  return parseTimestamp(value).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
