/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  ChevronDown,
  CalendarDays,
  Download,
  RefreshCw,
  Check,
  Clock,
  MessageSquare,
  Handshake,
  Flag,
  Landmark,
  Phone,
  MoreHorizontal,
  SlidersHorizontal,
  ShieldCheck,
  ArrowDownRight,
  Info,
  CheckCheck,
} from "lucide-react";
import {
  AreaChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ComposedChart,
} from "recharts";
import { useWorkspace } from "@/app/WorkspaceContext";
import { money, date, dpd, downloadCSV, type Workspace } from "@/lib/baaki";
import {
  Panel,
  Kpi,
  AgingStrip,
  RiskMeter,
  TextLink,
  Button,
  Badge,
  IconButton,
} from "@/components/ui/baaki";
import { Reveal } from "@/motion";
export function forecastWeeks(data: Workspace, count = 4) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const scheduled = data.invoices
    .filter(i => i.outstanding > 0)
    .map(i => {
      const customer = data.customers.find(c => c.id === i.customerId);
      const risk = customer?.risk || 30;
      const promise = data.promises.find(
        p =>
          p.customerId === i.customerId &&
          ["Upcoming", "Due today"].includes(p.status)
      );
      const due = new Date(i.dueDate);
      const lag = risk > 60 ? 35 : risk > 30 ? 18 : 7;
      let expected = promise
        ? new Date(promise.date)
        : new Date(due.getTime() + lag * 86400000);
      if (expected < start) {
        expected = new Date(start);
        expected.setDate(
          expected.getDate() +
            (risk <= 30
              ? 3 + (risk % 7)
              : risk <= 60
                ? 7 + (risk % 14)
                : 14 + (risk % 21))
        );
      }
      const disputed = data.disputes.some(
        d => d.invoiceId === i.id && d.status !== "Resolved"
      );
      const probability = disputed
        ? 0.2
        : risk <= 30
          ? 0.9
          : risk <= 60
            ? 0.7
            : 0.4;
      return { invoice: i, expected, probability };
    });
  return Array.from({ length: count }, (_, n) => {
    const beginning = new Date(start);
    beginning.setDate(start.getDate() + n * 7);
    const end = new Date(beginning);
    end.setDate(end.getDate() + 6);
    const matches = scheduled.filter(
      x =>
        Math.floor((x.expected.getTime() - start.getTime()) / 86400000 / 7) ===
        n
    );
    const amount = Math.round(
      matches.reduce((s, x) => s + x.invoice.outstanding * x.probability, 0)
    );
    return {
      label:
        n === 0
          ? "This week"
          : n === 1
            ? "Next week"
            : date(beginning.toISOString()) + " – " + date(end.toISOString()),
      date: date(beginning.toISOString()),
      amount,
      low: Math.round(amount * 0.7),
      high: Math.round(amount * 1.2),
      invoices: matches.map(x => x.invoice),
    };
  });
}
export function CashChart({ extended = false }: { extended?: boolean }) {
  const { data } = useWorkspace();
  const weeks = forecastWeeks(data, extended ? 13 : 4);
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const history = Array.from({ length: 4 }, (_, i) => {
    const begin = new Date(start);
    begin.setDate(start.getDate() - (4 - i) * 7);
    const end = new Date(begin);
    end.setDate(begin.getDate() + 7);
    const sum = data.payments
      .filter(
        p =>
          p.status === "Verified" &&
          new Date(p.date) >= begin &&
          new Date(p.date) < end
      )
      .reduce((s, p) => s + p.amount, 0);
    return {
      name: date(begin.toISOString()),
      collected: sum / 10000000,
      expected: undefined as number | undefined,
    };
  });
  const projected = weeks.map(w => ({
    name: w.date,
    expected: w.amount / 10000000,
    collected: undefined as number | undefined,
  }));
  const chart = extended ? projected : [...history, ...projected];
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart
        data={chart}
        margin={{ top: 15, right: 12, bottom: 0, left: -22 }}
      >
        <CartesianGrid
          stroke="var(--line)"
          strokeDasharray="3 4"
          vertical={false}
        />
        <XAxis
          dataKey="name"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 11, fill: "var(--ink-2)" }}
          dy={10}
          interval={extended ? 1 : 0}
        />
        <YAxis
          tickFormatter={v => `₹${v.toFixed(0)}L`}
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 11, fill: "var(--ink-2)" }}
          domain={[0, "auto"]}
          tickCount={4}
        />
        <Tooltip
          contentStyle={{
            background: "var(--surface)",
            border: "1px solid var(--line)",
            borderRadius: 8,
            fontSize: 12,
          }}
          formatter={(v: number, name: string) => [
            money(v * 10000000, true),
            name === "expected" ? "Expected" : "Collected",
          ]}
        />
        <Area
          isAnimationActive={false}
          type="monotone"
          dataKey="expected"
          stroke="var(--accent)"
          strokeWidth={2}
          fill="var(--accent-soft)"
          strokeDasharray="5 4"
          connectNulls={false}
        />
        <Line
          isAnimationActive={false}
          type="monotone"
          dataKey="collected"
          stroke="var(--accent)"
          strokeWidth={2.5}
          dot={false}
          connectNulls={false}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
