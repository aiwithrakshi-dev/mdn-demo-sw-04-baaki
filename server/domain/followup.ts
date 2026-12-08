/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
export type InboundIntent =
  | "claim"
  | "promise"
  | "dispute"
  | "stop"
  | "invoice-copy"
  | "payment-details"
  | "statement"
  | "human"
  | "other";

export interface GuardInput {
  now: Date | string;
  timezone?: string;
  windowStart?: number;
  windowEnd?: number;
  noSunday?: boolean;
  holidays?: string[];
  listedContact: boolean;
  optedOut: boolean;
  touchesThisWeek: number;
  maxTouches?: number;
  activePromise: boolean;
  openDispute: boolean;
  outstandingPaise: number;
  dpd: number;
}

export interface GuardResult {
  allowed: boolean;
  reason: string;
}

export interface InboundClassification {
  intent: InboundIntent;
  confidence: number;
  amountPaise?: number;
  utr?: string;
  promisedDate?: string;
  reason: string;
}

export interface TemplateLintOptions {
  approvedLegalNotice?: boolean;
}

export type TemplateLintViolation = string;

const DAY_MS = 86_400_000;
const DEFAULT_TIMEZONE = "Asia/Kolkata";
const DEFAULT_MAX_TOUCHES = 3;
const MINIMUM_OUTSTANDING_PAISE = 50_000;

function asDate(value: Date | string): Date | undefined {
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: string;
}

function zonedParts(value: Date, timezone: string): ZonedParts {
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
      weekday: "short",
    });
    const parts = formatter.formatToParts(value);
    const get = (type: Intl.DateTimeFormatPartTypes): string =>
      parts.find((part) => part.type === type)?.value ?? "0";
    return {
      year: Number(get("year")),
      month: Number(get("month")),
      day: Number(get("day")),
      hour: Number(get("hour")),
      minute: Number(get("minute")),
      second: Number(get("second")),
      weekday: get("weekday"),
    };
  } catch {
    // Invalid time zones should not make the guard throw or accidentally allow a send.
    const utc = zonedParts(value, "UTC");
    return utc;
  }
}

