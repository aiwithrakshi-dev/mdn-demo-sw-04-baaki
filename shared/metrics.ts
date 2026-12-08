/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
const dateFormatters = new Map<string, Intl.DateTimeFormat>();
const calendarCache = new Map<string, number>();
export function calendarDay(
  value: string | Date,
  timezone = "Asia/Kolkata"
): number {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-").map(Number);
    return Date.UTC(y, m - 1, d) / 86400000;
  }
  const date = new Date(value);
  const cacheKey = timezone + ":" + Math.floor(date.getTime() / 60000);
  const cached = calendarCache.get(cacheKey);
  if (cached !== undefined) return cached;
  let formatter = dateFormatters.get(timezone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    dateFormatters.set(timezone, formatter);
  }
  const parts = formatter.formatToParts(date);
  const part = (key: string) => Number(parts.find(p => p.type === key)?.value);
  const result =
    Date.UTC(part("year"), part("month") - 1, part("day")) / 86400000;
  if (calendarCache.size > 512) calendarCache.clear();
  calendarCache.set(cacheKey, result);
  return result;
}
export function daysPastDue(
  due: string | Date,
  asOf = new Date(),
  timezone = "Asia/Kolkata"
) {
  return Math.max(0, calendarDay(asOf, timezone) - calendarDay(due, timezone));
}
export function dso(
  outstandingPaise: number,
  creditSalesLast90DaysPaise: number
) {
  return creditSalesLast90DaysPaise > 0
    ? (outstandingPaise / creditSalesLast90DaysPaise) * 90
    : 0;
}
export function cei(
  openingPaise: number,
  salesPaise: number,
  closingPaise: number,
  currentPaise: number
) {
  const denominator = openingPaise + salesPaise - currentPaise;
  return denominator > 0
    ? ((openingPaise + salesPaise - closingPaise) / denominator) * 100
    : 0;
}
