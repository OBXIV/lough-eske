import { localDateKey, shiftDateKey } from "@/lib/utils";

const DAY_MS = 86_400_000;

// First day of the week the demo fixtures were written for. Reads shift every
// demo date forward by whole weeks, so weekdays hold and the data never ages.
const FIXTURE_WEEK_START = "2026-06-30";

function fixtureOffsetDays(now: Date) {
  const elapsedDays = (Date.parse(localDateKey(now)) - Date.parse(FIXTURE_WEEK_START)) / DAY_MS;
  return Math.max(0, Math.floor(elapsedDays / 7) * 7);
}

export function shiftDemoDate(value: string, now = new Date()) {
  const days = fixtureOffsetDays(now);
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return shiftDateKey(value, days);

  const time = new Date(value).getTime();
  return Number.isNaN(time) ? value : new Date(time + days * DAY_MS).toISOString();
}

// For events that already happened: never lands later than now.
export function shiftDemoPastDate(value: string, now = new Date()) {
  const shifted = shiftDemoDate(value, now);
  const latest = shifted.length === 10 ? localDateKey(now) : now.toISOString();
  return shifted > latest ? latest : shifted;
}
