// Deadline arithmetic for the rule pack. Zero dependencies.
//
// A duration is { amount, unit, excludes? }:
//   unit "calendar_days"   every day counts
//   unit "business_days"   days in `excludes` do not count ("saturday", "sunday", "us_federal_holiday")
//   unit "calendar_months" same day of the month, N months later (clamped to the month's last day)
//
// Counting follows the usual regulatory convention: the day of the triggering event is
// not counted, and the deadline is the last counted day. With direction "before", the
// count runs backwards from the end event (for example, "received no later than 3
// business days before consummation").
//
// Dates are plain ISO strings (YYYY-MM-DD) handled in UTC, so time zones never shift a day.

import { US_FEDERAL_HOLIDAYS } from "./holidays.mjs";

const DAY = 24 * 60 * 60 * 1000;
const WEEKDAY = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

export function parseDate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) throw new Error(`Expected YYYY-MM-DD, got ${iso}`);
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

export function isExcluded(date, excludes = [], holidays = US_FEDERAL_HOLIDAYS) {
  const iso = formatDate(date);
  if (excludes.includes(WEEKDAY[date.getUTCDay()])) return true;
  if (excludes.includes("us_federal_holiday") && holidays.has(iso)) return true;
  return false;
}

/**
 * Compute a deadline.
 * @param {string} from ISO date of the triggering event (or the end event when direction is "before")
 * @param {{amount:number, unit:string, excludes?:string[]}} duration
 * @param {{direction?:"after"|"before", holidays?:Set<string>}} [options]
 * @returns {string} ISO date of the deadline
 */
export function deadline(from, duration, options = {}) {
  const { direction = "after", holidays = US_FEDERAL_HOLIDAYS } = options;
  const sign = direction === "before" ? -1 : 1;
  const start = parseDate(from);
  const { amount, unit, excludes = [] } = duration;
  if (!Number.isInteger(amount) || amount < 0) throw new Error(`Invalid amount ${amount}`);

  if (unit === "calendar_days") {
    return formatDate(new Date(start.getTime() + sign * amount * DAY));
  }

  if (unit === "business_days") {
    let date = start;
    let counted = 0;
    while (counted < amount) {
      date = new Date(date.getTime() + sign * DAY);
      if (!isExcluded(date, excludes, holidays)) counted += 1;
    }
    return formatDate(date);
  }

  if (unit === "calendar_months") {
    const y = start.getUTCFullYear();
    const m = start.getUTCMonth() + sign * amount;
    const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return formatDate(new Date(Date.UTC(y, m, Math.min(start.getUTCDate(), lastDay))));
  }

  throw new Error(`Unknown unit ${unit}`);
}

/** Deadline for one clock in a rule, given the date of the event it counts from. */
export function clockDeadline(clock, eventDate, options = {}) {
  return deadline(eventDate, clock.duration, { ...options, direction: clock.direction ?? "after" });
}
