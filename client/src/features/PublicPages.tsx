/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type FormEvent,
  type ReactNode,
} from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  ChevronDown,
  CircleHelp,
  Copy,
  FileText,
  HandCoins,
  Landmark,
  Link as LinkIcon,
  LockKeyhole,
  Mail,
  Menu,
  MessageCircle,
  Minus,
  MoveRight,
  Phone,
  Plus,
  Receipt,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
  Zap,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import "../styles/public.css";

import { APP_NAME } from "@/lib/baaki";
import { AgingStrip } from "@/components/ui/baaki";
import { motion } from "@/motion/tokens";
import { ProductVideo } from "./ProductVideo";
const DEMO_PASSWORD = "Demo@12345";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

type AuthMode = "login" | "signup" | "forgot" | "reset";

type DemoAccount = {
  email: string;
  label: string;
  org: string;
};

const demoAccounts: DemoAccount[] = [
  { email: "owner@kaveri.demo", label: "Owner", org: "Kaveri Agro" },
  {
    email: "manager@kaveri.demo",
    label: "Collections manager",
    org: "Kaveri Agro",
  },
  { email: "collector@kaveri.demo", label: "Collector", org: "Kaveri Agro" },
  { email: "accounts@kaveri.demo", label: "Accountant", org: "Kaveri Agro" },
  { email: "owner@nandi.demo", label: "Owner", org: "Nandi Packaging" },
  { email: "owner@brightline.demo", label: "Owner", org: "Brightline Studio" },
  { email: "admin@baaki.demo", label: "Platform admin", org: "Baaki" },
];

const formatRupees = (paise: number | null | undefined) =>
  `₹${((Number.isFinite(paise) ? Number(paise) : 0) / 100).toLocaleString(
    "en-IN",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }
  )}`;

const formatDate = (value: string | null | undefined) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getErrorMessage = (payload: unknown, fallback: string) => {
  if (typeof payload === "object" && payload !== null) {
    const value = payload as { error?: unknown; message?: unknown };
    if (
      typeof value.error === "object" &&
      value.error !== null &&
      "message" in value.error
    ) {
      const message = (value.error as { message?: unknown }).message;
      if (typeof message === "string") return message;
    }
    if (typeof value.error === "string") return value.error;
    if (typeof value.message === "string") return value.message;
  }
  return fallback;
};

async function postJson(url: string, body: Record<string, unknown>) {
  const response = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
    },
    body: JSON.stringify(body),
  });
  const payload: unknown = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(
      getErrorMessage(payload, "Something went wrong. Please try again.")
    );
  return payload;
}

function BrandMark({ inverse = false }: { inverse?: boolean }) {
  return (
    <span className={`public-brand ${inverse ? "public-brand--inverse" : ""}`}>
      <span className="public-brand__mark" aria-hidden="true">
        <span />
      </span>
      <span>{APP_NAME}</span>
    </span>
  );
}

function ArrowLink({ children, href }: { children: ReactNode; href: string }) {
  return (
    <Link className="public-arrow-link" to={href}>
      {children}
      <ArrowRight size={16} aria-hidden="true" />
    </Link>
  );
}

function InvoicePile() {
  return (
    <div className="public-invoice-stage" aria-label="A settled invoice stack">
      <div className="public-stage-grid" aria-hidden="true" />
      <div className="public-invoice-pile">
        <div className="public-invoice-sheet public-invoice-sheet--back public-invoice-sheet--age4">
          <span className="public-sheet-line public-sheet-line--short" />
          <span className="public-sheet-line" />
          <span className="public-sheet-amount">₹84,600</span>
        </div>
        <div className="public-invoice-sheet public-invoice-sheet--middle public-invoice-sheet--age2">
          <span className="public-sheet-kicker">Invoice 2241</span>
          <span className="public-sheet-line public-sheet-line--short" />
          <span className="public-sheet-line" />
          <span className="public-sheet-line public-sheet-line--tiny" />
          <span className="public-sheet-amount">₹1,26,000</span>
        </div>
        <div className="public-invoice-sheet public-invoice-sheet--front">
          <span className="public-sheet-kicker">Statement / Kaveri Agro</span>
          <div className="public-sheet-rule" />
          <span className="public-sheet-line public-sheet-line--short" />
          <span className="public-sheet-line" />
          <span className="public-sheet-line public-sheet-line--tiny" />
          <span className="public-sheet-amount">₹2,18,400</span>
          <span className="public-sheet-status">
            <Check size={12} /> Settled
          </span>
        </div>
        <div className="public-paid-stamp">
          <Check size={17} /> PAID
        </div>
      </div>
      <div className="public-stage-caption">
        <span className="public-caption-dot" /> Receivables, made calmer
      </div>
    </div>
  );
}

type InvoiceSceneComponent = ComponentType<{
  progress?: number;
  className?: string;
}>;