export default function Dashboard() {
  const { data, act, busy } = useWorkspace();
  const [period, setPeriod] = useState(false);
  const [range, setRange] = useState("This month");
  const outstanding = data.invoices.reduce((s, i) => s + i.outstanding, 0);
  const overdue = data.invoices
    .filter(i => dpd(i.dueDate) > 0)
    .reduce((s, i) => s + i.outstanding, 0);
  const periodStart = new Date();
  if (range === "Last 90 days") periodStart.setDate(periodStart.getDate() - 90);
  else {
    periodStart.setDate(1);
    if (range === "Last month")
      periodStart.setMonth(periodStart.getMonth() - 1);
  }
  periodStart.setHours(0, 0, 0, 0);
  const periodEnd =
    range === "Last month"
      ? new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      : new Date();
  const collected = data.payments
    .filter(
      p =>
        p.status === "Verified" &&
        new Date(p.date) >= periodStart &&
        new Date(p.date) <= periodEnd
    )
    .reduce((s, p) => s + p.amount, 0);
  const sales = data.invoices
    .filter(
      i =>
        new Date(
          i.invoiceDate ||
            new Date(
              new Date(i.dueDate).getTime() - 30 * 86400000
            ).toISOString()
        ) >= new Date(Date.now() - 90 * 86400000)
    )
    .reduce((s, i) => s + i.total, 0);
  const dso = sales ? Math.round((outstanding / sales) * 90) : 0;
  const invoiceDistribution = Array.from({ length: 12 }, (_, n) =>
    data.invoices
      .filter(
        i =>
          Math.min(11, Math.floor(dpd(i.invoiceDate || i.dueDate) / 7)) ===
          11 - n
      )
      .reduce((sum, i) => sum + i.outstanding, 0)
  );
  const overdueDistribution = Array.from({ length: 12 }, (_, n) =>
    data.invoices
      .filter(
        i =>
          dpd(i.dueDate) > 0 &&
          Math.min(11, Math.floor(dpd(i.dueDate) / 7)) === 11 - n
      )
      .reduce((sum, i) => sum + i.outstanding, 0)
  );
  const paymentDistribution = Array.from({ length: 12 }, (_, n) =>
    data.payments
      .filter(
        p =>
          p.status === "Verified" &&
          Math.min(11, Math.floor(dpd(p.date) / 7)) === 11 - n
      )
      .reduce((sum, p) => sum + p.amount, 0)
  );
  const normalise = (values: number[]) =>
    values.map(v => Math.round(4 + (v / Math.max(...values, 1)) * 26));
  const weeks = forecastWeeks(data);
  const expected = weeks.reduce((s, w) => s + w.amount, 0);
  const customers = [...data.customers]
    .sort((a, b) => b.outstanding - a.outstanding)
    .slice(0, 5);
  const tasks = [
    {
      icon: Handshake,
      className: "amber",
      title: "Promises to keep an eye on",
      detail: "Payment dates are approaching",
      count: data.promises.filter(
        p => p.status === "Upcoming" || p.status === "Due today"
      ).length,
      to: "/app/promises",
    },
    {
      icon: Landmark,
      className: "blue",
      title: "Payments ready to verify",
      detail: "Match them with your bank statement",
      count: data.bankLines.filter(b => b.status !== "Matched").slice(0, 5)
        .length,
      to: "/app/reconcile",
    },
    {
      icon: Flag,
      className: "orange",
      title: "Disputes need your attention",
      detail: "A conversation could unlock these dues",
      count: data.disputes.filter(d => d.status === "Open").length,
      to: "/app/disputes",
    },
  ];
  function exportReport() {
    downloadCSV("Baaki-receivables", [
      ["Customer", "Outstanding (INR)", "Risk score"],
      ...data.customers.map(c => [c.name, c.outstanding / 100, c.risk]),
    ]);
  }
  return (
    <Reveal>
      <div className="page-heading dashboard-heading">
        <div>
          <div className="eyebrow">YOUR BUSINESS, AT A GLANCE</div>
          <h1>
            A little clarity. A lot less chasing
            <span className="heading-period">.</span>
          </h1>
          <p>
            Here’s where your receivables stand today,{" "}
            {date(new Date().toISOString(), { day: "numeric", month: "long" })}.
          </p>
        </div>
        <div className="heading-actions">
          <div className="date-select">
            <Button onClick={() => setPeriod(v => !v)}>
              <CalendarDays size={15} />
              {range}
              <ChevronDown size={13} />
            </Button>
            {period && (
              <div className="date-popover">
                {["This month", "Last month", "Last 90 days"].map(s => (
                  <button
                    key={s}
                    onClick={() => {
                      setRange(s);
                      setPeriod(false);
                    }}
                  >
                    {s}
                    {s === range && <Check size={13} />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <Button onClick={exportReport}>
            <Download size={15} />
            Export
          </Button>
        </div>
      </div>
      <div className="dashboard-status">
        <span>
          <span className="live-dot" /> Ledger ready{" "}
          <span className="status-dot">·</span> Live records
        </span>
        <button
          onClick={() => act("sync", { connector: "Tally" })}
          disabled={busy}
        >
          <RefreshCw size={12} className={busy ? "spin" : ""} />
          Sync now
        </button>
      </div>
      <div className="kpi-grid">
        <Kpi
          title="Total outstanding"
          value={money(outstanding, true)}
          change={String(data.invoices.filter(i => i.outstanding > 0).length)}
          comparisonLabel="open invoices"
          sub={
            money(outstanding) +
            " across " +
            data.customers.length +
            " customers"
          }
          points={normalise(invoiceDistribution)}
        />
        <Kpi
          title="Overdue receivables"
          value={money(overdue, true)}
          change={Math.round((overdue / Math.max(outstanding, 1)) * 100) + "%"}
          comparisonLabel="of outstanding"
          sub="Invoices past their agreed due date"
          points={normalise(overdueDistribution)}
        />
        <Kpi
          title={
            range === "This month"
              ? "Collected this month"
              : range === "Last month"
                ? "Collected last month"
                : "Collected in 90 days"
          }
          value={money(collected, true)}
          change={String(
            data.payments.filter(
              p =>
                p.status === "Verified" &&
                new Date(p.date) >= periodStart &&
                new Date(p.date) <= periodEnd
            ).length
          )}
          comparisonLabel="verified payments"
          sub={"Verified payments received — " + range.toLowerCase()}
          positive={true}
          points={normalise(paymentDistribution)}
        />
        <Kpi
          title="Days sales outstanding"
          value={
            <>
              {dso}
              <span className="kpi-unit"> days</span>
            </>
          }
          change="90-day"
          comparisonLabel="credit sales basis"
          sub="Outstanding divided by credit sales × 90 days"
          points={normalise(
            invoiceDistribution.map(v => (sales ? (v / sales) * 90 : 0))
          )}
        />
      </div>
      <Panel className="aging-panel">
        <AgingStrip invoices={data.invoices} />
      </Panel>
      <div className="dashboard-middle">
        <Panel
          title="A clearer view of cash coming in"
          description="Expected collections over the next 4 weeks"
          action={<TextLink to="/app/forecast">View forecast</TextLink>}
          className="cash-panel"
        >
          <div className="cash-summary">
            <strong>{money(expected, true)}</strong>
            <span>
              expected over 4 weeks <Info size={12} />
            </span>
            <div className="chart-legend">
              <span>
                <i className="solid-line" /> Collected
              </span>
              <span>
                <i className="dashed-line" /> Expected
              </span>
            </div>
          </div>
          <div className="cash-chart">
            <CashChart />
          </div>
          <div className="cash-weeks">
            {weeks.map((w, i) => (
              <Link to={"/app/forecast?week=" + i} key={i}>
                <span>{w.label}</span>
                <strong>{money(w.amount, true)}</strong>
                <small>
                  {i === 0
                    ? "High confidence"
                    : i === 1
                      ? "Based on promises"
                      : "Based on payment history"}
                </small>
              </Link>
            ))}
          </div>
        </Panel>
        <Panel
          title="A few things for today"
          action={
            <span className="today-date">{date(new Date().toISOString())}</span>
          }
          className="today-panel"
        >
          <div className="today-tasks">
            {tasks.map(t => (
              <Link to={t.to} key={t.title} className="today-task">
                <span className={"task-icon " + t.className}>
                  <t.icon size={18} strokeWidth={1.6} />
                </span>
                <span className="task-copy">
                  <strong>{t.title}</strong>
                  <small>{t.detail}</small>
                </span>
                <span className="task-count">{t.count}</span>
                <ArrowUpRight size={14} />
              </Link>
            ))}
          </div>
          <div className="autopilot">
            <span className="autopilot-icon">
              <CheckCheck size={18} />
            </span>
            <div>
              <strong>Follow-ups are in good hands</strong>
              <p>
                Your sequences are running. Politely,
                <br className="desktop-break" /> persistently, and within your
                rules.
              </p>
              <Link to="/app/sequences">
                Review sequences <ArrowRight size={13} />
              </Link>
            </div>
            <span className="live-dot" />
          </div>
          <div className="fair-note">
            <ShieldCheck size={13} /> Respectful reminders. Always.
          </div>
        </Panel>
      </div>
      <div className="dashboard-bottom">
        <Panel
          title="Dues that deserve a closer look"
          description="Your highest outstanding customer accounts"
          action={<TextLink to="/app/customers">All customers</TextLink>}
          className="overdue-panel"
        >
          <div className="table-wrap">
            <table className="data-table dashboard-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th className="right">Outstanding</th>
                  <th>Oldest due</th>
                  <th>Risk</th>
                  <th aria-label="Open customer" />
                </tr>
              </thead>
              <tbody>
                {customers.map((c, i) => {
                  const inv = data.invoices.filter(
                    v => v.customerId === c.id && v.outstanding > 0
                  );
                  const max = inv.length
                    ? Math.max(...inv.map(i => dpd(i.dueDate)))
                    : 0;
                  return (
                    <tr key={c.id}>
                      <td>
                        <Link
                          to={"/app/customers/" + c.id}
                          className="customer-cell"
                        >
                          <span className={"customer-avatar avatar-" + (i % 4)}>
                            {c.initials ||
                              c.name
                                .split(" ")
                                .map(s => s[0])
                                .slice(0, 2)
                                .join("")}
                          </span>
                          <span>
                            <strong>{c.name}</strong>
                            <small>{c.city}</small>
                          </span>
                        </Link>
                      </td>
                      <td className="right money">{money(c.outstanding)}</td>
                      <td>
                        <span className="oldest-due">
                          {max} days <span>overdue</span>
                        </span>
                      </td>
                      <td>
                        <RiskMeter value={c.risk} />
                      </td>
                      <td>
                        <Link
                          to={"/app/customers/" + c.id}
                          className="row-link"
                          aria-label={"Open " + c.name}
                        >
                          <ArrowUpRight size={16} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Link to="/app/receivables" className="table-footer-link">
            View all receivables <ArrowRight size={14} />
          </Link>
        </Panel>
        <Panel
          title="The latest in your ledger"
          action={
            <Link className="muted-link" to="/app/activity">
              <MoreHorizontal size={18} />
              <span className="sr-only">View all activity</span>
            </Link>
          }
          className="activity-panel"
        >
          <div className="activity-list">
            {data.activity.slice(0, 4).map((a, i) => (
              <div className="activity-item" key={a.id}>
                <span
                  className={"activity-icon " + (i === 0 ? "paid-icon" : "")}
                >
                  {i === 0 ? (
                    <Check size={14} />
                  ) : i === 1 ? (
                    <MessageSquare size={13} />
                  ) : i === 2 ? (
                    <Handshake size={14} />
                  ) : (
                    <RefreshCw size={13} />
                  )}
                </span>
                <div>
                  <p>{a.text}</p>
                  <small>{a.time}</small>
                </div>
              </div>
            ))}
          </div>
          <TextLink to="/app/activity">View all activity</TextLink>
          <div className="collection-proof">
            <span className="mini-ring">↗</span>
            <div>
              <strong>Every follow-up adds up.</strong>
              <p>More conversations. Fewer loose ends.</p>
            </div>
          </div>
        </Panel>
      </div>
    </Reveal>
  );
}