function isoDate(parts: Pick<ZonedParts, "year" | "month" | "day">): string {
  return `${String(parts.year).padStart(4, "0")}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}

export function evaluateGuard(input: GuardInput): GuardResult {
  const now = asDate(input.now);
  if (!now) return { allowed: false, reason: "Invalid current date" };

  const timezone = input.timezone ?? DEFAULT_TIMEZONE;
  const parts = zonedParts(now, timezone);
  const start = input.windowStart ?? 9;
  const end = input.windowEnd ?? 19;
  const hour = parts.hour + parts.minute / 60 + parts.second / 3_600;
  if (hour < start || hour >= end) {
    return {
      allowed: false,
      reason: `Outside contact window (${String(start).padStart(2, "0")}:00–${String(end).padStart(2, "0")}:00)`,
    };
  }

  if ((input.noSunday ?? true) && parts.weekday === "Sun") {
    return { allowed: false, reason: "Sunday is not an allowed contact day" };
  }

  const today = isoDate(parts);
  if ((input.holidays ?? []).includes(today)) {
    return { allowed: false, reason: `Organisation holiday (${today})` };
  }
  if (!input.listedContact) {
    return { allowed: false, reason: "Contact is not listed" };
  }
  if (input.optedOut) {
    return { allowed: false, reason: "Contact has opted out" };
  }

  const maxTouches = input.maxTouches ?? DEFAULT_MAX_TOUCHES;
  if (input.touchesThisWeek >= maxTouches) {
    return { allowed: false, reason: "Weekly touch cap reached" };
  }
  if (input.activePromise) {
    return { allowed: false, reason: "Active promise" };
  }
  if (input.openDispute) {
    return { allowed: false, reason: "Open dispute" };
  }
  if (input.outstandingPaise < MINIMUM_OUTSTANDING_PAISE) {
    return { allowed: false, reason: "Outstanding below ₹500 minimum" };
  }
  if (input.dpd >= 60) {
    return { allowed: false, reason: "DPD 60+ is task-only" };
  }

  return { allowed: true, reason: "Allowed" };
}

function roundPaise(rupees: number): number | undefined {
  if (!Number.isFinite(rupees) || rupees < 0) return undefined;
  const paise = Math.round(rupees * 100);
  return Number.isSafeInteger(paise) ? paise : undefined;
}

function amountFromMatch(value: string, unit?: string): number | undefined {
  const numeric = Number(value.replace(/,/g, ""));
  const multiplier = unit?.toLowerCase() === "lakh" || unit?.toLowerCase() === "lac"
    ? 100_000
    : unit?.toLowerCase() === "crore" || unit?.toLowerCase() === "cr"
      ? 10_000_000
      : 1;
  return roundPaise(numeric * multiplier);
}

function extractAmountPaise(text: string): number | undefined {
  const currency = /(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*(lakh|lac|crore|cr)?/i.exec(text);
  if (currency) return amountFromMatch(currency[1], currency[2]);

  const unit = /\b([0-9][0-9,]*(?:\.[0-9]+)?)\s*(lakh|lac|crore|cr)\b/i.exec(text);
  if (unit) return amountFromMatch(unit[1], unit[2]);

  // Bare numbers are accepted only after an amount/payment verb, so invoice numbers
  // and dates are never silently turned into money facts.
  const contextual = /\b(?:pay|paid|payment|amount|send|sent|transfer(?:red)?|deposit(?:ed)?|jama)\s+(?:of\s+)?([0-9][0-9,]*(?:\.[0-9]+)?)/i.exec(text);
  return contextual ? amountFromMatch(contextual[1]) : undefined;
}

function extractUtr(text: string): string | undefined {
  const match = /\b(?:utr|utr\s*(?:no|number)|transaction\s*(?:id|no|number)|txn\s*(?:id|no|number)|reference)\s*[:#-]?\s*([a-z0-9][a-z0-9-]{5,})\b/i.exec(text);
  return match?.[1];
}

function dateFromParts(year: number, monthIndex: number, day: number): string | undefined {
  const candidate = new Date(Date.UTC(year, monthIndex, day));
  if (
    candidate.getUTCFullYear() !== year ||
    candidate.getUTCMonth() !== monthIndex ||
    candidate.getUTCDate() !== day
  ) {
    return undefined;
  }
  return `${String(year).padStart(4, "0")}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function nextDayOfMonth(asOf: Date, day: number): string | undefined {
  let year = asOf.getUTCFullYear();
  let month = asOf.getUTCMonth();
  for (let i = 0; i < 13; i += 1) {
    const candidate = dateFromParts(year, month, day);
    if (candidate) {
      const candidateTime = Date.UTC(year, month, day);
      if (candidateTime > asOf.getTime()) return candidate;
    }
    month += 1;
    if (month === 12) {
      month = 0;
      year += 1;
    }
  }
  return undefined;
}

function extractPromisedDate(text: string, asOf: Date): string | undefined {
  const iso = /\b(20\d{2})-(\d{2})-(\d{2})\b/.exec(text);
  if (iso) return dateFromParts(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));

  if (/\b(?:tomorrow|tmrw|kal|naale|nale|कल|ನಾಳೆ)\b/i.test(text)) {
    const tomorrow = new Date(asOf.getTime() + DAY_MS);
    return `${tomorrow.getUTCFullYear()}-${String(tomorrow.getUTCMonth() + 1).padStart(2, "0")}-${String(tomorrow.getUTCDate()).padStart(2, "0")}`;
  }

  const ordinal = /\b(\d{1,2})(?:st|nd|rd|th)\b|\b(\d{1,2})\s*(?:तारीख|ನೇ)\b/i.exec(text);
  const contextualDay = /\b(?:on|by|date|pay(?:ment)?|ಕೊಡುತ್ತೇನೆ|dunga|dungi)\s+(\d{1,2})\b/i.exec(text);
  const day = Number(ordinal?.[1] ?? ordinal?.[2] ?? contextualDay?.[1]);
  return day >= 1 && day <= 31 ? nextDayOfMonth(asOf, day) : undefined;
}