function canUseInvoiceScene() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean } }
  ).connection;
  if (connection?.saveData) return false;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (memory !== undefined && memory <= 4) return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function LandingInvoiceScene({ progress }: { progress: number }) {
  const [Scene, setScene] = useState<InvoiceSceneComponent | null>(null);
  const eligible = useMemo(canUseInvoiceScene, []);

  useEffect(() => {
    if (!eligible) return;
    let cancelled = false;
    let idleId: number | undefined;
    let timeoutId: ReturnType<typeof globalThis.setTimeout> | undefined;
    const load = () => {
      import("../three/InvoiceScene").then(({ InvoiceScene }) => {
        if (!cancelled) setScene(() => InvoiceScene);
      });
    };
    if ("requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(load, { timeout: 1600 });
    } else {
      timeoutId = globalThis.setTimeout(load, 120);
    }
    return () => {
      cancelled = true;
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, [eligible]);

  if (!eligible || !Scene) return <InvoicePile />;
  return <Scene progress={progress} />;
}

function ProductPreview() {
  const rows = [
    {
      name: "Shree Ganesh Agencies",
      initials: "SG",
      amount: "₹1,84,600",
      age: "42 days overdue",
      tone: "public-dot--old",
    },
    {
      name: "Nandi Hardware",
      initials: "NH",
      amount: "₹96,000",
      age: "Promise · 15 Dec",
      tone: "public-dot--warm",
    },
    {
      name: "Malnad Irrigation",
      initials: "MI",
      amount: "₹64,200",
      age: "Current",
      tone: "public-dot--neutral",
    },
  ];
  return (
    <div
      className="public-product-frame"
      aria-label="Baaki receivables dashboard preview"
    >
      <div className="public-product-topbar">
        <span className="public-product-title">
          <span className="public-mini-mark">b</span> Kaveri Agro Traders
        </span>
        <span className="public-product-avatar">AK</span>
      </div>
      <div className="public-product-body">
        <div className="public-product-sidebar">
          <span className="public-sidebar-active">
            <Receipt size={14} /> Dashboard
          </span>
          <span>
            <Banknote size={14} /> Receivables
          </span>
          <span>
            <UserRound size={14} /> Customers
          </span>
          <span>
            <MessageCircle size={14} /> Inbox
          </span>
          <span>
            <Landmark size={14} /> Payments
          </span>
        </div>
        <div className="public-product-main">
          <div className="public-product-heading">
            <div>
              <span className="public-eyebrow">Tuesday, 03 December</span>
              <h3>Good morning, Arun</h3>
            </div>
            <span className="public-demo-pill">Demo workspace</span>
          </div>
          <div className="public-product-kpis">
            <div>
              <span>Outstanding</span>
              <strong>₹40.2 L</strong>
              <small>↓ 8.4% this month</small>
            </div>
            <div>
              <span>Overdue now</span>
              <strong>₹18.6 L</strong>
              <small>Across 84 invoices</small>
            </div>
            <div>
              <span>Expected this week</span>
              <strong>₹6.8 L</strong>
              <small>12 promises active</small>
            </div>
          </div>
          <div className="public-aging">
            <div className="public-aging-head">
              <span>Receivables by age</span>
              <span>₹40.2 L total</span>
            </div>
            <div className="public-aging-bar">
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className="public-aging-legend">
              <span>
                <b className="public-legend-dot public-legend-dot--current" />
                Current · ₹21.6 L
              </span>
              <span>
                <b className="public-legend-dot public-legend-dot--1" />
                1–30 · ₹9.4 L
              </span>
              <span>
                <b className="public-legend-dot public-legend-dot--2" />
                31–60 · ₹5.1 L
              </span>
              <span>
                <b className="public-legend-dot public-legend-dot--3" />
                61+ · ₹4.1 L
              </span>
            </div>
          </div>
          <div className="public-product-table">
            <div className="public-table-head">
              <span>Needs a look</span>
              <span>Amount</span>
              <span>Age</span>
            </div>
            {rows.map(row => (
              <div className="public-table-row" key={row.name}>
                <span className="public-customer">
                  <b>{row.initials}</b>
                  {row.name}
                </span>
                <strong>{row.amount}</strong>
                <span>
                  <i className={`public-dot ${row.tone}`} />
                  {row.age}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const featureCards = [
  {
    icon: MessageCircle,
    title: "Follow up without friction",
    body: "One polite thread for each customer, across WhatsApp, email and SMS. Baaki knows when to pause, wait and ask again.",
  },
  {
    icon: HandCoins,
    title: "See what is actually due",
    body: "Invoices, part payments, promises and disputes in one clean ledger. No spreadsheet archaeology before a call.",
  },
  {
    icon: Zap,
    title: "Know what cash is coming",
    body: "A weekly view of expected collections, grounded in promises, payment history and the age of every invoice.",
  },
];

const faqs = [
  [
    "Does Baaki send payment links?",
    "No. Baaki never handles money. Customers see your bank and UPI details as copyable text, then tell you when they have paid. You verify it against your bank statement.",
  ],
  [
    "Will it message customers on Sundays?",
    "Never. Baaki respects your contact window, holidays, opt-outs and a weekly touch limit. It is designed to be persistent, not pushy.",
  ],
  [
    "Can I try it with real-looking data?",
    "Yes. The demo workspaces are seeded with realistic Indian SMB receivables so you can explore the dashboard, portal and reconciliation flow before connecting anything.",
  ],
  [
    "Which accounting software does it connect to?",
    "The first version supports a careful import path and simulated connectors for Tally, Zoho Books, QuickBooks and Busy. Your data stays yours and every sync is reviewable.",
  ],
];

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sceneProgress, setSceneProgress] = useState(0);
  const landingRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const heading = heroRef.current?.querySelector("h1");
        const split = heading ? SplitText.create(heading, { type: "lines" }) : null;
        if (split) {
          gsap.from(split.lines, {
            opacity: 0,
            y: motion.distance,
            duration: motion.dur.hero,
            ease: motion.ease.enter,
            stagger: motion.stagger,
          });
        }
        const trigger = heroRef.current
          ? ScrollTrigger.create({
              trigger: heroRef.current,
              start: "top top",
              end: "+=620",
              scrub: true,
              onUpdate: self => setSceneProgress(self.progress),
            })
          : null;
        const lenis = new Lenis({ smoothWheel: true });
        const raf = (time: number) => lenis.raf(time * 1000);
        gsap.ticker.add(raf);
        return () => {
          trigger?.kill();
          split?.revert();
          gsap.ticker.remove(raf);
          lenis.destroy();
          setSceneProgress(0);
        };
      });
      return () => mm.revert();
    },
    { scope: landingRef }
  );

  return (
    <div ref={landingRef} className="public-page public-landing">
      <header className="public-nav public-container">
        <Link to="/welcome" aria-label="Baaki home">
          <BrandMark />
        </Link>
        <nav className="public-nav__links" aria-label="Main navigation">
          <a href="#product">Product</a>
          <a href="#fair">Fair collection</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="public-nav__actions">
          <Link className="public-text-link public-nav-login" to="/login">
            Sign in
          </Link>
          <Link className="public-button public-button--small" to="/login">
            See the demo <ArrowRight size={15} />
          </Link>
        </div>
        <button
          className="public-icon-button public-mobile-menu"
          type="button"
          aria-label="Open navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(v => !v)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      {menuOpen && (
        <nav className="public-mobile-nav">
          <a href="#product" onClick={() => setMenuOpen(false)}>
            Product
          </a>
          <a href="#fair" onClick={() => setMenuOpen(false)}>
            Fair collection
          </a>
          <a href="#faq" onClick={() => setMenuOpen(false)}>
            FAQ
          </a>
          <Link to="/login">Sign in</Link>
        </nav>
      )}
      <main>
        <section ref={heroRef} className="public-hero public-container">
          <div className="public-hero__copy">
            <span className="public-eyebrow public-eyebrow--accent">
              <span className="public-eyebrow-rule" /> Receivables follow-up for
              Indian SMBs
            </span>
            <h1>
              Get paid on time,
              <br />
              <em>without the awkward calls.</em>
            </h1>
            <p className="public-hero__lede">
              Baaki follows up on overdue invoices with a little more patience
              and a lot less guesswork — so you can keep your customer
              relationships and your cash flow moving.
            </p>
            <div className="public-hero__actions">
              <Link className="public-button" to="/login">
                Try the demo <ArrowRight size={17} />
              </Link>
              <a className="public-watch-link" href="#product-video">
                <span className="public-play">
                  <ArrowRight size={13} />
                </span>{" "}
                See how it works
              </a>
            </div>
            <p className="public-hero__note">
              <ShieldCheck size={15} /> No payment handling. No threats. Just a
              better follow-up loop.
            </p>
          </div>
          <LandingInvoiceScene progress={sceneProgress} />
        </section>

        <ProductVideo />

        <section className="public-proof-band">
          <div className="public-container public-proof-row">
            <span>Built for the accounts desk</span>
            <span>Small teams, serious receivables</span>
            <span>English · Kannada · Hinglish</span>
            <span>Bank and UPI details, never payment links</span>
          </div>
        </section>

        <section
          className="public-section public-section--product public-container"
          id="product"
        >
          <div className="public-section-intro">
            <span className="public-eyebrow">A clearer desk every morning</span>
            <h2>
              Everything you need to move
              <br />
              <em>due</em> to <em>paid</em>.
            </h2>
            <p>
              Baaki brings the context around a receivable into one calm place.
              Start with the number. Then decide what deserves your attention.
            </p>
          </div>
          <ProductPreview />
          <div className="public-product-callout">
            <div>
              <span className="public-eyebrow public-eyebrow--accent">
                A workspace that tells the truth
              </span>
              <h3>
                Money and dates,
                <br />
                not noise and nudges.
              </h3>
            </div>
            <ArrowLink href="/login">Explore the demo dashboard</ArrowLink>
          </div>
        </section>

        <section className="public-section public-section--features public-container">
          <div className="public-section-heading">
            <div>
              <span className="public-eyebrow">The useful parts</span>
              <h2>Less chasing. More knowing.</h2>
            </div>
            <p>
              Designed for distributors, wholesalers, manufacturers and agencies
              where every delayed invoice has a cost.
            </p>
          </div>
          <div className="public-feature-grid">
            {featureCards.map(({ icon: Icon, title, body }) => (
              <article className="public-feature-card" key={title}>
                <span className="public-feature-icon">
                  <Icon size={20} />
                </span>
                <h3>{title}</h3>
                <p>{body}</p>
                <ArrowLink href="/login">See it in Baaki</ArrowLink>
              </article>
            ))}
          </div>
        </section>

        <section className="public-section public-section--fair" id="fair">
          <div className="public-container public-fair-layout">
            <div>
              <span className="public-eyebrow public-eyebrow--accent">
                A better standard for follow-up
              </span>
              <h2>
                Firm on the facts.
                <br />
                <em>Fair with people.</em>
              </h2>
              <p>
                Collection works better when it does not feel like a threat.
                Baaki skips holidays, honours opt-outs, stays inside your
                contact window and puts a human in the loop when context
                matters.
              </p>
              <Link
                className="public-text-link public-text-link--underline"
                to="/login"
              >
                See the collection rules <ArrowRight size={15} />
              </Link>
            </div>
            <div className="public-fair-list">
              <div>
                <span className="public-fair-number">
                  <MessageCircle size={18} />
                </span>
                <div>
                  <h3>One thread per customer</h3>
                  <p>
                    All open invoices, one clear statement. No noisy bursts of
                    reminders.
                  </p>
                </div>
              </div>
              <div>
                <span className="public-fair-number">
                  <HandCoins size={18} />
                </span>
                <div>
                  <h3>Promises change the plan</h3>
                  <p>
                    When a customer gives a date, reminders pause. When payment
                    arrives, they stop.
                  </p>
                </div>
              </div>
              <div>
                <span className="public-fair-number">
                  <ShieldCheck size={18} />
                </span>
                <div>
                  <h3>Context over escalation</h3>
                  <p>
                    Disputes, short supplies and rate differences become visible
                    before they become bigger.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="public-section public-section--steps public-container">
          <div className="public-section-intro public-section-intro--center">
            <span className="public-eyebrow">A small shift in the loop</span>
            <h2>From due to done, thoughtfully.</h2>
          </div>
          <div className="public-steps">
            <div>
              <FileText size={18} />
              <span className="public-step-line" />
              <h3>Sync your ledger</h3>
              <p>
                Import invoices and payment history, or start with a seeded demo
                workspace.
              </p>
            </div>
            <div>
              <MessageCircle size={18} />
              <span className="public-step-line" />
              <h3>Let Baaki follow up</h3>
              <p>
                Polite, timed messages with the right invoice context and a
                portal link.
              </p>
            </div>
            <div>
              <Landmark size={18} />
              <span className="public-step-line" />
              <h3>See cash take shape</h3>
              <p>
                Promises, claims and verified payments turn into a view you can
                act on.
              </p>
            </div>
          </div>
        </section>

        <section
          className="public-section public-section--faq public-container"
          id="faq"
        >
          <div className="public-section-heading">
            <div>
              <span className="public-eyebrow">Questions, answered</span>
              <h2>
                No fine print hiding
                <br />
                behind the button.
              </h2>
            </div>
            <p>
              Baaki is built around a simple promise: make follow-up more
              consistent without making it more aggressive.
            </p>
          </div>
          <div className="public-faq-list">
            {faqs.map(([question, answer], index) => (
              <div
                className={`public-faq-item ${openFaq === index ? "is-open" : ""}`}
                key={question}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                  aria-expanded={openFaq === index}
                >
                  <span>{question}</span>
                  {openFaq === index ? <Minus size={18} /> : <Plus size={18} />}
                </button>
                {openFaq === index && <p>{answer}</p>}
              </div>
            ))}
          </div>
        </section>

        <section className="public-cta">
          <div className="public-container public-cta__inner">
            <span className="public-eyebrow public-eyebrow--light">
              Your next payment is already in the ledger
            </span>
            <h2>
              Make the follow-up
              <br />
              <em>the easy part.</em>
            </h2>
            <p>Explore a seeded workspace in under a minute.</p>
            <Link className="public-button public-button--light" to="/login">
              Open the demo <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      </main>
      <footer className="public-footer public-container">
        <Link to="/welcome">
          <BrandMark />
        </Link>
        <span>Receivables follow-up, with a little more humanity.</span>
        <div>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/login">Sign in</Link>
        </div>
      </footer>
    </div>
  );
}

