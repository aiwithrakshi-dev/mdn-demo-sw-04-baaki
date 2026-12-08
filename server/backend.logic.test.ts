/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { describe, expect, it } from "vitest";
import { agingBucket, allocateOldestFirst, canPerform, derivedOutstanding } from "./domain/ledger";

describe("ledger invariants", () => {
  const asOf = new Date("2026-12-03T12:00:00.000Z");
  it("derives outstanding in paise and never below zero", () => {
    expect(derivedOutstanding(10000, [3000, 8000])).toBe(0);
    expect(derivedOutstanding(10000, [2500], 500, 1000)).toBe(6000);
  });
  it("uses the defined aging buckets", () => {
    expect(agingBucket(new Date("2026-12-03"), asOf)).toBe("Current");
    expect(agingBucket(new Date("2026-11-20"), asOf)).toBe("1 to 30");
    expect(agingBucket(new Date("2026-10-20"), asOf)).toBe("31 to 60");
    expect(agingBucket(new Date("2026-09-15"), asOf)).toBe("61 to 90");
    expect(agingBucket(new Date("2026-06-01"), asOf)).toBe("90+");
  });
  it("allocates a payment oldest first and leaves excess unallocated", () => {
    const allocations = allocateOldestFirst(9000, [
      { id: "new", outstandingPaise: 7000, dueDate: new Date("2026-11-20") },
      { id: "old", outstandingPaise: 5000, dueDate: new Date("2026-10-20") },
    ]);
    expect(allocations).toEqual([{ invoiceId: "old", amountPaise: 5000 }, { invoiceId: "new", amountPaise: 4000 }]);
  });
});

describe("RBAC", () => {
  it("keeps payment verification away from collectors", () => {
    expect(canPerform("Accountant", "verify-payment")).toBe(true);
    expect(canPerform("Collector", "verify-payment")).toBe(false);
    expect(canPerform("Platform admin", "write")).toBe(false);
  });
});
