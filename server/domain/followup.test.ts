/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { describe, expect, it } from "vitest";
import {
  classifyInbound,
  evaluateGuard,
  lintTemplate,
} from "./followup";

const mondayAtNoon = new Date("2026-12-07T06:30:00.000Z"); // 12:00 Asia/Kolkata
const baseGuard = {
  now: mondayAtNoon,
  listedContact: true,
  optedOut: false,
  touchesThisWeek: 0,
  activePromise: false,
  openDispute: false,
  outstandingPaise: 50_000,
  dpd: 59,
};

describe("evaluateGuard", () => {
  it("allows the inclusive start boundary and blocks the exclusive end boundary", () => {
    expect(evaluateGuard({ ...baseGuard, now: new Date("2026-12-07T03:30:00.000Z") })).toEqual({
      allowed: true,
      reason: "Allowed",
    }); // 09:00 IST
    expect(evaluateGuard({ ...baseGuard, now: new Date("2026-12-07T13:30:00.000Z") }).allowed).toBe(false); // 19:00 IST
    expect(evaluateGuard({ ...baseGuard, now: new Date("2026-12-07T13:30:00.000Z") }).reason).toContain("Outside contact window");
  });

  it("handles timezone conversion, Sunday, and holidays", () => {
    const sunday = new Date("2026-12-06T06:30:00.000Z");
    expect(evaluateGuard({ ...baseGuard, now: sunday }).reason).toContain("Sunday");
    expect(evaluateGuard({ ...baseGuard, holidays: ["2026-12-07"] }).reason).toContain("holiday");
    expect(evaluateGuard({ ...baseGuard, noSunday: false, now: sunday }).allowed).toBe(true);
  });

  it.each([
    ["unlisted contact", { listedContact: false }, "not listed"],
    ["opted out contact", { optedOut: true }, "opted out"],
    ["touch cap", { touchesThisWeek: 3 }, "touch cap"],
    ["active promise", { activePromise: true }, "Active promise"],
    ["open dispute", { openDispute: true }, "Open dispute"],
    ["below minimum", { outstandingPaise: 49_999 }, "below ₹500"],
    ["task-only aging", { dpd: 60 }, "task-only"],
  ])("blocks %s", (_label, override, reason) => {
    const result = evaluateGuard({ ...baseGuard, ...override });
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain(reason);
  });

  it("allows exactly ₹500 and exactly three touches only when the cap is configured above it", () => {
    expect(evaluateGuard({ ...baseGuard, outstandingPaise: 50_000 }).allowed).toBe(true);
    expect(evaluateGuard({ ...baseGuard, touchesThisWeek: 3, maxTouches: 4 }).allowed).toBe(true);
  });
});

describe("classifyInbound", () => {
  const asOf = new Date("2026-12-10T00:00:00.000Z");

  it("extracts an explicit claim amount and UTR without inventing facts", () => {
    expect(classifyInbound("Paid ₹1,250 yesterday, UTR 412345678901", asOf)).toMatchObject({
      intent: "claim",
      amountPaise: 125_000,
      utr: "412345678901",
    });
    expect(classifyInbound("I paid yesterday", asOf)).not.toHaveProperty("amountPaise");
    expect(classifyInbound("Invoice 2231 is still open", asOf).intent).toBe("other");
  });

  it("recognises promise dates as the next occurrence", () => {
    expect(classifyInbound("Will pay on 15th", asOf)).toMatchObject({
      intent: "promise",
      promisedDate: "2026-12-15",
    });
    expect(classifyInbound("I will pay tomorrow", asOf)).toMatchObject({
      intent: "promise",
      promisedDate: "2026-12-11",
    });
    expect(classifyInbound("Will pay on 15th", new Date("2026-12-15T00:00:00Z")).promisedDate).toBe("2027-01-15");
    expect(classifyInbound("I will pay on 2027-01-05", asOf).promisedDate).toBe("2027-01-05");
  });

  it("recognises English, Hinglish, and Kannada-English replies", () => {
    expect(classifyInbound("Rate difference hai invoice mein", asOf).intent).toBe("dispute");
    expect(classifyInbound("Kal payment kar dunga", asOf).intent).toBe("promise");
    expect(classifyInbound("ನಾಳೆ ಪಾವತಿ ಮಾಡುತ್ತೇನೆ", asOf).intent).toBe("promise");
    expect(classifyInbound("Please invoice copy bhejo", asOf).intent).toBe("invoice-copy");
    expect(classifyInbound("UPI details bhejo", asOf).intent).toBe("payment-details");
    expect(classifyInbound("Statement ಕಳಿಸಿ", asOf).intent).toBe("statement");
    expect(classifyInbound("STOP, don't message me", asOf).intent).toBe("stop");
    expect(classifyInbound("Baat karni hai kisi se", asOf).intent).toBe("human");
  });

  it("routes uncertain or negative payment claims safely", () => {
    expect(classifyInbound("I have not paid yet", asOf).intent).toBe("other");
    const result = classifyInbound("hello, I have a question", asOf);
    expect(result.intent).toBe("other");
    expect(result.confidence).toBeLessThan(0.7);
    expect(result.reason).toContain("without inventing facts");
  });
});

describe("lintTemplate", () => {
  it("flags threats, insults, shaming, third-party pressure, false urgency, and legal language", () => {
    const violations = lintTemplate(
      "Pay immediately or we will take legal action and tell your family. You are a shameless defaulter; this is your final warning.",
    );
    expect(violations.some((violation) => violation.startsWith("threat:"))).toBe(true);
    expect(violations.some((violation) => violation.startsWith("insult:"))).toBe(true);
    expect(violations.some((violation) => violation.startsWith("shaming:"))).toBe(true);
    expect(violations.some((violation) => violation.startsWith("third-party:"))).toBe(true);
    expect(violations.some((violation) => violation.startsWith("false-deadline:"))).toBe(true);
    expect(violations.some((violation) => violation.startsWith("legal-action:"))).toBe(true);
  });

  it("permits respectful factual templates and approved legal notices", () => {
    expect(lintTemplate("Hello {{name}}, your outstanding balance is ₹{{amount}}. Please reply with a convenient payment date.")).toEqual([]);
    expect(lintTemplate("This approved legal notice refers to the agreed terms.", { approvedLegalNotice: true })).toEqual([]);
  });
});
