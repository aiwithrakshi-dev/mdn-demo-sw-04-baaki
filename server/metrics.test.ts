/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { describe, it, expect } from "vitest";
import { daysPastDue, dso, cei } from "../shared/metrics";
describe("organisation-local definitions", () => {
  it("uses calendar dates, including the India midnight boundary", () => {
    expect(
      daysPastDue("2026-12-02", new Date("2026-12-03T00:10:00+05:30"))
    ).toBe(1);
    expect(
      daysPastDue("2026-12-03", new Date("2026-12-03T00:10:00+05:30"))
    ).toBe(0);
    expect(
      daysPastDue("2026-12-04", new Date("2026-12-03T12:00:00+05:30"))
    ).toBe(0);
  });
  it("calculates DSO using only the last 90-day credit sales denominator", () => {
    expect(dso(4000000, 10000000)).toBe(36);
    expect(dso(4000000, 0)).toBe(0);
  });
  it("calculates CEI with current not-yet-due receivables", () => {
    expect(cei(5000000, 3000000, 4000000, 1000000)).toBeCloseTo(57.142857, 5);
    expect(cei(0, 0, 0, 0)).toBe(0);
  });
});
