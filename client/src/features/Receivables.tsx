/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { useState, useMemo, useRef } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  Search,
  SlidersHorizontal,
  Download,
  Plus,
  ArrowUpDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Mail,
  MessageSquare,
  Phone,
  FileDown,
  Copy,
  ExternalLink,
  Pause,
  Send,
  Check,
  Clock,
  CalendarDays,
  ShieldCheck,
  FileText,
  List,
  LayoutGrid,
  Users,
  ArrowLeft,
  Handshake,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspace } from "@/app/WorkspaceContext";
import {
  money,
  date,
  dpd,
  bucketFor,
  bucketIndex,
  downloadCSV,
  type Invoice,
  type Customer,
} from "@/lib/baaki";
import {
  Button,
  Panel,
  Tabs,
  SearchInput,
  AgingStrip,
  AgeBadge,
  StatusPill,
  RiskMeter,
  Modal,
  Badge,
  EmptyState,
} from "@/components/ui/baaki";
import { Reveal } from "@/motion";
export function ReceivablesPage() {
  const { data, act } = useWorkspace();
  const navigate = useNavigate();
  const [tab, setTab] = useState("All invoices");
  const [search, setSearch] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [selection, setSelection] = useState<Record<string, boolean>>({});
  const [filters, setFilters] = useState(false);
  const [grouped, setGrouped] = useState(false);
  const [collector, setCollector] = useState("All collectors");
  const parent = useRef<HTMLDivElement>(null);
  const tabs = [
    "All invoices",
    "Current",
    "1–30 days",
    "31–60 days",
    "61–90 days",
    "90+ days",
    "Promised",
    "Disputed",
  ];
  const rows = useMemo(
    () =>
      data.invoices
        .filter(i => i.outstanding > 0)
        .filter(
          i =>
            tab === "All invoices" ||
            (tab === "Promised" || tab === "Disputed"
              ? i.status === tab
              : bucketFor(i) === tab)
        )
        .filter(i => {
          const c = data.customers.find(c => c.id === i.customerId);
          return (
            ((c?.name || "") + " " + i.number)
              .toLowerCase()
              .includes(search.toLowerCase()) &&
            (collector === "All collectors" || c?.collector === collector)
          );
        }),
    [data, tab, search, collector]
  );
  const columns: ColumnDef<Invoice>[] = [
    {
      id: "select",
      header: () => (
        <input
          aria-label="Select all visible invoices"
          type="checkbox"
          checked={rows.length > 0 && rows.every(i => selection[i.id])}
          onChange={e =>
            setSelection(
              e.target.checked
                ? Object.fromEntries(rows.map(i => [i.id, true]))
                : {}
            )
          }
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          aria-label={"Select " + row.original.number}
          checked={!!selection[row.original.id]}
          onChange={e =>
            setSelection(s => ({ ...s, [row.original.id]: e.target.checked }))
          }
        />
      ),
    },
    {
      accessorKey: "number",
      header: "Invoice",
      cell: ({ row }) => (
        <Link
          to={"/app/invoices/" + row.original.id}
          className="invoice-number"
        >
          {row.original.number}
        </Link>
      ),
    },
    {
      id: "customer",
      accessorFn: i => data.customers.find(c => c.id === i.customerId)?.name,
      header: "Customer",
      cell: ({ row }) => {
        const c = data.customers.find(c => c.id === row.original.customerId);
        return (
          <Link className="table-customer" to={"/app/customers/" + c?.id}>
            <strong>{c?.name}</strong>
            <small>{c?.city}</small>
          </Link>
        );
      },
    },
    {
      accessorKey: "dueDate",
      header: "Due date",
      cell: ({ getValue }) => date(getValue() as string),
    },
    {
      id: "age",
      accessorFn: i => dpd(i.dueDate),
      header: "Status",
      cell: ({ row }) =>
        row.original.status === "Promised" ||
        row.original.status === "Disputed" ? (
          <StatusPill status={row.original.status} />
        ) : (
          <AgeBadge days={dpd(row.original.dueDate)} />
        ),
    },
    {
      accessorKey: "outstanding",
      header: "Outstanding",
      cell: ({ getValue }) => (
        <span className="money">{money(getValue() as number)}</span>
      ),
    },
    {
      id: "action",
      header: "",
      cell: ({ row }) => (
        <Link
          className="row-link"
          to={"/app/invoices/" + row.original.id}
          aria-label={"View " + row.original.number}
        >
          <ArrowUpRight size={16} />
        </Link>
      ),
    },
  ];
  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
  const tableRows = table.getRowModel().rows;
  const virtualizer = useVirtualizer({
    count: tableRows.length,
    getScrollElement: () => parent.current,
    estimateSize: () => 65,
    overscan: 8,
  });
  const selected = Object.keys(selection).filter(id => selection[id]);
  return (
    <Reveal>
      <div className="page-heading">
        <div>
          <div className="eyebrow">EVERY INVOICE, ACCOUNTED FOR</div>
          <h1>Receivables</h1>
          <p>A clear picture of what’s due, and what needs a nudge.</p>
        </div>
        <div className="heading-actions">
          <Button
            onClick={() =>
              downloadCSV("Baaki-invoices", [
                ["Invoice", "Customer", "Due date", "Outstanding (INR)"],
                ...rows.map(i => [
                  i.number,
                  data.customers.find(c => c.id === i.customerId)?.name || "",
                  i.dueDate,
                  i.outstanding / 100,
                ]),
              ])
            }
          >
            <Download size={15} />
            Export
          </Button>
          <Button variant="primary" onClick={() => navigate("/app/imports")}>
            <Plus size={15} />
            Import invoices
          </Button>
        </div>
      </div>
      <Panel className="receivables-aging">
        <AgingStrip invoices={data.invoices} />
      </Panel>
      <Tabs items={tabs} value={tab} onChange={setTab} />
      <Panel>
        <div className="toolbar">
          <div className="toolbar-group">
            <SearchInput value={search} onChange={setSearch} />
            <Button onClick={() => setFilters(v => !v)}>
              <SlidersHorizontal size={14} />
              Filters{collector !== "All collectors" && " · 1"}
            </Button>
          </div>
          <label className="inline-check">
            <input
              type="checkbox"
              checked={grouped}
              onChange={e => setGrouped(e.target.checked)}
            />
            Group by customer
          </label>
        </div>
        {filters && (
          <div className="filter-bar">
            <label>
              Assigned collector
              <select
                value={collector}
                onChange={e => setCollector(e.target.value)}
              >
                <option>All collectors</option>
                {Array.from(new Set(data.customers.map(c => c.collector))).map(
                  c => (
                    <option key={c}>{c}</option>
                  )
                )}
              </select>
            </label>
            <Button
              variant="ghost"
              onClick={() => {
                setCollector("All collectors");
                setSearch("");
                setTab("All invoices");
              }}
            >
              Clear filters
            </Button>
          </div>
        )}
        {selected.length > 0 && (
          <div className="bulk-bar">
            <strong>{selected.length} selected</strong>
            <Button
              onClick={async () => {
                for (const id of new Set(
                  selected.map(
                    id => data.invoices.find(i => i.id === id)?.customerId
                  )
                ))
                  if (id) await act("send-reminder", { customerId: id });
                setSelection({});
              }}
            >
              <Send size={14} />
              Send statement
            </Button>
            <Button onClick={() => setSelection({})}>Clear selection</Button>
          </div>
        )}
        {grouped ? (
          <div className="grouped-accounts">
            {data.customers
              .filter(c => rows.some(i => i.customerId === c.id))
              .map(c => (
                <details key={c.id}>
                  <summary>
                    <span>
                      {c.name}
                      <small>
                        {rows.filter(i => i.customerId === c.id).length} open
                        invoices
                      </small>
                    </span>
                    <strong>
                      {money(
                        rows
                          .filter(i => i.customerId === c.id)
                          .reduce((s, i) => s + i.outstanding, 0)
                      )}
                    </strong>
                  </summary>
                  {rows
                    .filter(i => i.customerId === c.id)
                    .map(i => (
                      <Link to={"/app/invoices/" + i.id} key={i.id}>
                        <span>{i.number}</span>
                        <span>{date(i.dueDate)}</span>
                        <AgeBadge days={dpd(i.dueDate)} />
                        <strong>{money(i.outstanding)}</strong>
                      </Link>
                    ))}
                </details>
              ))}
          </div>
        ) : rows.length ? (
          <div className="virtual-table-scroll" ref={parent}>
            <table className="data-table receivables-table">
              <thead>
                {table.getHeaderGroups().map(h => (
                  <tr key={h.id}>
                    {h.headers.map(header => (
                      <th
                        key={header.id}
                        onClick={header.column.getToggleSortingHandler()}
                        className={header.column.getCanSort() ? "sortable" : ""}
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                        {header.column.getCanSort() && (
                          <ArrowUpDown size={11} />
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {virtualizer.getVirtualItems().length > 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      style={{
                        height: virtualizer.getVirtualItems()[0].start,
                        padding: 0,
                        border: 0,
                      }}
                    />
                  </tr>
                )}
                {virtualizer.getVirtualItems().map(item => {
                  const row = tableRows[item.index];
                  return (
                    <tr
                      key={row.id}
                      className={selection[row.original.id] ? "selected" : ""}
                    >
                      {row.getVisibleCells().map(cell => (
                        <td key={cell.id}>
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })}
                {virtualizer.getVirtualItems().length > 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      style={{
                        height:
                          virtualizer.getTotalSize() -
                          (virtualizer.getVirtualItems().at(-1)?.end || 0),
                        padding: 0,
                        border: 0,
                      }}
                    />
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No invoices in this view"
            description="Try a different age bucket or clear your search."
          />
        )}
        <div className="table-bottom">
          <span>
            {rows.length} invoices ·{" "}
            {money(rows.reduce((s, i) => s + i.outstanding, 0))} outstanding
          </span>
          <span>All amounts in INR</span>
        </div>
      </Panel>
    </Reveal>
  );
}
export function CustomersPage() {
  const { data, act, busy } = useWorkspace();
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [grid, setGrid] = useState(false);
  const [risk, setRisk] = useState("All risk bands");
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const customers = data.customers.filter(
    c =>
      c.name.toLowerCase().includes(search.toLowerCase()) &&
      (risk === "All risk bands" ||
        (risk === "Low"
          ? c.risk <= 30
          : risk === "Watch"
            ? c.risk > 30 && c.risk <= 60
            : c.risk > 60))
  );
  return (
    <Reveal>
      <div className="page-heading">
        <div>
          <div className="eyebrow">GOOD RELATIONSHIPS. SETTLED ACCOUNTS.</div>
          <h1>Customers</h1>
          <p>Your people, their dues, and the conversations in between.</p>
        </div>
        <Button variant="primary" onClick={() => setModal(true)}>
          <Plus size={15} />
          Add customer
        </Button>
      </div>
      <div className="customer-summary">
        <div>
          <strong>{data.customers.length}</strong>
          <span>Customer accounts</span>
        </div>
        <div>
          <strong>
            {money(
              data.customers.reduce((s, c) => s + c.outstanding, 0),
              true
            )}
          </strong>
          <span>Total outstanding</span>
        </div>
        <div>
          <strong>{data.customers.filter(c => c.risk > 60).length}</strong>
          <span>High-risk accounts</span>
        </div>
        <div>
          <strong>
            {data.promises.filter(p => p.status === "Upcoming").length}
          </strong>
          <span>Active promises</span>
        </div>
      </div>
      <Panel>
        <div className="toolbar">
          <div className="toolbar-group">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search customers…"
            />
            <select
              className="compact-select"
              value={risk}
              onChange={e => setRisk(e.target.value)}
            >
              {["All risk bands", "Low", "Watch", "High"].map(s => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="view-toggle">
            <button
              className={!grid ? "active" : ""}
              aria-label="Table view"
              onClick={() => setGrid(false)}
            >
              <List size={16} />
            </button>
            <button
              className={grid ? "active" : ""}
              aria-label="Card view"
              onClick={() => setGrid(true)}
            >
              <LayoutGrid size={16} />
            </button>
          </div>
        </div>
        {grid ? (
          <div className="customer-grid">
            {customers.map(c => (
              <Link
                key={c.id}
                to={"/app/customers/" + c.id}
                className="customer-grid-card"
              >
                <span className="customer-avatar">{c.initials}</span>
                <h3>{c.name}</h3>
                <p>{c.city}</p>
                <strong>{money(c.outstanding)}</strong>
                <RiskMeter value={c.risk} />
              </Link>
            ))}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th className="right">Outstanding</th>
                  <th>Oldest due</th>
                  <th>Risk band</th>
                  <th>Assigned collector</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {customers.map((c, n) => {
                  const invoices = data.invoices.filter(
                    i => i.customerId === c.id && i.outstanding > 0
                  );
                  return (
                    <tr key={c.id}>
                      <td>
                        <Link
                          className="customer-cell"
                          to={"/app/customers/" + c.id}
                        >
                          <span className={"customer-avatar avatar-" + (n % 4)}>
                            {c.initials}
                          </span>
                          <span>
                            <strong>{c.name}</strong>
                            <small>{c.city}</small>
                          </span>
                        </Link>
                      </td>
                      <td className="right money">{money(c.outstanding)}</td>
                      <td>
                        {invoices.length
                          ? Math.max(...invoices.map(i => dpd(i.dueDate)))
                          : 0}{" "}
                        days
                      </td>
                      <td>
                        <RiskMeter value={c.risk} />
                      </td>
                      <td>{c.collector}</td>
                      <td>
                        <Link
                          className="row-link"
                          aria-label={"View " + c.name}
                          to={"/app/customers/" + c.id}
                        >
                          <ArrowUpRight size={16} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!customers.length && (
              <EmptyState
                title="No customers match"
                description="Try another name or risk band."
              />
            )}
          </div>
        )}
        <div className="table-bottom">
          <span>{customers.length} customers</span>
          <span>Relationships before reminders.</span>
        </div>
      </Panel>
      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Add a customer"
        description="Start with their business details. Add invoices through Imports."
      >
        <form
          className="form-stack"
          onSubmit={async e => {
            e.preventDefault();
            await act("create-customer", { name, city });
            setModal(false);
            setName("");
            setCity("");
          }}
        >
          <label>
            Business name
            <input
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Sri Lakshmi Agro Centre"
            />
          </label>
          <label>
            City
            <input
              required
              value={city}
              onChange={e => setCity(e.target.value)}
              placeholder="e.g. Hassan"
            />
          </label>
          <div className="form-actions">
            <Button type="button" onClick={() => setModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={busy}>
              Add customer
            </Button>
          </div>
        </form>
      </Modal>
    </Reveal>
  );
}
export function CustomerPage() {
  const { id } = useParams();
  const { data, act } = useWorkspace();
  const [tab, setTab] = useState("Statement");
  const c = data.customers.find(c => c.id === id);
  if (!c)
    return (
      <EmptyState
        title="Customer not found"
        description="This account isn’t part of your current workspace."
        action={<Link to="/app/customers">Back to customers</Link>}
      />
    );
  const invs = data.invoices.filter(i => i.customerId === id);
  const promises = data.promises.filter(p => p.customerId === id);
  return (
    <Reveal>
      <Link className="back-link" to="/app/customers">
        <ArrowLeft size={14} />
        All customers
      </Link>
      <div className="page-heading">
        <div className="customer-detail-title">
          <span className="customer-avatar large">{c.initials}</span>
          <div>
            <h1>{c.name}</h1>
            <p>
              {c.city} · 30-day payment terms · {c.collector}
            </p>
          </div>
        </div>
        <div className="heading-actions">
          <Button
            onClick={() => {
              navigator.clipboard.writeText(location.origin + "/a/kaveri-demo");
              toast.success("Demo customer portal link copied");
            }}
          >
            <Copy size={14} />
            Copy demo portal
          </Button>
          <Button
            variant="primary"
            onClick={() => act("send-reminder", { customerId: id })}
          >
            <Send size={14} />
            Send reminder
          </Button>
        </div>
      </div>
      <div className="customer-summary">
        <div>
          <strong>{money(c.outstanding, true)}</strong>
          <span>Outstanding</span>
        </div>
        <div>
          <strong>{invs.filter(i => i.outstanding > 0).length}</strong>
          <span>Open invoices</span>
        </div>
        <div>
          <strong>
            {c.risk}
            <span className="muted"> / 100</span>
          </strong>
          <span>Risk score</span>
        </div>
        <div>
          <RiskMeter value={c.risk} />
          <span>
            {c.risk > 60
              ? "Owner review recommended"
              : "Account in regular follow-up"}
          </span>
        </div>
      </div>
      <Panel className="receivables-aging">
        <AgingStrip invoices={invs} />
      </Panel>
      <Tabs
        items={[
          "Statement",
          "Promises",
          "Payments",
          "Risk factors",
          "Conversations",
        ]}
        value={tab}
        onChange={setTab}
      />
      <Panel>
        {tab === "Statement" ? (
          <InvoiceTable invoices={invs} />
        ) : tab === "Promises" ? (
          <div className="detail-records">
            {promises.map(p => (
              <div key={p.id}>
                <Handshake size={17} />
                <span>{date(p.date)}</span>
                <strong>{money(p.amount)}</strong>
                <StatusPill status={p.status} />
              </div>
            ))}
            {!promises.length && (
              <EmptyState
                title="No promises recorded"
                description="Payment dates captured in replies will appear here."
              />
            )}
          </div>
        ) : tab === "Payments" ? (
          <div className="detail-records">
            {data.payments
              .filter(p => p.customerId === id)
              .map(p => (
                <div key={p.id}>
                  <LandmarkIcon />
                  <span>{date(p.date)}</span>
                  <strong>{money(p.amount)}</strong>
                  <StatusPill status={p.status} />
                </div>
              ))}
          </div>
        ) : tab === "Risk factors" ? (
          <div className="risk-factors">
            <h2>What’s behind the score</h2>
            <p>
              Based on invoice age, outstanding balance and recorded payment
              behaviour.
            </p>
            <div>
              <Clock size={18} />
              <span>
                {invs.some(i => dpd(i.dueDate) > 60)
                  ? "Some invoices are more than 60 days overdue."
                  : "Invoices are within a normal payment cycle."}
              </span>
            </div>
            <div>
              <Handshake size={18} />
              <span>
                {promises.filter(p => p.status === "Broken").length} broken
                promises on this account.
              </span>
            </div>
            <div>
              <ShieldCheck size={18} />
              <span>
                {c.risk <= 30
                  ? "History suggests a high likelihood of payment."
                  : c.risk <= 60
                    ? "Keep a close eye on upcoming payment dates."
                    : "A personal conversation may help resolve delayed payments."}
              </span>
            </div>
          </div>
        ) : (
          <div className="detail-records">
            {data.conversations
              .filter(v => v.customerId === id)
              .map(v => (
                <Link key={v.id} to={"/app/inbox/" + v.id}>
                  <MessageSquare size={17} />
                  <span>{v.channel}</span>
                  <strong>{v.messages.at(-1)?.text.slice(0, 80)}</strong>
                  <ArrowUpRight size={15} />
                </Link>
              ))}
          </div>
        )}
      </Panel>
    </Reveal>
  );
}
function LandmarkIcon() {
  return <Check size={17} />;
}
export function InvoiceTable({ invoices }: { invoices: Invoice[] }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Invoice</th>
            <th>Due date</th>
            <th>Status</th>
            <th className="right">Invoice total</th>
            <th className="right">Outstanding</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {invoices.map(i => (
            <tr key={i.id}>
              <td>
                <Link className="invoice-number" to={"/app/invoices/" + i.id}>
                  {i.number}
                </Link>
              </td>
              <td>{date(i.dueDate)}</td>
              <td>
                {i.outstanding === 0 ? (
                  <StatusPill status="Paid" />
                ) : (
                  <AgeBadge days={dpd(i.dueDate)} />
                )}
              </td>
              <td className="right money">{money(i.total)}</td>
              <td className="right money">{money(i.outstanding)}</td>
              <td>
                <Link
                  to={"/app/invoices/" + i.id}
                  className="row-link"
                  aria-label={"Open " + i.number}
                >
                  <ArrowUpRight size={16} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!invoices.length && (
        <EmptyState
          title="No invoices yet"
          description="Import your receivables to get started."
        />
      )}
    </div>
  );
}
const ladder = [
  {
    day: -3,
    channel: "WhatsApp",
    name: "A friendly heads-up",
    description: "Invoice copy shared before the due date.",
  },
  {
    day: 0,
    channel: "WhatsApp",
    name: "Due today",
    description: "Payment details and customer portal shared.",
  },
  {
    day: 3,
    channel: "WhatsApp + Email",
    name: "A polite reminder",
    description: "Checking if anything is holding up payment.",
  },
  {
    day: 7,
    channel: "WhatsApp",
    name: "Let’s agree on a date",
    description: "Statement shared with a request for a payment date.",
  },
  {
    day: 15,
    channel: "Voice",
    name: "A personal conversation",
    description: "A simulated call to confirm receipt and a date.",
  },
  {
    day: 30,
    channel: "Email + WhatsApp",
    name: "A firmer follow-up",
    description: "Collector assigned and owner informed.",
  },
  {
    day: 45,
    channel: "Email",
    name: "Time for an account review",
    description: "Full statement and request for a call.",
  },
  {
    day: 60,
    channel: "Task only",
    name: "Over to the owner",
    description: "No automatic messages beyond this point.",
  },
];
export function InvoicePage() {
  const { id } = useParams();
  const { data, act, busy } = useWorkspace();
  const [modal, setModal] = useState(false);
  const [promiseDate, setPromiseDate] = useState("");
  const inv = data.invoices.find(i => i.id === id);
  if (!inv)
    return (
      <EmptyState
        title="Invoice not found"
        description="This invoice isn’t in your workspace."
        action={<Link to="/app/receivables">Back to receivables</Link>}
      />
    );
  const c = data.customers.find(c => c.id === inv.customerId)!;
  const days = dpd(inv.dueDate);
  return (
    <Reveal>
      <Link to="/app/receivables" className="back-link">
        <ArrowLeft size={14} />
        All receivables
      </Link>
      <div className="page-heading">
        <div>
          <div className="eyebrow">THE DETAILS BEHIND THE DUE</div>
          <h1>{inv.number}</h1>
          <p>
            <Link to={"/app/customers/" + c.id}>{c.name}</Link> · Due{" "}
            {date(inv.dueDate)}
          </p>
        </div>
        <div className="heading-actions">
          <Button
            onClick={() =>
              window.open("/api/v1/invoices/" + id + "/pdf", "_blank")
            }
          >
            <FileDown size={15} />
            Download PDF
          </Button>
          <Button
            variant="primary"
            loading={busy}
            onClick={() => act("send-reminder", { customerId: c.id })}
          >
            <Send size={15} />
            Send reminder
          </Button>
        </div>
      </div>
      <div className="invoice-layout">
        <div>
          <section className="invoice-paper">
            <div className="invoice-paper-top">
              <div>
                <strong>{data.org.name}</strong>
                <span>{data.org.city}, Karnataka</span>
              </div>
              <FileText size={24} strokeWidth={1} />
            </div>
            <div className="invoice-paper-label">INVOICE</div>
            <div className="invoice-paper-title">
              <h2>{inv.number}</h2>
              {inv.outstanding === 0 ? (
                <StatusPill status="Paid" />
              ) : (
                <AgeBadge days={days} />
              )}
            </div>
            <div className="invoice-parties">
              <div>
                <small>BILLED TO</small>
                <strong>{c.name}</strong>
                <span>{c.city}, Karnataka</span>
              </div>
              <div>
                <small>DUE DATE</small>
                <strong>
                  {date(inv.dueDate, {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </strong>
                <span>30-day payment terms</span>
              </div>
            </div>
            <table className="invoice-lines">
              <thead>
                <tr>
                  <th>Description</th>
                  <th className="right">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    Agricultural supplies and trading goods
                    <small>As per purchase order · GST included</small>
                  </td>
                  <td className="right money">{money(inv.total)}</td>
                </tr>
              </tbody>
            </table>
            <div className="invoice-total">
              <span>Invoice total</span>
              <strong>{money(inv.total)}</strong>
            </div>
            <div className="invoice-total muted">
              <span>Payments & adjustments</span>
              <strong>− {money(inv.total - inv.outstanding)}</strong>
            </div>
            <div className="invoice-outstanding">
              <span>Outstanding</span>
              <strong>{money(inv.outstanding)}</strong>
            </div>
            <p className="invoice-fair">
              <ShieldCheck size={14} />
              Thank you for your business. Let’s keep our accounts settled.
            </p>
          </section>
          <Panel
            title="Payment & account activity"
            className="invoice-activity"
          >
            <div className="detail-records">
              {data.activity.slice(0, 4).map(a => (
                <div key={a.id}>
                  <Clock size={15} />
                  <span>{a.text}</span>
                  <small>{a.time}</small>
                </div>
              ))}
            </div>
          </Panel>
        </div>
        <div>
          <Panel
            title="The follow-up journey"
            description="Polite. Persistent. Within your rules."
            action={<Badge>Simulated</Badge>}
          >
            <ol className="ladder-timeline">
              {ladder.map((l, n) => {
                const done = days >= l.day;
                const next = !done && (n === 0 || days >= ladder[n - 1].day);
                return (
                  <li
                    key={l.day}
                    className={done ? "done" : next ? "next" : ""}
                  >
                    <div className="ladder-marker">
                      {done ? <Check size={11} /> : <span />}
                    </div>
                    <div>
                      <div className="ladder-label">
                        <strong>{l.name}</strong>
                        <span>
                          {l.day < 0
                            ? "3 days before"
                            : l.day === 0
                              ? "Due date"
                              : "Day " + l.day}
                        </span>
                      </div>
                      <span className="ladder-channel">{l.channel}</span>
                      <p>{l.description}</p>
                      {next && <Badge>Next eligible step</Badge>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </Panel>
          <Panel
            title="A date is better than a reminder"
            className="invoice-promise"
          >
            <p>
              Record a payment promise and pause follow-ups until that date.
            </p>
            <Button onClick={() => setModal(true)}>
              <Handshake size={15} />
              Record a promise
            </Button>
          </Panel>
        </div>
      </div>
      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Record a promise"
        description="Reminders for this customer pause until the promised payment date."
      >
        <form
          className="form-stack"
          onSubmit={async e => {
            e.preventDefault();
            await act("record-promise", {
              customerId: c.id,
              amount: inv.outstanding,
              date: promiseDate,
              invoiceIds: [inv.id],
            });
            setModal(false);
          }}
        >
          <label>
            Promised amount
            <input readOnly value={money(inv.outstanding)} />
          </label>
          <label>
            Payment date
            <input
              type="date"
              required
              min={new Date().toISOString().slice(0, 10)}
              value={promiseDate}
              onChange={e => setPromiseDate(e.target.value)}
            />
          </label>
          <Button variant="primary" type="submit" loading={busy}>
            Record promise
          </Button>
        </form>
      </Modal>
    </Reveal>
  );
}
