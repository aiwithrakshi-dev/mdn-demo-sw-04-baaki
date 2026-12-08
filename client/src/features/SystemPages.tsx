/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Check,
  ShieldCheck,
  Landmark,
  Clock,
  Users,
  Mail,
  RefreshCw,
  ArrowRight,
  Palette,
  Sun,
  Moon,
  Copy,
  Download,
  Settings,
  Building2,
  FileText,
  CheckCheck,
  ArrowUpRight,
  Database,
  Activity,
  Server,
  Lock,
  Plus,
} from "lucide-react";
import { useWorkspace } from "@/app/WorkspaceContext";
import { APP_NAME, api, money, downloadCSV } from "@/lib/baaki";
import {
  Button,
  Panel,
  Tabs,
  Badge,
  StatusPill,
  RiskMeter,
  AgingStrip,
  Modal,
  EmptyState,
} from "@/components/ui/baaki";
import { Reveal, Stamp } from "@/motion";
export function SettingsPage() {
  const { data, user, act, busy } = useWorkspace();
  const loc = useLocation();
  const sub = loc.pathname.split("/").at(-1);
  const [tab, setTab] = useState(
    sub === "data" ? "Data" : sub === "account" ? "Account" : "Business"
  );
  const [reset, setReset] = useState(false);
  const settings = (data.settings || {}) as Record<string, unknown>;
  const paymentDetails = (settings.paymentDetails || {}) as Record<
    string,
    string
  >;
  const team = (Array.isArray(data.team) ? data.team : user ? [user] : []) as {
    name: string;
    email: string;
    role: string;
  }[];
  const [business, setBusiness] = useState(data.org.name);
  const [city, setCity] = useState(data.org.city);
  const [invite, setInvite] = useState("");
  const [windowStart, setWindowStart] = useState(
    String(settings.contactWindowStart || "09:00")
  );
  const [windowEnd, setWindowEnd] = useState(
    String(settings.contactWindowEnd || "19:00")
  );
  const [limit, setLimit] = useState(String(settings.maxTouchesPerWeek || 3));
  const [tone, setTone] = useState(String(settings.tone || "Warm"));
  const canEdit = !user || user.role === "Owner";
  return (
    <Reveal>
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR BUSINESS. YOUR WAY.</div>
          <h1>Workspace settings</h1>
          <p>A few thoughtful defaults make every follow-up feel right.</p>
        </div>
        <Badge>
          <ShieldCheck size={12} />
          Private to your workspace
        </Badge>
      </div>
      <Tabs
        items={[
          "Business",
          "Payment details",
          "Contact rules",
          "Connectors",
          "Team",
          "Account",
          "Data",
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "Business" ? (
        <Panel
          title="Business details"
          description="Shown on statements and customer portal pages."
        >
          <form
            className="settings-form"
            onSubmit={e => {
              e.preventDefault();
              act("save-settings", {
                settings: {
                  ...Object.fromEntries(new FormData(e.currentTarget)),
                  businessName: business,
                  city,
                },
              });
            }}
          >
            <label>
              Business name
              <input
                value={business}
                onChange={e => setBusiness(e.target.value)}
                required
              />
            </label>
            <div className="form-row">
              <label>
                City
                <input
                  value={city}
                  onChange={e => setCity(e.target.value)}
                  required
                />
              </label>
              <label>
                Timezone
                <select>
                  <option>Asia/Kolkata (IST)</option>
                </select>
              </label>
            </div>
            <label>
              Legal name
              <input
                name="legalName"
                defaultValue={String(settings.legalName || data.org.name)}
              />
            </label>
            <label>
              GSTIN
              <input
                name="gstin"
                defaultValue={String(settings.gstin || "")}
                placeholder="Add your business GSTIN"
              />
            </label>
            <div className="form-actions">
              <Button
                variant="primary"
                type="submit"
                loading={busy}
                disabled={!canEdit}
              >
                Save business details
              </Button>
            </div>
          </form>
        </Panel>
      ) : tab === "Payment details" ? (
        <Panel
          title="How your customers pay you"
          description="These details are shown as copyable text. Baaki never moves money."
        >
          <form
            className="settings-form"
            onSubmit={e => {
              e.preventDefault();
              const values = Object.fromEntries(new FormData(e.currentTarget));
              act("save-settings", { settings: { paymentDetails: values } });
            }}
          >
            <label>
              Account holder name
              <input
                name="accountName"
                defaultValue={paymentDetails.accountName || data.org.name}
                required
              />
            </label>
            <div className="form-row">
              <label>
                Bank
                <input
                  name="bank"
                  defaultValue={paymentDetails.bank || "Demo Bank · fictional"}
                  required
                />
              </label>
              <label>
                Account number
                <input
                  name="accountNumber"
                  defaultValue={paymentDetails.accountNumber || "000000001234"}
                  required
                />
              </label>
            </div>
            <div className="form-row">
              <label>
                IFSC
                <input
                  name="ifsc"
                  defaultValue={paymentDetails.ifsc || "DEMO0001234"}
                />
              </label>
              <label>
                UPI ID
                <input name="upiId" defaultValue={paymentDetails.upiId || ""} />
              </label>
            </div>
            <p className="settings-note">
              <ShieldCheck size={15} />
              Demo details are fictional. No payment links, QR codes or UPI
              intents.
            </p>
            <div className="form-actions">
              <Button
                variant="primary"
                type="submit"
                loading={busy}
                disabled={!canEdit}
              >
                Save payment details
              </Button>
            </div>
          </form>
        </Panel>
      ) : tab === "Contact rules" ? (
        <Panel
          title="A little persistence. Plenty of respect."
          description="These rules apply across all simulated channels."
        >
          <form
            className="settings-form"
            onSubmit={e => {
              e.preventDefault();
              act("save-settings", {
                settings: {
                  contactWindowStart: windowStart,
                  contactWindowEnd: windowEnd,
                  maxTouchesPerWeek: Number(limit),
                  tone,
                },
              });
            }}
          >
            <div className="form-row">
              <label>
                Contact window starts
                <input
                  type="time"
                  value={windowStart}
                  onChange={e => setWindowStart(e.target.value)}
                  required
                />
              </label>
              <label>
                Contact window ends
                <input
                  type="time"
                  value={windowEnd}
                  onChange={e => setWindowEnd(e.target.value)}
                  required
                />
              </label>
            </div>
            <div className="form-row">
              <label>
                Touches per customer per week
                <select value={limit} onChange={e => setLimit(e.target.value)}>
                  {[1, 2, 3, 4, 5].map(n => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <label>
                Default tone
                <select value={tone} onChange={e => setTone(e.target.value)}>
                  {["Warm", "Neutral", "Firm"].map(s => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="rules-list">
              {[
                "No messages on Sundays or holidays",
                "Only listed customer contacts",
                "Channel opt-outs always honoured",
                "Disputed invoices and active promises paused",
                "No threats, shaming or false urgency",
              ].map(s => (
                <p key={s}>
                  <Check size={14} />
                  {s}
                </p>
              ))}
            </div>
            <div className="form-actions">
              <Button
                variant="primary"
                type="submit"
                loading={busy}
                disabled={!canEdit}
              >
                Save contact rules
              </Button>
            </div>
          </form>
        </Panel>
      ) : tab === "Connectors" ? (
        <div className="settings-connectors">
          {["Tally", "Zoho Books", "QuickBooks", "Busy"].map(c => (
            <Panel key={c}>
              <div className="connector-setting">
                <span className="connector-monogram">{c[0]}</span>
                <div>
                  <h2>{c}</h2>
                  <p>Accounting adapter</p>
                </div>
                <Badge>Simulated</Badge>
                <Button
                  loading={busy}
                  onClick={() => act("sync", { connector: c })}
                >
                  <RefreshCw size={14} />
                  Sync now
                </Button>
              </div>
            </Panel>
          ))}
        </div>
      ) : tab === "Team" ? (
        <Panel
          title="Good accounts are a team effort"
          description="Invite your colleagues with the right level of access."
        >
          <div className="team-list">
            {team.map(u => (
              <div key={u.email}>
                <span className="customer-avatar">
                  {u.name
                    .split(" ")
                    .map(s => s[0])
                    .join("")}
                </span>
                <span>
                  <strong>{u.name}</strong>
                  <small>{u.email}</small>
                </span>
                <Badge>{u.role}</Badge>
              </div>
            ))}
          </div>
          <form
            className="invite-form"
            onSubmit={async e => {
              e.preventDefault();
              if (await act("invite-team", { email: invite })) setInvite("");
            }}
          >
            <label>
              Invite a colleague
              <input
                type="email"
                value={invite}
                onChange={e => setInvite(e.target.value)}
                placeholder="colleague@yourbusiness.com"
                required
              />
            </label>
            <Button variant="primary" type="submit" loading={busy}>
              <Mail size={14} />
              Create invitation
            </Button>
          </form>
          {typeof data.inviteLink === "string" && (
            <div className="settings-note padded">
              <p>Demo mode: this link would be emailed.</p>
              <Link className="text-link" to={data.inviteLink}>
                Open invitation <ArrowUpRight size={14} />
              </Link>
            </div>
          )}
          <p className="settings-note padded">
            Invitations go to the simulated outbox. No real emails are sent.
          </p>
        </Panel>
      ) : tab === "Account" ? (
        <Panel
          title="Your account"
          description="Your sign-in and personal preferences."
        >
          <div className="settings-form">
            <label>
              Name
              <input value={user?.name || "Product tour"} readOnly />
            </label>
            <label>
              Email
              <input
                value={user?.email || "Sign in to edit your account"}
                readOnly
              />
            </label>
            <div className="account-themes">
              <Button
                onClick={() => {
                  document.documentElement.classList.remove("dark");
                  localStorage.setItem("baaki-theme", "light");
                }}
              >
                <Sun size={15} />
                Light
              </Button>
              <Button
                onClick={() => {
                  document.documentElement.classList.add("dark");
                  localStorage.setItem("baaki-theme", "dark");
                }}
              >
                <Moon size={15} />
                Dark
              </Button>
            </div>
            <Link to="/forgot-password" className="text-link">
              Reset your password <ArrowRight size={14} />
            </Link>
            <Link to="/app/design-system" className="text-link">
              Explore the design system <ArrowRight size={14} />
            </Link>
          </div>
        </Panel>
      ) : (
        <Panel
          title="Your workspace data"
          description="Export your records or start the demo again."
        >
          <div className="data-settings">
            <div>
              <div>
                <h3>Export your customer ledger</h3>
                <p>A CSV copy of the accounts in this workspace.</p>
              </div>
              <Button
                onClick={() =>
                  downloadCSV("Baaki-customer-ledger", [
                    ["Customer", "City", "Outstanding (INR)"],
                    ...data.customers.map(c => [
                      c.name,
                      c.city,
                      c.outstanding / 100,
                    ]),
                  ])
                }
              >
                <Download size={14} />
                Export data
              </Button>
            </div>
            <div>
              <div>
                <h3>Reset demo data</h3>
                <p>Recreate the seeded workspace. Demo changes will be lost.</p>
              </div>
              <Button onClick={() => setReset(true)} disabled={!canEdit}>
                <RefreshCw size={14} />
                Reset demo data
              </Button>
            </div>
            <p className="settings-note">
              <Database size={15} />
              Data is stored in the managed application database.
            </p>
          </div>
        </Panel>
      )}
      <Modal
        open={reset}
        onClose={() => setReset(false)}
        title="Start the demo fresh?"
        description="This replaces changes made to this demo workspace with the original sample records."
      >
        <div className="form-actions">
          <Button onClick={() => setReset(false)}>Keep my changes</Button>
          <Button
            variant="primary"
            loading={busy}
            onClick={async () => {
              if (await act("reset-demo")) setReset(false);
            }}
          >
            Reset demo workspace
          </Button>
        </div>
      </Modal>
    </Reveal>
  );
}
export function OnboardingPage() {
  const { data, act, busy } = useWorkspace();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(data.org.name);
  const [account, setAccount] = useState("");
  const [city, setCity] = useState(data.org.city);
  const [upi, setUpi] = useState("");
  const labels = [
    "Your business",
    "Payment details",
    "Contact rules",
    "Bring your ledger",
  ];
  return (
    <Reveal>
      <div className="onboarding">
        <div className="eyebrow">A CALMER ACCOUNTS DESK STARTS HERE</div>
        <h1>Let’s get your workspace settled.</h1>
        <p>Four small steps. A much clearer view of what’s due.</p>
        <div className="onboarding-progress">
          {labels.map((l, i) => (
            <span key={l} className={step >= i ? "active" : ""}>
              <i>{step > i ? <Check size={12} /> : i + 1}</i>
              {l}
            </span>
          ))}
        </div>
        <Panel title={labels[step]}>
          <div className="settings-form">
            {step === 0 ? (
              <>
                <label>
                  Business name
                  <input value={name} onChange={e => setName(e.target.value)} />
                </label>
                <label>
                  City
                  <input value={city} onChange={e => setCity(e.target.value)} />
                </label>
              </>
            ) : step === 1 ? (
              <>
                <p className="settings-note">
                  Customers pay you directly. These details are displayed as
                  text only.
                </p>
                <label>
                  Bank account holder
                  <input
                    value={account}
                    onChange={e => setAccount(e.target.value)}
                  />
                </label>
                <label>
                  UPI ID
                  <input
                    value={upi}
                    onChange={e => setUpi(e.target.value)}
                    placeholder="yourbusiness@bank"
                  />
                </label>
              </>
            ) : step === 2 ? (
              <>
                <div className="rules-list">
                  {[
                    "9 am to 7 pm, Asia/Kolkata",
                    "No Sundays or holidays",
                    "At most 3 touches a week",
                    "Promises and disputes pause reminders",
                  ].map(s => (
                    <p key={s}>
                      <Check size={14} />
                      {s}
                    </p>
                  ))}
                </div>
                <p className="settings-note">
                  You can fine-tune these defaults in Settings.
                </p>
              </>
            ) : (
              <>
                <div className="onboarding-finish">
                  <CheckCheck size={40} />
                  <h3>From a ledger to a clear next step.</h3>
                  <p>
                    Start with a simulated accounting sync. You can import your
                    own CSV anytime.
                  </p>
                </div>
                <Button
                  onClick={() => act("sync", { connector: "Tally" })}
                  loading={busy}
                >
                  <RefreshCw size={15} />
                  Run simulated Tally sync
                </Button>
              </>
            )}
            <div className="form-actions">
              {step > 0 && (
                <Button onClick={() => setStep(s => s - 1)}>Back</Button>
              )}
              <Button
                variant="primary"
                onClick={async () => {
                  if (step < 3) {
                    if (
                      await act("save-settings", {
                        settings: {
                          businessName: name,
                          city,
                          paymentDetails: { accountName: account, upiId: upi },
                        },
                      })
                    )
                      setStep(s => s + 1);
                  } else {
                    if (await act("update-sequence", { active: true }))
                      navigate("/app");
                  }
                }}
              >
                {step === 3 ? "Switch on follow-ups" : "Continue"}
                <ArrowRight size={14} />
              </Button>
            </div>
          </div>
        </Panel>
      </div>
    </Reveal>
  );
}
export function DesignSystemPage() {
  const { data } = useWorkspace();
  const [key, setKey] = useState(0);
  const colors = [
    "paper",
    "surface",
    "surface-2",
    "line",
    "ink",
    "ink-2",
    "primary",
    "accent",
    "paid",
    "age-1",
    "age-2",
    "age-3",
    "age-4",
  ];
  return (
    <Reveal>
      <div className="page-heading">
        <div>
          <div className="eyebrow">SETTLED ACCOUNTS · THE DESIGN SYSTEM</div>
          <h1>Calm by design.</h1>
          <p>One language for every amount, date and conversation.</p>
        </div>
        <Badge>Living style guide</Badge>
      </div>
      <Panel
        title="Paper, ink, and a thread of blue"
        description="The heat scale is reserved for age and risk, with text labels."
      >
        <div className="swatch-grid">
          {colors.map(c => (
            <div key={c}>
              <i style={{ background: "var(--" + c + ")" }} />
              <strong>{c}</strong>
              <small>var(--{c})</small>
            </div>
          ))}
        </div>
      </Panel>
      <div className="design-grid">
        <Panel title="Geist · a matched type system">
          <div className="type-samples">
            <h1>Numbers with room to breathe.</h1>
            <h2>A little clarity. A lot less chasing.</h2>
            <h3>Every conversation counts.</h3>
            <p>Your accounts, thoughtfully settled.</p>
            <small>Body small · ₹12,34,567 · 42 days overdue</small>
            <code>KAT-2026-2241 · DEMO412345678901</code>
          </div>
        </Panel>
        <Panel title="Controls that feel considered">
          <div className="component-samples">
            <div>
              <Button variant="primary">Save changes</Button>
              <Button>Send statement</Button>
              <Button variant="ghost">Cancel</Button>
              <Button disabled>Not available</Button>
            </div>
            <label>
              Account reference
              <input placeholder="Invoice or customer reference" />
            </label>
            <div>
              <StatusPill status="Paid" />
              <StatusPill status="Verified" />
              <StatusPill status="Upcoming" />
              <StatusPill status="Broken" />
              <StatusPill status="Disputed" />
            </div>
            <div>
              <RiskMeter value={22} />
              <RiskMeter value={48} />
              <RiskMeter value={85} />
            </div>
          </div>
        </Panel>
      </div>
      <Panel title="The signature aging strip">
        <AgingStrip invoices={data.invoices} />
      </Panel>
      <div className="design-grid">
        <Panel
          title="Motion that explains the moment"
          action={<Button onClick={() => setKey(k => k + 1)}>Replay</Button>}
        >
          <div className="motion-preview" key={key}>
            <Stamp>
              <Check size={17} />
              Paid
            </Stamp>
            <p>A bank line confirmed. An account settled.</p>
          </div>
        </Panel>
        <Panel title="Every state tells the next step">
          <EmptyState
            title="All settled for now"
            description="New invoices will appear here after your next sync."
            action={
              <Button onClick={() => setKey(k => k + 1)}>Replay state</Button>
            }
          />
        </Panel>
      </div>
    </Reveal>
  );
}
export function AdminPage() {
  const { user, data } = useWorkspace();
  if (user?.role !== "Platform admin")
    return (
      <EmptyState
        title="Platform access only"
        description="Sign in with the platform admin demo account to view system records."
        action={
          <Link className="bk-button primary" to="/login">
            Choose admin account
          </Link>
        }
      />
    );
  return (
    <Reveal>
      <div className="page-heading">
        <div>
          <div className="eyebrow">BAAKI · PLATFORM OPERATIONS</div>
          <h1>System overview</h1>
          <p>
            Demo organisations, adapter health and the simulated message outbox.
          </p>
        </div>
        <Badge>
          <Server size={13} />
          Managed infrastructure
        </Badge>
      </div>
      <div className="customer-summary">
        <div>
          <strong>3</strong>
          <span>Demo organisations</span>
        </div>
        <div>
          <strong>7</strong>
          <span>Seeded accounts</span>
        </div>
        <div>
          <strong>4</strong>
          <span>Simulated accounting adapters</span>
        </div>
        <div>
          <strong>0</strong>
          <span>Real messages sent</span>
        </div>
      </div>
      <Panel title="Demo organisations">
        <div className="detail-records">
          {[
            "Kaveri Agro Traders",
            "Nandi Packaging Works",
            "Brightline Studio",
          ].map(n => (
            <div key={n}>
              <Building2 size={17} />
              <span>{n}</span>
              <Badge>Seeded demo</Badge>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="System boundaries" className="insight-section">
        <div className="rules-list padded">
          <p>
            <Check size={15} />
            No payment processing or movement of money
          </p>
          <p>
            <Check size={15} />
            Messages and calls use simulated adapters
          </p>
          <p>
            <Check size={15} />
            Data persists in the managed database
          </p>
        </div>
      </Panel>
    </Reveal>
  );
}