export interface AuthPageProps {
  mode?: AuthMode;
  onLogin?: () => void;
}

export function AuthPage({ mode = "login", onLogin }: AuthPageProps) {
  const navigate = useNavigate();
  const params = useParams();
  const [resetLink, setResetLink] = useState("");
  const [email, setEmail] = useState("owner@kaveri.demo");
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const isSignup = mode === "signup";
  const isForgot = mode === "forgot";
  const isReset = mode === "reset";
  const title = isSignup
    ? "A calmer accounts desk starts here."
    : isForgot
      ? "Let’s get you back in."
      : isReset
        ? "Choose a new password."
        : "Welcome back to the desk.";
  const description = isSignup
    ? "Set up your workspace and start with a ledger you can trust."
    : isForgot
      ? "Enter your work email and we’ll send a reset link if the account exists."
      : isReset
        ? "Use a password you will remember, but nobody can guess."
        : "Your receivables, promises and next best actions in one place.";
  const submitLabel = isSignup
    ? "Create workspace"
    : isForgot
      ? "Send reset link"
      : isReset
        ? "Save new password"
        : "Sign in";

  const chooseDemo = (demo: DemoAccount) => {
    setEmail(demo.email);
    setPassword(DEMO_PASSWORD);
    setError("");
    setNotice(`${demo.label} access selected for ${demo.org}.`);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      if (mode === "login") {
        await postJson("/api/v1/auth/login", { email, password });
        window.dispatchEvent(new Event("baaki-auth"));
        onLogin?.();
        navigate("/app");
      } else if (mode === "signup") {
        await postJson("/api/v1/auth/signup", {
          name,
          email,
          password,
          businessName,
        });
        window.dispatchEvent(new Event("baaki-auth"));
        onLogin?.();
        navigate("/app/onboarding");
      } else if (mode === "forgot") {
        const result = (await postJson("/api/v1/auth/forgot-password", {
          email,
        })) as { demoLink?: string };
        setResetLink(result.demoLink || "");
        setNotice(
          "If that email is in Baaki, a reset link is available in the simulated outbox."
        );
      } else {
        const token =
          params.token ||
          new URLSearchParams(window.location.search).get("token") ||
          "";
        await postJson("/api/v1/auth/reset-password", { token, password });
        setNotice("Your password is updated. You can sign in now.");
        navigate("/login");
      }
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="public-auth-page">
      <header className="public-auth-nav public-container">
        <Link to="/welcome">
          <BrandMark />
        </Link>
        <Link className="public-back-link" to="/welcome">
          <ArrowLeft size={15} /> Back to home
        </Link>
      </header>
      <main className="public-auth-layout public-container">
        <section className="public-auth-form-wrap">
          <div className="public-auth-form-heading">
            <span className="public-eyebrow public-eyebrow--accent">
              {isSignup ? "Start with a workspace" : "The accounts desk"}
            </span>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          <form className="public-form" onSubmit={handleSubmit} noValidate>
            {isSignup && (
              <>
                <label htmlFor="auth-name">
                  Your name
                  <input
                    id="auth-name"
                    name="name"
                    autoComplete="name"
                    value={name}
                    onChange={event => setName(event.target.value)}
                    required
                    placeholder="Arun Kumar"
                  />
                </label>
                <label htmlFor="auth-business">
                  Business name
                  <input
                    id="auth-business"
                    name="businessName"
                    autoComplete="organization"
                    value={businessName}
                    onChange={event => setBusinessName(event.target.value)}
                    required
                    placeholder="Kaveri Agro Traders"
                  />
                </label>
              </>
            )}
            <label htmlFor="auth-email">
              Work email
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={event => setEmail(event.target.value)}
                required
                placeholder="you@business.com"
              />
            </label>
            {!isForgot && (
              <label htmlFor="auth-password">
                {isReset ? "New password" : "Password"}
                <input
                  id="auth-password"
                  name="password"
                  type="password"
                  autoComplete={isReset ? "new-password" : "current-password"}
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  required
                  minLength={8}
                  placeholder="At least 8 characters"
                />
              </label>
            )}
            {error && (
              <div
                className="public-form-message public-form-message--error"
                role="alert"
              >
                <X size={15} /> {error}
              </div>
            )}
            {notice && (
              <div
                className="public-form-message public-form-message--success"
                role="status"
              >
                <Check size={15} /> {notice}
              </div>
            )}
            {resetLink && (
              <Link className="public-text-link" to={resetLink}>
                Demo mode: this link would be emailed. Reset password →
              </Link>
            )}
            <button
              className="public-button public-button--full"
              type="submit"
              disabled={submitting}
            >
              {submitting ? "Working…" : submitLabel}
              <ArrowRight size={17} />
            </button>
          </form>
          {mode === "login" && (
            <div className="public-auth-support">
              <Link to="/forgot-password">Forgot your password?</Link>
            </div>
          )}
          {!isSignup && !isForgot && !isReset && (
            <div className="public-auth-switch">
              New to Baaki? <Link to="/signup">Create a workspace</Link>
            </div>
          )}
          {isSignup && (
            <div className="public-auth-switch">
              Already have a workspace? <Link to="/login">Sign in</Link>
            </div>
          )}
          {mode === "forgot" && (
            <div className="public-auth-switch">
              <Link to="/login">Back to sign in</Link>
            </div>
          )}
          {mode === "login" && (
            <div className="public-demo">
              <div className="public-demo__heading">
                <span>
                  <Sparkles size={15} /> Try a demo account
                </span>
                <small>Pre-filled with realistic receivables</small>
              </div>
              <div className="public-demo__chips">
                {demoAccounts.map(demo => (
                  <button
                    type="button"
                    key={demo.email}
                    onClick={() => chooseDemo(demo)}
                    className={email === demo.email ? "is-selected" : ""}
                  >
                    <b>{demo.label}</b>
                    <span>{demo.org}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
        <aside className="public-auth-aside">
          <div className="public-auth-quote">
            <span className="public-quote-mark">“</span>
            <blockquote>
              Collections should feel like a clear next step, not a daily
              negotiation.
            </blockquote>
            <span className="public-quote-byline">
              Baaki · for the people who keep businesses moving
            </span>
          </div>
          <InvoicePile />
          <div className="public-auth-aside-footer">
            <LockKeyhole size={14} /> Your data stays private to your workspace
          </div>
        </aside>
      </main>
    </div>
  );
}

type PortalInvoice = {
  id: string;
  number: string;
  total: number;
  outstanding: number;
  dueDate: string;
  status: string;
  pdfUrl?: string;
};
type PortalModel = {
  customer: { name: string; city?: string; outstanding: number };
  invoices: PortalInvoice[];
  paymentDetails: {
    accountName?: string;
    bank?: string;
    accountNumber?: string;
    ifsc?: string;
    upiId?: string;
  };
};

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}
function asPaise(value: unknown) {
  return typeof value === "number" ? value : Number(value ?? 0) || 0;
}
function normalizePortalResponse(raw: unknown): PortalModel {
  const source = asRecord(raw);
  const nested = asRecord(source.workspace);
  const data = Object.keys(nested).length ? nested : source;
  const directCustomer = asRecord(data.customer);
  const customers = Array.isArray(data.customers) ? data.customers : [];
  const customer = Object.keys(directCustomer).length
    ? directCustomer
    : asRecord(customers[0]);
  const rawInvoices = Array.isArray(data.invoices) ? data.invoices : [];
  const invoices = rawInvoices.map((item, index) => {
    const invoice = asRecord(item);
    return {
      id: String(invoice.id ?? invoice._id ?? `invoice-${index}`),
      number: String(
        invoice.number ?? invoice.invoiceNumber ?? `Invoice ${index + 1}`
      ),
      total: asPaise(
        invoice.total ?? invoice.amountTotal ?? invoice.amount_total
      ),
      outstanding: asPaise(
        invoice.outstanding ??
          invoice.amountOutstanding ??
          invoice.amount_outstanding
      ),
      dueDate: String(invoice.dueDate ?? invoice.due_date ?? ""),
      status: String(invoice.status ?? "Open"),
      pdfUrl:
        typeof invoice.pdfUrl === "string"
          ? invoice.pdfUrl
          : typeof invoice.pdfPath === "string"
            ? invoice.pdfPath
            : typeof invoice.pdf_url === "string"
              ? invoice.pdf_url
              : undefined,
    };
  });
  const payment = asRecord(data.paymentDetails ?? data.payment_details);
  return {
    customer: {
      name: String(customer.name ?? "Customer"),
      city: typeof customer.city === "string" ? customer.city : undefined,
      outstanding: asPaise(
        customer.outstanding ??
          customer.amountOutstanding ??
          customer.amount_outstanding ??
          invoices.reduce((total, invoice) => total + invoice.outstanding, 0)
      ),
    },
    invoices,
    paymentDetails: {
      accountName:
        typeof payment.accountName === "string"
          ? payment.accountName
          : typeof payment.account_name === "string"
            ? payment.account_name
            : undefined,
      bank: typeof payment.bank === "string" ? payment.bank : undefined,
      accountNumber:
        typeof payment.accountNumber === "string"
          ? payment.accountNumber
          : typeof payment.account_number === "string"
            ? payment.account_number
            : undefined,
      ifsc: typeof payment.ifsc === "string" ? payment.ifsc : undefined,
      upiId:
        typeof payment.upiId === "string"
          ? payment.upiId
          : typeof payment.upi_id === "string"
            ? payment.upi_id
            : undefined,
    },
  };
}

export function PortalPage() {
  const { token = "" } = useParams<{ token: string }>();
  const [portal, setPortal] = useState<PortalModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [action, setAction] = useState<"claim" | "promise" | "dispute" | null>(
    null
  );
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [utr, setUtr] = useState("");
  const [reason, setReason] = useState("");
  const [invoiceId, setInvoiceId] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/v1/portal/${encodeURIComponent(token)}`, {
      credentials: "include",
    })
      .then(async response => {
        const payload: unknown = await response.json().catch(() => ({}));
        if (!response.ok)
          throw new Error(
            getErrorMessage(payload, "This portal link is unavailable.")
          );
        return payload;
      })
      .then(payload => {
        if (active) {
          setPortal(normalizePortalResponse(payload));
          setError("");
        }
      })
      .catch(requestError => {
        if (active)
          setError(
            requestError instanceof Error
              ? requestError.message
              : "This portal link is unavailable."
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);
  const invoiceTotal = useMemo(
    () =>
      portal?.invoices.reduce(
        (total, invoice) => total + invoice.outstanding,
        0
      ) ?? 0,
    [portal]
  );
  const copyPayment = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setCopied("Copy unavailable");
    }
  };
  const submitAction = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!action) return;
    setSubmitting(true);
    setMessage("");
    try {
      await postJson(`/api/v1/portal/${encodeURIComponent(token)}/actions`, {
        type: action,
        amount: amount ? Math.round(Number(amount) * 100) : undefined,
        date: date || undefined,
        utr: utr || undefined,
        reason: reason || undefined,
        invoiceId: invoiceId || undefined,
      });
      setMessage(
        action === "claim"
          ? "Thanks — your payment claim is with the accounts team."
          : action === "promise"
            ? "Your promise is recorded. Follow-ups will pause until that date."
            : "Your dispute is recorded. The invoice is paused while it is reviewed."
      );
      setAction(null);
      setAmount("");
      setDate("");
      setUtr("");
      setReason("");
      setInvoiceId("");
    } catch (submissionError) {
      setMessage(
        submissionError instanceof Error
          ? submissionError.message
          : "We could not record that yet."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading)
    return (
      <div className="public-portal-page">
        <div className="public-portal-loading">
          <div className="public-loading-mark">b</div>
          <p>Opening your statement…</p>
        </div>
      </div>
    );
  if (error || !portal)
    return (
      <div className="public-portal-page">
        <div className="public-portal-error">
          <BrandMark />
          <div className="public-portal-error-card">
            <span className="public-feature-icon">
              <LinkIcon size={20} />
            </span>
            <h1>That portal link needs a check.</h1>
            <p>
              {error ||
                "We could not find the statement attached to this link."}
            </p>
            <Link className="public-button" to="/welcome">
              Go to Baaki <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </div>
    );
  const paymentValues = [
    portal.paymentDetails.accountName,
    portal.paymentDetails.bank,
    portal.paymentDetails.accountNumber,
    portal.paymentDetails.ifsc,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="public-portal-page">
      <header className="public-portal-nav public-container">
        <Link to="/welcome">
          <BrandMark />
        </Link>
        <span className="public-portal-secure">
          <LockKeyhole size={14} /> Secure customer portal
        </span>
      </header>
      <main className="public-portal-main public-container">
        <section className="public-portal-statement public-receipt-edge">
          <div className="public-portal-statement-head">
            <div>
              <span className="public-eyebrow public-eyebrow--accent">
                Statement for
              </span>
              <h1>{portal.customer.name}</h1>
              <p>
                {portal.customer.city ? `${portal.customer.city} · ` : ""}
                Updated from the latest account records
              </p>
            </div>
            <div className="public-portal-balance">
              <span>Outstanding</span>
              <strong>
                {formatRupees(portal.customer.outstanding || invoiceTotal)}
              </strong>
              <small>
                {portal.invoices.length} open{" "}
                {portal.invoices.length === 1 ? "invoice" : "invoices"}
              </small>
            </div>
          </div>
          <div className="public-portal-aging">
            <AgingStrip
              showHeading={false}
              invoices={portal.invoices.map(i => ({
                ...i,
                customerId: "portal",
                bucket: "",
              }))}
            />
          </div>
          <div className="public-portal-table-wrap">
            <table className="public-portal-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Due date</th>
                  <th>Status</th>
                  <th>Outstanding</th>
                  <th aria-label="Download" />
                </tr>
              </thead>
              <tbody>
                {portal.invoices.map(invoice => (
                  <tr key={invoice.id}>
                    <td>
                      <strong>{invoice.number}</strong>
                    </td>
                    <td>{formatDate(invoice.dueDate)}</td>
                    <td>
                      <span className="public-status-pill">
                        <span />
                        {invoice.status}
                      </span>
                    </td>
                    <td>{formatRupees(invoice.outstanding)}</td>
                    <td>
                      <a
                        className="public-pdf-link"
                        href={
                          invoice.pdfUrl ||
                          `/api/v1/portal/${encodeURIComponent(token)}/invoices/${encodeURIComponent(invoice.id)}/pdf`
                        }
                        target="_blank"
                        rel="noreferrer"
                      >
                        <FileText size={15} /> PDF
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="public-portal-actions">
          <div className="public-section-heading">
            <div>
              <span className="public-eyebrow">A simple next step</span>
              <h2>How can we help close this?</h2>
            </div>
            <p>
              Tell the accounts team what is true today. There are no payment
              buttons here — only your bank or UPI details below.
            </p>
          </div>
          <div className="public-portal-action-grid">
            <button type="button" onClick={() => setAction("claim")}>
              <span className="public-action-icon public-action-icon--paid">
                <Check size={19} />
              </span>
              <span>
                <strong>I've paid</strong>
                <small>Share the date and UTR</small>
              </span>
              <ArrowRight size={16} />
            </button>
            <button type="button" onClick={() => setAction("promise")}>
              <span className="public-action-icon">
                <HandCoins size={19} />
              </span>
              <span>
                <strong>Promise to pay</strong>
                <small>Give the accounts team a date</small>
              </span>
              <ArrowRight size={16} />
            </button>
            <button type="button" onClick={() => setAction("dispute")}>
              <span className="public-action-icon">
                <CircleHelp size={19} />
              </span>
              <span>
                <strong>Raise a dispute</strong>
                <small>Something needs looking at</small>
              </span>
              <ArrowRight size={16} />
            </button>
          </div>
          {message && (
            <div
              className={`public-form-message ${message.startsWith("We could") ? "public-form-message--error" : "public-form-message--success"}`}
              role="status"
            >
              <Check size={15} /> {message}
            </div>
          )}
          {action && (
            <form className="public-action-form" onSubmit={submitAction}>
              <div className="public-action-form-head">
                <div>
                  <span className="public-eyebrow public-eyebrow--accent">
                    {action === "claim"
                      ? "Payment claim"
                      : action === "promise"
                        ? "Promise to pay"
                        : "Invoice dispute"}
                  </span>
                  <h3>
                    {action === "claim"
                      ? "Help us match your payment."
                      : action === "promise"
                        ? "What date should we plan around?"
                        : "What should the accounts team review?"}
                  </h3>
                </div>
                <button
                  type="button"
                  className="public-icon-button"
                  aria-label="Close"
                  onClick={() => setAction(null)}
                >
                  <X size={18} />
                </button>
              </div>
              {action !== "dispute" && (
                <label htmlFor="portal-amount">
                  Amount in rupees
                  <input
                    id="portal-amount"
                    type="number"
                    min="0"
                    step="0.01"
                    value={amount}
                    onChange={event => setAmount(event.target.value)}
                    placeholder={String(
                      (portal.customer.outstanding / 100).toFixed(2)
                    )}
                    required
                  />
                </label>
              )}
              {action !== "claim" && (
                <label htmlFor="portal-date">
                  {action === "promise" ? "Promise date" : "Invoice to review"}
                  {action === "promise" ? (
                    <input
                      id="portal-date"
                      type="date"
                      value={date}
                      onChange={event => setDate(event.target.value)}
                      required
                    />
                  ) : (
                    <select
                      id="portal-date"
                      value={invoiceId}
                      onChange={event => setInvoiceId(event.target.value)}
                      required
                    >
                      <option value="">Select an invoice</option>
                      {portal.invoices.map(invoice => (
                        <option value={invoice.id} key={invoice.id}>
                          {invoice.number} · {formatRupees(invoice.outstanding)}
                        </option>
                      ))}
                    </select>
                  )}
                </label>
              )}
              {action === "claim" && (
                <>
                  <label htmlFor="portal-paid-date">
                    Paid on
                    <input
                      id="portal-paid-date"
                      type="date"
                      value={date}
                      onChange={event => setDate(event.target.value)}
                      required
                    />
                  </label>
                  <label htmlFor="portal-utr">
                    UTR or bank reference
                    <input
                      id="portal-utr"
                      value={utr}
                      onChange={event => setUtr(event.target.value)}
                      placeholder="e.g. 412345678901"
                      required
                    />
                  </label>
                </>
              )}
              {action === "dispute" && (
                <label htmlFor="portal-reason">
                  What is the issue?
                  <textarea
                    id="portal-reason"
                    value={reason}
                    onChange={event => setReason(event.target.value)}
                    placeholder="Rate difference, short supply, invoice copy…"
                    required
                  />
                </label>
              )}
              <button
                className="public-button"
                type="submit"
                disabled={submitting}
              >
                {submitting ? "Recording…" : "Send to accounts"}
                <ArrowRight size={16} />
              </button>
            </form>
          )}
        </section>
        <section className="public-portal-payment">
          <div>
            <span className="public-eyebrow public-eyebrow--accent">
              Payment details
            </span>
            <h2>Pay your usual way.</h2>
            <p>
              Use your bank or UPI app directly. Baaki does not process payments
              or ask for card details.
            </p>
          </div>
          <div className="public-payment-card">
            {paymentValues && (
              <div className="public-payment-line">
                <span>
                  <Landmark size={16} /> Bank transfer
                </span>
                <strong>{paymentValues}</strong>
                <button
                  type="button"
                  onClick={() => copyPayment(paymentValues, "bank")}
                  aria-label="Copy bank details"
                >
                  {copied === "bank" ? <Check size={16} /> : <Copy size={16} />}
                </button>
              </div>
            )}
            {portal.paymentDetails.upiId && (
              <div className="public-payment-line">
                <span>
                  <Phone size={16} /> UPI ID
                </span>
                <strong>{portal.paymentDetails.upiId}</strong>
                <button
                  type="button"
                  onClick={() =>
                    copyPayment(portal.paymentDetails.upiId ?? "", "upi")
                  }
                  aria-label="Copy UPI ID"
                >
                  {copied === "upi" ? <Check size={16} /> : <Copy size={16} />}
                </button>
              </div>
            )}{" "}
            {!paymentValues && !portal.paymentDetails.upiId && (
              <p>
                Payment details will appear here once the business adds them.
              </p>
            )}
          </div>
        </section>
      </main>
      <footer className="public-portal-footer public-container">
        <span>This page shows only your account.</span>
        <span>
          Contact your usual accounts contact. <b>Powered by {APP_NAME}</b>
        </span>
      </footer>
    </div>
  );
}

export function LegalPage({
  kind = "privacy",
}: {
  kind?: "privacy" | "terms";
}) {
  const isPrivacy = kind === "privacy";
  return (
    <div className="public-page public-legal">
      <header className="public-nav public-container">
        <Link to="/welcome">
          <BrandMark />
        </Link>
        <Link className="public-back-link" to="/welcome">
          <ArrowLeft size={15} /> Back to home
        </Link>
      </header>
      <main className="public-legal-main public-container">
        <span className="public-eyebrow public-eyebrow--accent">
          {isPrivacy ? "Privacy" : "Terms"}
        </span>
        <h1>
          {isPrivacy
            ? "Your ledger stays yours."
            : "Clear terms for a clear product."}
        </h1>
        <p className="public-legal-lede">
          {isPrivacy
            ? "Baaki is built for business data that deserves care. This short overview explains the shape of our approach."
            : "Baaki helps teams follow up on receivables. It does not process payments, offer credit or replace your judgement."}
        </p>
        <div className="public-legal-copy">
          <h2>{isPrivacy ? "What we keep" : "Using Baaki"}</h2>
          <p>
            {isPrivacy
              ? "Workspace data is scoped to your organisation. Customer portal links expose only the invoices and payment details intended for that customer. Demo accounts use fictional data and .demo email addresses."
              : "You are responsible for the accuracy of invoices, customer contacts, payment details and collection policies you add. Use Baaki respectfully and within the laws and agreements that apply to your business."}
          </p>
          <h2>{isPrivacy ? "What we do not do" : "What Baaki is not"}</h2>
          <p>
            {isPrivacy
              ? "Baaki does not ask customers for card credentials, UPI PINs or banking passwords. It never sends a payment link. Claims and promises are recorded for your team to verify against the bank statement."
              : "Baaki is not a payment gateway, a lender, a legal service or an accounting system of record. Simulated connectors and demo workspaces are clearly labelled."}
          </p>
          <h2>{isPrivacy ? "Questions" : "Changes"}</h2>
          <p>
            {isPrivacy
              ? "For an access, correction or deletion request, contact the workspace owner or the accounts contact who shared your portal link."
              : "We will keep product changes visible and update this page when these terms materially change."}
          </p>
        </div>
      </main>
    </div>
  );
}