function normalized(text: string): string {
  return text.normalize("NFKC").toLocaleLowerCase().replace(/[’']/g, "'").trim();
}

function classification(
  intent: InboundIntent,
  confidence: number,
  reason: string,
  details: Partial<Pick<InboundClassification, "amountPaise" | "utr" | "promisedDate">> = {},
): InboundClassification {
  return { intent, confidence, reason, ...details };
}

export function classifyInbound(text: string, asOfDate: Date | string): InboundClassification {
  const value = typeof text === "string" ? text : String(text ?? "");
  const lower = normalized(value);
  const asOf = asDate(asOfDate);
  const amountPaise = extractAmountPaise(value);
  const utr = extractUtr(value);

  if (/\b(?:stop|unsubscribe|unsub|do not message|don't message|dont message|remove me|no more messages)\b/i.test(lower) ||
      /(?:message|msg)\s*(?:beda| ಬೇಡ)|ಮೆಸೇಜ್\s*ಬೇಡ/i.test(lower)) {
    return classification("stop", 0.99, "Explicit stop or do-not-message request");
  }

  const negativePayment = /\b(?:not paid|haven't paid|have not paid|didn't pay|did not pay|pay nahi|abhi payment nahi)\b/i.test(lower);
  if (!negativePayment && /\b(?:paid|payment done|payment made|sent the payment|transferred|cleared|settled|credited|jama)\b/i.test(lower) ||
      (!negativePayment && /(?:ಪಾವತಿಸಿದೆ|ಕೊಟ್ಟಿದ್ದೇನೆ|pay\s*maad(?:ide|iddini)|payment\s*madide|भर दिया|भुगतान कर दिया)/i.test(lower))) {
    return classification("claim", 0.98, "Payment-completed language; claim facts are returned only when explicitly stated", {
      ...(amountPaise === undefined ? {} : { amountPaise }),
      ...(utr === undefined ? {} : { utr }),
    });
  }

  const hasPromiseSignal = /\b(?:will pay|pay on|pay by|promise to pay|i can pay|please give me time|extension|on the \d{1,2}(?:st|nd|rd|th)\b|tomorrow|tmrw|kal|naale|nale|कल|ನಾಳೆ)\b/i.test(lower) ||
    /(?:pay\s*maad(?:tini|thini)|koduttene|ಕೊಡುತ್ತೇನೆ|ಮಾಡುತ್ತೇನೆ|ಪಾವತಿ\s*ಮಾಡುತ್ತೇನೆ|dunga|dungi|दे दूंगा|दूँगा)/i.test(lower);
  if (hasPromiseSignal && !/\b(?:extension|more time|time please|समय|समಯ)\b/i.test(lower) ||
      (hasPromiseSignal && /\b(?:extension|more time|time please|समय|ಸಮಯ)\b/i.test(lower))) {
    return classification("promise", asOf ? 0.95 : 0.82, "Future-payment language detected; no date or amount is invented", {
      ...(amountPaise === undefined ? {} : { amountPaise }),
      ...(asOf ? (() => {
        const promisedDate = extractPromisedDate(value, asOf);
        return promisedDate === undefined ? {} : { promisedDate };
      })() : {}),
    });
  }

  if (/\b(?:dispute|disputed|issue|problem|wrong|incorrect|short supply|damaged|not received|rate difference|tax issue|gst issue|duplicate invoice)\b/i.test(lower) ||
      /(?:rate\s*difference|bill\s*(?:sari\s*illa|galat)|maal\s*(?:nahi\s*mila|siglilla)|ಸಿಗಲಿಲ್ಲ|ದರ\s*ವ್ಯತ್ಯಾಸ|ತಪ್ಪು)/i.test(lower)) {
    return classification("dispute", 0.96, "A billing, delivery, tax, or invoice issue was explicitly reported");
  }

  if (/\b(?:invoice|bill)\s*(?:copy|pdf|duplicate|again|send|bhejo|ಕಳಿಸಿ)|send\s+(?:the\s+)?invoice|invoice\s+please/i.test(lower) ||
      /(?:invoice|bill).*(?:copy|pdf|कापी|कॉपी|ಕಳಿಸಿ)/i.test(lower)) {
    return classification("invoice-copy", 0.97, "Explicit request for an invoice copy");
  }

  if (/\b(?:statement|ledger|account statement|outstanding list|account details|hisab|हिसाब|ಲೆಡ್ಜರ್)\b/i.test(lower)) {
    return classification("statement", 0.97, "Explicit request for a statement or ledger");
  }

  if (/\b(?:payment details|bank details|bank account|account number|ifsc|upi|where to pay|pay details|payment info)\b/i.test(lower) ||
      /(?:bank\s*details|upi\s*(?:id|details)|payment\s*(?:details|ಮಾಹಿತಿ)|ಪಾವತಿ\s*ವಿವರ|भुगतान\s*(?:विवरण|details))/i.test(lower)) {
    return classification("payment-details", 0.97, "Explicit request for payment instructions");
  }

  if (/\b(?:human|person|agent|representative|collector|call me|talk to someone|speak to someone)\b/i.test(lower) ||
      /(?:baat\s*(?:karni|karo)|insaan|manushya|ಮನುಷ್ಯ|ಯಾರಾದರೂ\s*ಮಾತನಾಡಿ)/i.test(lower)) {
    return classification("human", 0.95, "Customer asked for a person or collector");
  }

  return classification("other", 0.35, "No supported intent was found; route to a human queue without inventing facts");
}

interface LintRule {
  category: string;
  pattern: RegExp;
  message: string;
}

const LINT_RULES: LintRule[] = [
  {
    category: "threat",
    pattern: /\b(?:threat|threaten|police|blacklist|publish|expose|seize|confiscate|report you|we will come to your home|take legal action)\b/i,
    message: "Threatening or coercive language is not allowed",
  },
  {
    category: "insult",
    pattern: /\b(?:idiot|stupid|shameless|dishonest|fraud|cheat|irresponsible|bad payer|defaulter)\b/i,
    message: "Insults and personal attacks are not allowed",
  },
  {
    category: "shaming",
    pattern: /\b(?:shame|shameless|embarrass|disgrace|everyone will know|your reputation|neighbours?|neighbors?|social media)\b/i,
    message: "Shaming or reputational pressure is not allowed",
  },
  {
    category: "third-party",
    pattern: /\b(?:your family|spouse|wife|husband|parents?|children|employer|boss|relatives?|friends?)\b/i,
    message: "Mentioning family or third parties is not allowed",
  },
  {
    category: "false-deadline",
    pattern: /\b(?:pay immediately|within\s+\d+\s*(?:hours?|days?)|today\s+or\s+else|last chance|final warning|pay now or|by midnight)\b/i,
    message: "False deadlines and artificial urgency are not allowed",
  },
  {
    category: "legal-action",
    pattern: /\b(?:legal action|court|lawsuit|sue you|criminal case|legal notice|advocate|lawyer)\b/i,
    message: "Legal-action language requires an approved legal notice template",
  },
];

export function lintTemplate(
  template: string | { body: string; approvedLegalNotice?: boolean },
  options: TemplateLintOptions = {},
): TemplateLintViolation[] {
  const body = typeof template === "string" ? template : template.body;
  const approvedLegalNotice = options.approvedLegalNotice ?? (typeof template === "string" ? false : template.approvedLegalNotice ?? false);
  if (typeof body !== "string" || body.trim() === "") return [];

  return LINT_RULES.filter((rule) => {
    if (rule.category === "legal-action" && approvedLegalNotice) return false;
    return rule.pattern.test(body);
  }).map((rule) => `${rule.category}: ${rule.message}`);
}

export const lintTemplateViolations = lintTemplate;
