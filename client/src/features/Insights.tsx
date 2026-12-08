/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Download,
  ChevronRight,
  CalendarDays,
  Info,
  ArrowUpRight,
  Check,
  MessageSquare,
  Handshake,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { useWorkspace } from "@/app/WorkspaceContext";
import { money, date, dpd, downloadCSV } from "@/lib/baaki";
import {
  Panel,
  Button,
  Badge,
  Tabs,
  AgeBadge,
  RiskMeter,
  EmptyState,
  AgingStrip,
  StatusPill,
} from "@/components/ui/baaki";
import { Reveal } from "@/motion";
import { CashChart, forecastWeeks } from "./Dashboard";
import { InvoiceTable } from "./Receivables";
export function ForecastPage() {
  const { data } = useWorkspace();
  const [params] = useSearchParams();
  const [week, setWeek] = useState(Number(params.get("week") || 0));
  const [scenario, setScenario] = useState("History-based");
  const weeks = forecastWeeks(data, 13);
  const total = weeks.reduce((s, w) => s + w.amount, 0);
  const selected = weeks[week];
  return (
    <Reveal>
      <div className="page-heading">
        <div>
          <div className="eyebrow">LESS GUESSWORK. MORE VISIBILITY.</div>
          <h1>Your cash, a little clearer</h1>
          <p>
            A 13-week look at when your outstanding dues are likely to arrive.
          </p>
        </div>
        <Button
          onClick={() =>
            downloadCSV("Baaki-cash-forecast", [
              ["Week", "Expected (INR)", "Low (INR)", "High (INR)"],
              ...weeks.map(w => [
                w.date,
                w.amount / 100,
                w.low / 100,
                w.high / 100,
              ]),
            ])
          }
        >
          <Download size={15} />
          Export forecast
        </Button>
      </div>
      <div className="customer-summary">
        <div>
          <strong>{money(total, true)}</strong>
          <span>Expected in 13 weeks</span>
        </div>
        <div>
          <strong>{money(weeks[0].amount, true)}</strong>
          <span>Expected this week</span>
        </div>
        <div>
          <strong>
            {data.promises.filter(p => p.status === "Upcoming").length}
          </strong>
          <span>Active payment promises</span>
        </div>
        <div>
          <strong>
            {Math.round(
              (data.promises.filter(p => p.status === "Kept").length /
                Math.max(
                  data.promises.filter(p =>
                    ["Kept", "Broken"].includes(p.status)
                  ).length,
                  1
                )) *
                100
            )}
            %
          </strong>
          <span>Historical promise kept rate</span>
        </div>
      </div>
      <Panel
        title="Expected cash flow"
        description="Weighted by invoice age, customer risk and promises"
        action={
          <select
            className="compact-select"
            value={scenario}
            onChange={e => setScenario(e.target.value)}
          >
            <option>History-based</option>
            <option>All promises kept</option>
          </select>
        }
      >
        <div className="forecast-chart">
          <CashChart extended />
        </div>
        <div className="forecast-method">
          <ShieldCheck size={14} />
          <p>
            Expected amounts use payment history and risk bands. Promises take
            precedence. Estimates are not guarantees.
          </p>
          <Badge>13 weeks</Badge>
        </div>
      </Panel>
      <div className="section-label">
        <h2>Week by week</h2>
        <span>Select a week to see the invoices behind it.</span>
      </div>
      <div className="forecast-weeks">
        {weeks.map((w, i) => (
          <button
            className={"forecast-week " + (week === i ? "active" : "")}
            key={i}
            onClick={() => setWeek(i)}
          >
            <span>{i === 0 ? "This week" : w.date}</span>
            <strong>
              {money(
                scenario === "All promises kept"
                  ? Math.round(w.amount * 1.1)
                  : w.amount,
                true
              )}
            </strong>
            <small>{w.invoices.length} invoices</small>
            <i
              style={{
                height: Math.max(
                  3,
                  (w.amount / Math.max(...weeks.map(x => x.amount), 1)) * 40
                ),
              }}
            />
          </button>
        ))}
      </div>
      <Panel
        title={"Behind " + (week === 0 ? "this week" : selected?.label)}
        description={
          selected?.invoices.length + " invoices contributing to this forecast"
        }
      >
        <div className="forecast-drill">
          <InvoiceTable invoices={selected?.invoices || []} />
        </div>
      </Panel>
    </Reveal>
  );
}
export function ReportsPage() {
  const { data } = useWorkspace();
  const [tab, setTab] = useState("Aging report");
  const total = data.invoices.reduce((s, i) => s + i.outstanding, 0);
  const kept = data.promises.filter(p => p.status === "Kept").length;
  const broken = data.promises.filter(p => p.status === "Broken").length;
  return (
    <Reveal>
      <div className="page-heading">
        <div>
          <div className="eyebrow">THE NUMBERS BEHIND BETTER COLLECTIONS</div>
          <h1>Reports</h1>
          <p>Turn your accounts ledger into the next right decision.</p>
        </div>
        <Button
          onClick={() =>
            downloadCSV("Baaki-collections-report", [
              ["Customer", "Outstanding (INR)", "Risk", "Collector"],
              ...data.customers.map(c => [
                c.name,
                c.outstanding / 100,
                c.risk,
                c.collector,
              ]),
            ])
          }
        >
          <Download size={15} />
          Export report
        </Button>
      </div>
      <Tabs
        items={[
          "Aging report",
          "Collections by collector",
          "Promise performance",
          "Dispute reasons",
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "Aging report" ? (
        <>
          <Panel>
            <AgingStrip invoices={data.invoices} />
          </Panel>
          <Panel title="Outstanding by customer" className="insight-section">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Current</th>
                    <th>1–30 days</th>
                    <th>31–60 days</th>
                    <th>61–90 days</th>
                    <th>90+ days</th>
                    <th className="right">Total due</th>
                  </tr>
                </thead>
                <tbody>
                  {data.customers
                    .filter(c => c.outstanding > 0)
                    .map(c => (
                      <tr key={c.id}>
                        <td>
                          <Link to={"/app/customers/" + c.id}>{c.name}</Link>
                        </td>
                        {[0, 1, 2, 3, 4].map(b => (
                          <td key={b} className="money report-amount">
                            {money(
                              data.invoices
                                .filter(i => {
                                  const d = dpd(i.dueDate);
                                  const bucket = !d
                                    ? 0
                                    : d <= 30
                                      ? 1
                                      : d <= 60
                                        ? 2
                                        : d <= 90
                                          ? 3
                                          : 4;
                                  return i.customerId === c.id && bucket === b;
                                })
                                .reduce((s, i) => s + i.outstanding, 0),
                              true
                            )}
                          </td>
                        ))}
                        <td className="right money">{money(c.outstanding)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      ) : tab === "Collections by collector" ? (
        <Panel title="A team effort, measured fairly">
          <div className="collector-report">
            {Array.from(new Set(data.customers.map(c => c.collector))).map(
              (c, i) => {
                const accounts = data.customers.filter(x => x.collector === c);
                const collected = data.payments
                  .filter(p => accounts.some(c => c.id === p.customerId))
                  .reduce((s, p) => s + p.amount, 0);
                return (
                  <div key={c}>
                    <span className="customer-avatar">
                      {c
                        .split(" ")
                        .map(s => s[0])
                        .slice(0, 2)
                        .join("")}
                    </span>
                    <div>
                      <strong>{c}</strong>
                      <small>{accounts.length} customer accounts</small>
                    </div>
                    <div className="collector-bar">
                      <i style={{ width: 60 - i * 8 + "%" }} />
                    </div>
                    <strong>{money(collected, true)}</strong>
                  </div>
                );
              }
            )}
          </div>
        </Panel>
      ) : tab === "Promise performance" ? (
        <>
          <div className="customer-summary">
            <div>
              <strong>{data.promises.length}</strong>
              <span>Total promises</span>
            </div>
            <div>
              <strong>{kept}</strong>
              <span>Kept promises</span>
            </div>
            <div>
              <strong>{broken}</strong>
              <span>Broken promises</span>
            </div>
            <div>
              <strong>
                {Math.round((kept / Math.max(kept + broken, 1)) * 100)}%
              </strong>
              <span>Kept rate · resolved promises</span>
            </div>
          </div>
          <Panel title="Promise ledger">
            <div className="detail-records">
              {data.promises.map(p => (
                <div key={p.id}>
                  <Handshake size={16} />
                  <span>
                    {data.customers.find(c => c.id === p.customerId)?.name}
                  </span>
                  <strong>{money(p.amount)}</strong>
                  <span>{date(p.date)}</span>
                  <StatusPill status={p.status} />
                </div>
              ))}
            </div>
          </Panel>
        </>
      ) : (
        <Panel title="What’s holding up payment">
          <div className="dispute-report">
            {Array.from(new Set(data.disputes.map(d => d.reason))).map(r => (
              <div key={r}>
                <span>{r}</span>
                <div>
                  <i
                    style={{
                      width:
                        Math.max(
                          10,
                          (data.disputes.filter(d => d.reason === r).length /
                            data.disputes.length) *
                            100
                        ) + "%",
                    }}
                  />
                </div>
                <strong>
                  {data.disputes.filter(d => d.reason === r).length}
                </strong>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </Reveal>
  );
}
export function ActivityPage() {
  const { data } = useWorkspace();
  const [filter, setFilter] = useState("All activity");
  return (
    <Reveal>
      <div className="page-heading">
        <div>
          <div className="eyebrow">NOTHING LOST BETWEEN THE LINES</div>
          <h1>Workspace activity</h1>
          <p>A shared record of follow-ups, payments and account updates.</p>
        </div>
        <Badge>Audit trail</Badge>
      </div>
      <Tabs
        items={["All activity", "Payments", "Messages", "Promises"]}
        value={filter}
        onChange={setFilter}
      />
      <Panel>
        <div className="full-activity">
          {data.activity
            .filter(
              a =>
                filter === "All activity" ||
                a.type.toLowerCase().includes(filter.toLowerCase().slice(0, -1))
            )
            .map((a, i) => (
              <div key={a.id}>
                <span
                  className={
                    "activity-icon " + (a.type === "payment" ? "paid-icon" : "")
                  }
                >
                  {a.type === "payment" ? (
                    <Check size={14} />
                  ) : a.type === "promise" ? (
                    <Handshake size={14} />
                  ) : (
                    <MessageSquare size={14} />
                  )}
                </span>
                <div>
                  <strong>{a.text}</strong>
                  <p>{a.time}</p>
                </div>
                <Badge>{a.type}</Badge>
              </div>
            ))}
        </div>
      </Panel>
    </Reveal>
  );
}
