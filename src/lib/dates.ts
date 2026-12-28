/** Formats a day stored without a time. Fixed to UTC so it never slips to the day before. */
export function formatDay(date: Date): string {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** Month and year only, like "May 2026". */
export function formatMonth(date: Date): string {
  return date.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
}

/** The yyyy-mm-dd value for a date field. */
export function dayValue(date: Date | null): string {
  return date ? date.toISOString().slice(0, 10) : "";
}

/** Today where the visitor is, as a date field wants it. Call it in the browser. */
export const today = () => new Date().toLocaleDateString("en-CA");
