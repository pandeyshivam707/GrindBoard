import type { DateKey } from "@/types/workspace";

export function localDateKey(date: Date = new Date()): DateKey {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

// Local noon avoids DST transitions around midnight. Never parse YYYY-MM-DD as UTC.
export function dateFromKey(key: DateKey): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

export function isDateKey(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    localDateKey(dateFromKey(value)) === value
  );
}

export function addDays(key: DateKey, days: number): DateKey {
  const date = dateFromKey(key);
  date.setDate(date.getDate() + days);
  return localDateKey(date);
}

export function daysBetween(from: DateKey, to: DateKey): number {
  const ordinal = (key: string) => {
    const [year, month, day] = key.split("-").map(Number);
    return Date.UTC(year, month - 1, day) / 86_400_000;
  };
  return ordinal(to) - ordinal(from);
}

export function startOfWeek(key: DateKey): DateKey {
  return addDays(key, -((dateFromKey(key).getDay() + 6) % 7));
}

export function relativeDueDate(key: DateKey, today: DateKey): string {
  const distance = daysBetween(today, key);
  if (distance < 0) return `${Math.abs(distance)}d overdue`;
  if (distance === 0) return "Today";
  if (distance === 1) return "Tomorrow";
  return `In ${distance} days`;
}

export function calendarDays(today: DateKey, weeks = 33): DateKey[] {
  const lastSunday = addDays(startOfWeek(today), 6);
  const firstMonday = addDays(lastSunday, -(weeks * 7 - 1));
  return Array.from({ length: weeks * 7 }, (_, index) =>
    addDays(firstMonday, index),
  );
}
