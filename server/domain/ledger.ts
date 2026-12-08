/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
export type AgingBucket = "Current" | "1 to 30" | "31 to 60" | "61 to 90" | "90+";

export function agingBucket(dueDate: Date, asOf = new Date()): AgingBucket {
  const days = Math.floor((asOf.getTime() - dueDate.getTime()) / 86_400_000);
  if (days <= 0) return "Current";
  if (days <= 30) return "1 to 30";
  if (days <= 60) return "31 to 60";
  if (days <= 90) return "61 to 90";
  return "90+";
}

export function derivedOutstanding(totalPaise: number, allocationsPaise: number[], creditsPaise = 0, writeOffsPaise = 0): number {
  const allocated = allocationsPaise.reduce((sum, amount) => sum + amount, 0);
  return Math.max(0, totalPaise - allocated - creditsPaise - writeOffsPaise);
}

export function allocateOldestFirst(amountPaise: number, invoices: Array<{ id: string; outstandingPaise: number; dueDate: Date }>): Array<{ invoiceId: string; amountPaise: number }> {
  let remaining = Math.max(0, amountPaise);
  const allocations: Array<{ invoiceId: string; amountPaise: number }> = [];
  for (const invoice of [...invoices].sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())) {
    if (remaining <= 0) break;
    const amount = Math.min(remaining, Math.max(0, invoice.outstandingPaise));
    if (amount > 0) allocations.push({ invoiceId: invoice.id, amountPaise: amount });
    remaining -= amount;
  }
  return allocations;
}

export function canPerform(role: string, permission: "read" | "write" | "verify-payment" | "manage-team"): boolean {
  if (role === "Platform admin") return permission === "read";
  if (role === "Owner" || role === "Collections manager") return true;
  if (role === "Accountant") return permission === "read" || permission === "verify-payment";
  if (role === "Collector") return permission === "read" || permission === "write";
  return false;
}
