/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { useMemo, useState, type ChangeEvent, type ReactNode } from "react";
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowRight,
  BadgeIndianRupee,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  FileCheck2,
  FileText,
  Inbox as InboxIcon,
  Landmark,
  MessageCircle,
  Paperclip,
  Pencil,
  Phone,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Users,
  X,
} from "lucide-react";
import { useWorkspace } from "@/app/WorkspaceContext";
import {
  AgeBadge,
  Badge,
  Button,
  EmptyState,
  Money,
  Modal,
  Panel,
  RiskMeter,
  SearchInput,
  StatusPill,
  Tabs,
} from "@/components/ui/baaki";
import {
  date,
  dpd,
  money,
  type BankLine,
  type Conversation,
  type Customer,
  type Dispute,
  type Invoice,
  type PromiseRecord,
  type Workspace,
} from "@/lib/baaki";
import { Stamp } from "@/motion";
import "@/styles/operations.css";

type LooseRecord = Record<string, unknown>;
type ImportRow = Record<string, string>;
type SequenceStep = {
  id: string;
  offset: string;
  channel: string;
  purpose: string;
  active: boolean;
};

const today = () => new Date().toISOString().slice(0, 10);
const isToday = (value: string) => value.slice(0, 10) === today();
const textValue = (value: unknown, fallback = "") =>
  typeof value === "string" ? value : fallback;
const numberValue = (value: unknown, fallback = 0) =>
  typeof value === "number" && Number.isFinite(value)
    ? value
    : Number(value) || fallback;
const recordsAt = <T,>(data: Workspace, key: string): T[] =>
  Array.isArray(data[key]) ? (data[key] as T[]) : [];
const displayStatus = (status: string) =>
  status.replace(/_/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());

function customerFor(data: Workspace, customerId?: string) {
  return data.customers.find(customer => customer.id === customerId);
}
function customerName(data: Workspace, customerId?: string) {
  return customerFor(data, customerId)?.name || "Unassigned customer";
}
function customerInitials(customer?: Customer) {
  return (
    customer?.initials ||
    customer?.name
      .split(" ")
      .map(part => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() ||
    "UC"
  );
}
function riskNumber(customer?: Customer) {
  if (!customer) return 0;
  if (typeof customer.risk === "number") return customer.risk;
  const value = String(customer.risk).toLowerCase();
  return value === "high" ? 78 : value === "watch" ? 52 : 22;
}
function invoicesFor(data: Workspace, customerId?: string) {
  return data.invoices.filter(invoice => invoice.customerId === customerId);
}
function customerOutstanding(data: Workspace, customerId?: string) {
  return invoicesFor(data, customerId).reduce(
    (sum, invoice) => sum + invoice.outstanding,
    0
  );
}
function initialsAvatar(customer?: Customer) {
  return <span className="op-avatar">{customerInitials(customer)}</span>;
}
function channelIcon(channel: string) {
  const value = channel.toLowerCase();
  return value.includes("voice") || value.includes("call") ? (
    <Phone size={15} />
  ) : value.includes("email") ? (
    <FileText size={15} />
  ) : (
    <MessageCircle size={15} />
  );
}
function SectionEyebrow({ children }: { children: ReactNode }) {
  return <span className="op-eyebrow">{children}</span>;
}
function PageHeading({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="page-heading op-page-heading">
      <div>
        <SectionEyebrow>{eyebrow}</SectionEyebrow>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions && <div className="op-heading-actions">{actions}</div>}
    </div>
  );
}
function InlineNote({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "success" | "age-1" | "age-3";
  children: ReactNode;
}) {
  return (
    <div className={`op-inline-note ${tone}`} role="status">
      {children}
    </div>
  );
}
function RecordMeta({ children }: { children: ReactNode }) {
  return <span className="op-meta">{children}</span>;
}
function CustomerLine({
  data,
  customerId,
  detail,
}: {
  data: Workspace;
  customerId?: string;
  detail?: ReactNode;
}) {
  const customer = customerFor(data, customerId);
  return (
    <div className="op-customer-line">
      {initialsAvatar(customer)}
      <span>
        <strong>{customer?.name || "Unassigned customer"}</strong>
        <small>{customer?.city || detail || "Customer record"}</small>
      </span>
    </div>
  );
}
function OperationEmpty({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return <EmptyState title={title} description={description} action={action} />;
}
function useFilteredCustomers(data: Workspace, query: string) {
  return useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return data.customers;
    return data.customers.filter(customer =>
      `${customer.name} ${customer.city}`.toLowerCase().includes(normalized)
    );
  }, [data.customers, query]);
}

export function InboxPage() {
  const { data, act, busy } = useWorkspace();
  const conversations = data.conversations;
  const [selectedId, setSelectedId] = useState(conversations[0]?.id || "");
  const [query, setQuery] = useState("");
  const [reply, setReply] = useState("");
  const [simulateOpen, setSimulateOpen] = useState(false);
  const [simulatedText, setSimulatedText] = useState("");
  const [showUnread, setShowUnread] = useState(false);
  const selected =
    conversations.find(conversation => conversation.id === selectedId) ||
    conversations[0];
  const visible = conversations.filter(conversation => {
    const matchSearch =
      `${customerName(data, conversation.customerId)} ${conversation.channel} ${conversation.intent}`
        .toLowerCase()
        .includes(query.toLowerCase());
    return matchSearch && (!showUnread || conversation.unread);
  });
  const selectedCustomer = customerFor(data, selected?.customerId);
  const selectedInvoices = invoicesFor(data, selected?.customerId)
    .filter(invoice => invoice.outstanding > 0)
    .slice(0, 5);
  const sendReply = async () => {
    if (!reply.trim() || !selected) return;
    await act("reply", { conversationId: selected.id, text: reply.trim() });
    setReply("");
  };
  const simulateReply = async () => {
    if (!simulatedText.trim() || !selected) return;
    await act("simulate-reply", {
      conversationId: selected.id,
      text: simulatedText.trim(),
    });
    setSimulatedText("");
    setSimulateOpen(false);
  };
  return (
    <div className="op-page">
      <PageHeading
        eyebrow="CONVERSATIONS"
        title="Inbox"
        description="Keep every customer conversation, promise and next step in one calm queue."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => setShowUnread(value => !value)}
            >
              <SlidersHorizontal size={15} />
              {showUnread ? "Showing unread" : "All conversations"}
            </Button>
            <Button
              variant="primary"
              onClick={() => setSimulateOpen(true)}
              disabled={!selected}
            >
              <Sparkles size={15} />
              Simulate reply
            </Button>
          </>
        }
      />
      <div className="op-inbox-layout">
        <Panel
          className="op-inbox-list"
          title="Your queue"
          description={`${conversations.filter(conversation => conversation.unread).length} unread · AI suggestions are reviewable before sending`}
        >
          <div className="op-panel-tools">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search conversations…"
            />
          </div>
          <div className="op-conversation-list">
            {visible.map(conversation => {
              const latest =
                conversation.messages[conversation.messages.length - 1];
              return (
                <button
                  key={conversation.id}
                  className={`op-conversation-row ${selected?.id === conversation.id ? "selected" : ""}`}
                  onClick={() => setSelectedId(conversation.id)}
                >
                  <span className="op-conversation-avatar">
                    {customerInitials(
                      customerFor(data, conversation.customerId)
                    )}
                  </span>
                  <span className="op-conversation-copy">
                    <strong>
                      {customerName(data, conversation.customerId)}
                    </strong>
                    <small>{latest?.text || "No messages yet"}</small>
                    <RecordMeta>
                      {conversation.channel} ·{" "}
                      {conversation.intent || "Needs review"}
                    </RecordMeta>
                  </span>
                  {conversation.unread && (
                    <span className="op-unread-dot" aria-label="Unread" />
                  )}
                </button>
              );
            })}
          </div>
          {!visible.length && (
            <OperationEmpty
              title="No conversations match"
              description="Try a different name, channel or intent."
            />
          )}
        </Panel>
        <Panel
          className="op-thread-panel"
          title={
            selected ? customerName(data, selected.customerId) : "Conversation"
          }
          description={
            selected
              ? `${selected.channel} · ${selected.intent || "General follow-up"}`
              : "Select a conversation to read the thread"
          }
          action={
            selected && (
              <Button variant="ghost" onClick={() => setSimulateOpen(true)}>
                <Sparkles size={15} />
                Simulate customer reply
              </Button>
            )
          }
        >
          {selected ? (
            <>
              <div className="op-thread-header">
                <CustomerLine data={data} customerId={selected.customerId} />
                <div className="op-thread-header-meta">
                  <Badge tone="neutral">{selected.channel}</Badge>
                  {selected.unread && <Badge tone="age-1">Unread</Badge>}
                </div>
              </div>
              <div className="op-thread" aria-live="polite">
                {selected.messages.map(message => (
                  <div
                    key={message.id}
                    className={`op-bubble-row ${message.direction === "inbound" ? "inbound" : "outbound"}`}
                  >
                    <div
                      className={`op-bubble ${message.sender === "ai" ? "ai" : ""}`}
                    >
                      <p>{message.text}</p>
                      <small>
                        {message.sender === "ai"
                          ? "AI suggestion"
                          : message.sender === "customer"
                            ? customerName(data, selected.customerId)
                            : "Your team"}{" "}
                        ·{" "}
                        {date(message.createdAt, {
                          day: "numeric",
                          month: "short",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
              <div className="op-reply-composer">
                <textarea
                  value={reply}
                  onChange={event => setReply(event.target.value)}
                  placeholder="Write a respectful reply…"
                  aria-label="Write a reply"
                />
                <div className="op-composer-footer">
                  <span>
                    <Paperclip size={15} /> Attach statement or invoice from the
                    customer page
                  </span>
                  <Button
                    variant="primary"
                    onClick={sendReply}
                    disabled={busy || !reply.trim()}
                    loading={busy}
                  >
                    <Send size={15} />
                    Send reply
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <OperationEmpty
              title="Choose a conversation"
              description="Customer replies, AI suggestions and your handover notes will appear here."
            />
          )}
        </Panel>
        <Panel
          className="op-context-panel"
          title="Account context"
          description="A small view of what this conversation is about."
        >
          {selected ? (
            <div className="op-context-stack">
              <CustomerLine
                data={data}
                customerId={selected.customerId}
                detail={`${selectedCustomer?.city || "India"} · ${selectedCustomer?.collector || "Unassigned"}`}
              />
              <div className="op-context-risk">
                <span>Risk</span>
                <RiskMeter value={riskNumber(selectedCustomer)} />
              </div>
              <div className="op-context-block">
                <div className="op-block-heading">
                  <strong>Open invoices</strong>
                  <span>{selectedInvoices.length}</span>
                </div>
                {selectedInvoices.map(invoice => (
                  <div className="op-mini-record" key={invoice.id}>
                    <span>
                      <strong>{invoice.number}</strong>
                      <small>
                        {dpd(invoice.dueDate)
                          ? `${dpd(invoice.dueDate)} days overdue`
                          : "Due soon"}
                      </small>
                    </span>
                    <Money amount={invoice.outstanding} />
                  </div>
                ))}
                {!selectedInvoices.length && (
                  <RecordMeta>No open invoices for this customer.</RecordMeta>
                )}
              </div>
              <div className="op-context-actions">
                <Button
                  variant="secondary"
                  onClick={() =>
                    act("send-reminder", { customerId: selected.customerId })
                  }
                  disabled={busy}
                >
                  <Clock3 size={15} />
                  Queue reminder
                </Button>
                <Button variant="ghost" onClick={() => setSimulateOpen(true)}>
                  <Sparkles size={15} />
                  Test customer reply
                </Button>
              </div>
            </div>
          ) : (
            <OperationEmpty
              title="No context yet"
              description="Select a conversation to see invoices and risk."
            />
          )}
        </Panel>
      </div>
      <Modal
        open={simulateOpen}
        onClose={() => setSimulateOpen(false)}
        title="Simulate a customer reply"
        description="This stays inside the demo workspace and helps you test intent handling without sending a real message."
      >
        <div className="op-modal-form">
          <label htmlFor="simulated-reply">Customer message</label>
          <textarea
            id="simulated-reply"
            autoFocus
            value={simulatedText}
            onChange={event => setSimulatedText(event.target.value)}
            placeholder="Paid yesterday, UTR 412345678901"
          />
          <div className="op-suggestion-row">
            <button
              type="button"
              onClick={() =>
                setSimulatedText(
                  "We will pay this week. Please confirm the amount."
                )
              }
            >
              Promise to pay
            </button>
            <button
              type="button"
              onClick={() =>
                setSimulatedText("Paid yesterday, UTR 412345678901")
              }
            >
              Already paid
            </button>
            <button
              type="button"
              onClick={() =>
                setSimulatedText("There is a rate difference on this invoice.")
              }
            >
              Raise a dispute
            </button>
          </div>
          <div className="op-modal-actions">
            <Button variant="ghost" onClick={() => setSimulateOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={simulateReply}
              disabled={busy || !simulatedText.trim()}
              loading={busy}
            >
              <MessageCircle size={15} />
              Add customer reply
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function PaymentsPage() {
  const { data } = useWorkspace();
  const [tab, setTab] = useState("Claims to verify");
  const payments = data.payments;
  const claimLike = payments.filter(payment => payment.status !== "Verified");
  const verified = payments.filter(payment => payment.status === "Verified");
  const unallocated = payments.filter(payment =>
    payment.status.toLowerCase().includes("unallocated")
  );
  const rows =
    tab === "Claims to verify"
      ? claimLike
      : tab === "Verified"
        ? verified
        : unallocated;
  return (
    <div className="op-page">
      <PageHeading
        eyebrow="MONEY IN"
        title="Payments"
        description="Review claims, verified receipts and credits that still need an invoice."
        actions={
          <Button
            variant="secondary"
            onClick={() => window.location.assign("/app/reconcile")}
          >
            <Landmark size={15} />
            Open reconciliation
          </Button>
        }
      />
      <Tabs
        items={["Claims to verify", "Verified", "Unallocated credits"]}
        value={tab}
        onChange={setTab}
      />
      <Panel
        className="op-table-panel"
        title={tab}
        description={
          tab === "Claims to verify"
            ? "Claims remain separate until a bank line confirms them."
            : tab === "Verified"
              ? "Receipts that have been matched and verified."
              : "Credits waiting for an allocation decision."
        }
      >
        <div className="op-payment-summary">
          <div>
            <span>Showing</span>
            <strong>{rows.length}</strong>
            <small>{tab.toLowerCase()}</small>
          </div>
          <div>
            <span>Value</span>
            <strong>
              <Money
                amount={rows.reduce((sum, payment) => sum + payment.amount, 0)}
              />
            </strong>
            <small>integer paise ledger</small>
          </div>
          <div>
            <span>Next review</span>
            <strong>
              {data.bankLines.filter(line => line.status !== "Matched").length}
            </strong>
            <small>bank lines in queue</small>
          </div>
        </div>
        {rows.length ? (
          <div className="table-wrap">
            <table className="data-table op-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Reference</th>
                  <th>Date</th>
                  <th className="right">Amount</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map(payment => (
                  <tr key={payment.id}>
                    <td>
                      <CustomerLine
                        data={data}
                        customerId={payment.customerId}
                      />
                    </td>
                    <td className="op-mono">{payment.reference}</td>
                    <td>{date(payment.date)}</td>
                    <td className="right">
                      <Money amount={payment.amount} />
                    </td>
                    <td>
                      <StatusPill status={payment.status} />
                    </td>
                    <td>
                      <button
                        className="op-row-action"
                        onClick={() => window.location.assign("/app/reconcile")}
                      >
                        Review <ChevronRight size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <OperationEmpty
            title={`No ${tab.toLowerCase()}`}
            description="As bank lines and customer claims move through review, they will appear here."
          />
        )}
      </Panel>
    </div>
  );
}

function ReconcilePair({
  data,
  line,
  onConfirm,
  busy,
  canConfirm = true,
}: {
  data: Workspace;
  line: BankLine;
  onConfirm: (customerId?: string) => void;
  busy: boolean;
  canConfirm?: boolean;
}) {
  const [assignedCustomer, setAssignedCustomer] = useState(
    line.customerId || ""
  );
  const invoice = data.invoices.find(item => item.id === line.invoiceId);
  const customer = customerFor(data, assignedCustomer);
  const matched = line.status === "Matched";
  return (
    <div className={`op-reconcile-pair ${matched ? "matched" : ""}`}>
      <div className="op-pair-card">
        <div className="op-card-kicker">
          <span>Bank line</span>
          <Badge
            tone={
              matched
                ? "success"
                : line.confidence >= 80
                  ? "success"
                  : line.confidence >= 50
                    ? "age-1"
                    : "neutral"
            }
          >
            {matched ? "Matched" : `${line.confidence}% confidence`}
          </Badge>
        </div>
        <strong className="op-pair-amount">
          <Money amount={line.amount} />
        </strong>
        <p>{line.narration}</p>
        <RecordMeta>
          <span className="op-mono">{line.reference}</span> · {date(line.date)}
        </RecordMeta>
      </div>
      <div className="op-pair-connector">
        <ArrowRight size={17} />
      </div>
      <div className="op-pair-card">
        <div className="op-card-kicker">
          <span>Suggested allocation</span>
          {matched ? (
            <Stamp>{invoice?.outstanding === 0 ? "Paid" : "Verified"}</Stamp>
          ) : (
            <span className="op-match-dot" />
          )}
        </div>
        {line.customerId ? (
          <CustomerLine data={data} customerId={line.customerId} />
        ) : (
          <label>
            Assign this credit
            <select
              aria-label="Customer for bank credit"
              value={assignedCustomer}
              onChange={e => setAssignedCustomer(e.target.value)}
            >
              <option value="">Choose a customer</option>
              {data.customers.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="op-pair-invoice">
          <span>{invoice?.number || "No invoice selected"}</span>
          <span>
            {invoice ? <Money amount={invoice.outstanding} /> : "Unallocated"}
          </span>
        </div>
        <RecordMeta>
          {customer?.city || "Narration-only match"} ·{" "}
          {line.confidence >= 80
            ? "Reference and amount agree"
            : line.confidence >= 50
              ? "Amount is close; review before confirming"
              : "Needs an allocation decision"}
        </RecordMeta>
      </div>
      <div className="op-pair-action">
        {matched ? (
          <span className="op-confirmed">
            <CheckCircle2 size={16} />
            Payment verified
          </span>
        ) : (
          <Button
            variant="primary"
            onClick={() => onConfirm(assignedCustomer)}
            title={
              !canConfirm
                ? "Your role cannot verify bank payments"
                : !assignedCustomer
                  ? "Choose a customer before verifying"
                  : "Confirm against the imported bank credit"
            }
            disabled={busy || !assignedCustomer || !canConfirm}
            loading={busy}
          >
            <Check size={15} />
            Confirm match
          </Button>
        )}
      </div>
    </div>
  );
}

export function ReconcilePage() {
  const { data, act, busy, user } = useWorkspace();
  const [justConfirmed, setJustConfirmed] = useState<string[]>([]);
  const canConfirm =
    !user || ["Owner", "Collections manager", "Accountant"].includes(user.role);
  const [filter, setFilter] = useState("Needs review");
  const [query, setQuery] = useState("");
  const lines = data.bankLines.filter(line => {
    const matchesFilter =
      filter === "All" ||
      (filter === "Needs review"
        ? line.status !== "Matched" || justConfirmed.includes(line.id)
        : line.status === "Matched");
    const matchesQuery =
      `${line.narration} ${line.reference} ${customerName(data, line.customerId)}`
        .toLowerCase()
        .includes(query.toLowerCase());
    return matchesFilter && matchesQuery;
  });
  const pendingValue = data.bankLines
    .filter(line => line.status !== "Matched")
    .reduce((sum, line) => sum + line.amount, 0);
  return (
    <div className="op-page">
      <PageHeading
        eyebrow="BANK RECONCILIATION"
        title="Reconcile"
        description="Confirm the bank’s credits against the oldest open invoice, with confidence and differences visible."
        actions={
          <Button
            variant="secondary"
            onClick={() => act("sync", { connector: "Bank statement" })}
            disabled={busy}
            loading={busy}
          >
            <RefreshCw size={15} />
            Sync statement
          </Button>
        }
      />
      <div className="op-metric-strip">
        <div>
          <CircleDollarSign size={17} />
          <span>Pending value</span>
          <strong>
            <Money amount={pendingValue} compact />
          </strong>
        </div>
        <div>
          <FileCheck2 size={17} />
          <span>Suggested matches</span>
          <strong>
            {data.bankLines.filter(line => line.status === "Suggested").length}
          </strong>
        </div>
        <div>
          <ShieldAlert size={17} />
          <span>Needs review</span>
          <strong>
            {
              data.bankLines.filter(
                line =>
                  line.status === "Needs review" || line.status === "Unmatched"
              ).length
            }
          </strong>
        </div>
      </div>
      <Panel
        className="op-reconcile-panel"
        title="Match queue"
        description="Only credits are considered. Confirming a line creates the verified payment and updates the invoice ledger."
        action={
          <div className="op-panel-actions">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search narration or UTR…"
            />
            <Tabs
              items={["Needs review", "Matched", "All"]}
              value={filter}
              onChange={setFilter}
            />
          </div>
        }
      >
        {lines.length ? (
          <div className="op-reconcile-list">
            {lines.map(line => (
              <ReconcilePair
                key={line.id}
                data={data}
                line={line}
                busy={busy}
                canConfirm={canConfirm}
                onConfirm={async customerId => {
                  if (await act("confirm-match", { id: line.id, customerId }))
                    setJustConfirmed(ids => [...ids, line.id]);
                }}
              />
            ))}
          </div>
        ) : (
          <OperationEmpty
            title="The match queue is clear"
            description="Import or sync a statement to see credits waiting for review."
            action={
              <Button
                variant="secondary"
                onClick={() => act("sync", { connector: "Bank statement" })}
              >
                <RefreshCw size={15} />
                Sync statement
              </Button>
            }
          />
        )}
      </Panel>
    </div>
  );
}

function PromiseCard({
  data,
  record,
  onRecord,
}: {
  data: Workspace;
  record: PromiseRecord;
  onRecord: () => void;
}) {
  const invoice = invoicesFor(data, record.customerId).find(
    item => item.outstanding > 0
  );
  return (
    <article className="op-board-card">
      <div className="op-card-kicker">
        <StatusPill
          status={
            isToday(record.date) ? "Due today" : displayStatus(record.status)
          }
        />
        <span>
          {date(record.date, {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </span>
      </div>
      <CustomerLine data={data} customerId={record.customerId} />
      <div className="op-board-amount">
        <Money amount={record.amount} />
        <span>promised</span>
      </div>
      {invoice && (
        <RecordMeta>
          {invoice.number} ·{" "}
          {invoice.outstanding
            ? `${money(invoice.outstanding)} open`
            : "settled"}
        </RecordMeta>
      )}
      {record.status === "Broken" && (
        <div className="op-card-warning">
          <AlertCircle size={14} />A firmer follow-up is ready.
        </div>
      )}
      {(record.status === "Upcoming" || isToday(record.date)) && (
        <Button variant="ghost" onClick={onRecord}>
          <Plus size={15} />
          Record another promise
        </Button>
      )}
    </article>
  );
}

export function PromisesPage() {
  const { data, act, busy } = useWorkspace();
  const [modalOpen, setModalOpen] = useState(false);
  const [customerId, setCustomerId] = useState(data.customers[0]?.id || "");
  const [amount, setAmount] = useState("");
  const [promiseDate, setPromiseDate] = useState(today());
  const [query, setQuery] = useState("");
  const filtered = data.promises.filter(record =>
    customerName(data, record.customerId)
      .toLowerCase()
      .includes(query.toLowerCase())
  );
  const groups = [
    {
      key: "Upcoming",
      title: "Upcoming",
      note: "Dates still ahead",
      records: filtered.filter(
        record => record.status === "Upcoming" && !isToday(record.date)
      ),
    },
    {
      key: "Due today",
      title: "Due today",
      note: "Keep these close",
      records: filtered.filter(
        record =>
          record.status === "Due today" ||
          (record.status === "Upcoming" && isToday(record.date))
      ),
    },
    {
      key: "Kept",
      title: "Kept",
      note: "Promises that landed",
      records: filtered.filter(record => record.status === "Kept"),
    },
    {
      key: "Broken",
      title: "Broken",
      note: "Needs a considerate next step",
      records: filtered.filter(record => record.status === "Broken"),
    },
  ];
  const openRecord = (record?: PromiseRecord) => {
    setCustomerId(record?.customerId || data.customers[0]?.id || "");
    setAmount(record ? String(Math.round(record.amount / 100)) : "");
    setPromiseDate(record?.date || today());
    setModalOpen(true);
  };
  const savePromise = async () => {
    if (!customerId || !amount || !promiseDate) return;
    await act("record-promise", {
      customerId,
      amount: Math.round(Number(amount) * 100),
      date: promiseDate,
    });
    setModalOpen(false);
    setAmount("");
  };
  return (
    <div className="op-page">
      <PageHeading
        eyebrow="OUTCOMES"
        title="Promises"
        description="A date agreed is a useful signal. Keep it visible, then let the ledger tell you what happened."
        actions={
          <>
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search customers…"
            />
            <Button variant="primary" onClick={() => openRecord()}>
              <Plus size={15} />
              Record promise
            </Button>
          </>
        }
      />
      <div className="op-board-grid">
        {groups.map(group => (
          <Panel
            key={group.key}
            className={`op-board-column ${group.key === "Broken" ? "broken" : ""}`}
            title={group.title}
            description={group.note}
            action={
              <Badge
                tone={
                  group.key === "Kept"
                    ? "success"
                    : group.key === "Broken"
                      ? "age-3"
                      : "neutral"
                }
              >
                {group.records.length}
              </Badge>
            }
          >
            {group.records.length ? (
              <div className="op-board-list">
                {group.records.map(record => (
                  <PromiseCard
                    key={record.id}
                    data={data}
                    record={record}
                    onRecord={() => openRecord(record)}
                  />
                ))}
              </div>
            ) : (
              <OperationEmpty
                title={`No ${group.title.toLowerCase()} promises`}
                description="Promises will move here as dates and payments change."
              />
            )}
          </Panel>
        ))}
      </div>
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record a promise to pay"
        description="Save the customer’s agreed amount and date. Baaki will pause reminders until the promise is checked."
      >
        <div className="op-modal-form">
          <label htmlFor="promise-customer">Customer</label>
          <select
            id="promise-customer"
            value={customerId}
            onChange={event => setCustomerId(event.target.value)}
          >
            {data.customers.map(customer => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
              </option>
            ))}
          </select>
          <label htmlFor="promise-amount">Amount in rupees</label>
          <input
            id="promise-amount"
            inputMode="decimal"
            value={amount}
            onChange={event =>
              setAmount(event.target.value.replace(/[^0-9.]/g, ""))
            }
            placeholder="25,000"
          />
          <label htmlFor="promise-date">Promised date</label>
          <input
            id="promise-date"
            type="date"
            value={promiseDate}
            onChange={event => setPromiseDate(event.target.value)}
          />
          <div className="op-modal-actions">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={savePromise}
              disabled={busy || !customerId || !amount || !promiseDate}
              loading={busy}
            >
              <Check size={15} />
              Save promise
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function DisputeCard({
  data,
  dispute,
  onResolve,
  busy,
}: {
  data: Workspace;
  dispute: Dispute;
  onResolve: () => void;
  busy: boolean;
}) {
  const invoice = data.invoices.find(item => item.id === dispute.invoiceId);
  return (
    <article className="op-board-card">
      <div className="op-card-kicker">
        <StatusPill status={displayStatus(dispute.status)} />
        <span className="op-mono">
          {invoice?.number || "Invoice not linked"}
        </span>
      </div>
      <CustomerLine data={data} customerId={dispute.customerId} />
      <div className="op-dispute-reason">
        <strong>{dispute.reason}</strong>
        <span>Amount in question</span>
        <Money amount={dispute.amount} />
      </div>
      <RecordMeta>
        {invoice
          ? `Invoice outstanding ${money(invoice.outstanding)}`
          : "Review the customer conversation for context."}
      </RecordMeta>
      {dispute.status !== "Resolved" && (
        <Button
          variant="primary"
          onClick={onResolve}
          disabled={busy}
          loading={busy}
        >
          <CheckCircle2 size={15} />
          Resolve dispute
        </Button>
      )}
    </article>
  );
}

export function DisputesPage() {
  const { data, act, busy } = useWorkspace();
  const [query, setQuery] = useState("");
  const filtered = data.disputes.filter(dispute =>
    `${customerName(data, dispute.customerId)} ${dispute.reason}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );
  const groups = [
    {
      title: "Open",
      note: "Needs an owner",
      records: filtered.filter(dispute => dispute.status === "Open"),
    },
    {
      title: "Waiting on customer",
      note: "A reply is outstanding",
      records: filtered.filter(
        dispute => dispute.status === "Waiting on customer"
      ),
    },
    {
      title: "Resolved",
      note: "Closed with a recorded outcome",
      records: filtered.filter(dispute => dispute.status === "Resolved"),
    },
  ];
  return (
    <div className="op-page">
      <PageHeading
        eyebrow="OUTCOMES"
        title="Disputes"
        description="Make room for a fair answer: show the invoice, the amount in question and the next decision."
        actions={
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search disputes…"
          />
        }
      />
      <div className="op-board-grid op-dispute-grid">
        {groups.map(group => (
          <Panel
            key={group.title}
            className={`op-board-column ${group.title === "Open" ? "open" : ""}`}
            title={group.title}
            description={group.note}
            action={
              <Badge
                tone={
                  group.title === "Resolved"
                    ? "success"
                    : group.title === "Open"
                      ? "age-3"
                      : "age-1"
                }
              >
                {group.records.length}
              </Badge>
            }
          >
            {group.records.length ? (
              <div className="op-board-list">
                {group.records.map(dispute => (
                  <DisputeCard
                    key={dispute.id}
                    data={data}
                    dispute={dispute}
                    onResolve={() => act("resolve-dispute", { id: dispute.id })}
                    busy={busy}
                  />
                ))}
              </div>
            ) : (
              <OperationEmpty
                title={`No ${group.title.toLowerCase()} disputes`}
                description="Disputes will appear here when a customer needs an answer."
              />
            )}
          </Panel>
        ))}
      </div>
    </div>
  );
}

function csvRows(text: string) {
  const lines = text.split(/\r?\n/).filter(line => line.trim());
  if (!lines.length) return [] as ImportRow[];
  const parse = (line: string) => {
    const cells: string[] = [];
    let cell = "";
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
      const character = line[i];
      if (character === '"') quoted = !quoted;
      else if (character === "," && !quoted) {
        cells.push(cell.trim());
        cell = "";
      } else cell += character;
    }
    cells.push(cell.trim());
    return cells;
  };
  const headers = parse(lines[0]).map(header =>
    header.toLowerCase().replace(/\s+/g, "_")
  );
  return lines.slice(1).map(line =>
    parse(line).reduce<ImportRow>((row, value, index) => {
      row[headers[index] || `column_${index + 1}`] = value;
      return row;
    }, {})
  );
}
function parseImportedMoney(value: string) {
  const numeric = Number(value.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(numeric) ? Math.round(numeric * 100) : 0;
}

export function ImportsPage() {
  const { act, busy } = useWorkspace();
  const [kind, setKind] = useState("Invoices");
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [message, setMessage] = useState("");
  const [connectorState, setConnectorState] = useState<Record<string, string>>(
    {}
  );
  const connectors = [
    {
      name: "Tally export",
      key: "Tally",
      description:
        "Import invoices, customers and receipts from a file export.",
    },
    {
      name: "Zoho Books",
      key: "Zoho Books",
      description: "Simulated sync for open invoices and customer receipts.",
    },
    {
      name: "QuickBooks",
      key: "QuickBooks",
      description: "Simulated sync for the latest receivables ledger.",
    },
    {
      name: "Bank statement",
      key: "Bank statement",
      description: "Simulated credit-line sync for reconciliation.",
    },
  ];
  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = csvRows(String(reader.result || ""));
      setRows(parsed);
      setMessage(
        parsed.length
          ? `${parsed.length} rows parsed in your browser. Review the preview before importing.`
          : "No data rows found. Check that the file has a header row and comma-separated values."
      );
    };
    reader.readAsText(file);
  };
  const submitImport = async () => {
    if (!rows.length) return;
    setMessage("Sending the parsed rows to the workspace…");
    await act("import", { rows, kind: kind.toLowerCase() });
    setMessage(
      `Review the import result in your workspace notifications. ${rows.length} source rows from ${fileName || "the selected file"} were submitted for validation.`
    );
  };
  return (
    <div className="op-page">
      <PageHeading
        eyebrow="DATA IN"
        title="Imports"
        description="Bring in a statement or ledger export with a visible preview before anything reaches the books."
        actions={
          <label className="bk-button primary op-upload-button">
            <Upload size={15} />
            Choose CSV
            <input type="file" accept=".csv,text/csv" onChange={onFile} />
          </label>
        }
      />
      <div className="op-import-grid">
        <Panel
          className="op-import-panel"
          title="Prepare an import"
          description="CSV is parsed locally first. Amounts preview as integer paise in the request payload."
        >
          <div className="op-import-controls">
            <label htmlFor="import-kind">Data type</label>
            <select
              id="import-kind"
              value={kind}
              onChange={event => setKind(event.target.value)}
            >
              <option>Invoices</option>
              <option>Customers</option>
              <option>Receipts</option>
              <option>Bank statement</option>
            </select>
            <div className="op-file-state">
              {fileName ? (
                <>
                  <FileText size={16} />
                  <span>
                    <strong>{fileName}</strong>
                    <small>{rows.length} data rows ready</small>
                  </span>
                  <button
                    type="button"
                    aria-label="Clear selected file"
                    onClick={() => {
                      setRows([]);
                      setFileName("");
                      setMessage("");
                    }}
                  >
                    <X size={15} />
                  </button>
                </>
              ) : (
                <>
                  <ArrowDownToLine size={16} />
                  <span>
                    <strong>No file selected</strong>
                    <small>Use a CSV with a header row.</small>
                  </span>
                </>
              )}
            </div>
            {rows.length > 0 && (
              <Button
                variant="primary"
                onClick={submitImport}
                disabled={busy}
                loading={busy}
              >
                <Upload size={15} />
                Send import request
              </Button>
            )}
            {message && (
              <InlineNote
                tone={message.includes("does not accept") ? "age-1" : "neutral"}
              >
                {message}
              </InlineNote>
            )}
          </div>
        </Panel>
        <Panel
          className="op-import-panel"
          title="Connector sync"
          description="These adapters are simulated; no external accounting or bank credentials are used."
        >
          <div className="op-connector-list">
            {connectors.map(connector => (
              <div className="op-connector-card" key={connector.key}>
                <div>
                  <div className="op-connector-title">
                    <strong>{connector.name}</strong>
                    <Badge tone="neutral">Simulated</Badge>
                  </div>
                  <p>{connector.description}</p>
                  <RecordMeta>
                    {connectorState[connector.key] ||
                      "Not synced in this session"}
                  </RecordMeta>
                </div>
                <Button
                  variant="secondary"
                  onClick={async () => {
                    setConnectorState(state => ({
                      ...state,
                      [connector.key]: "Syncing…",
                    }));
                    await act("sync", { connector: connector.key });
                    setConnectorState(state => ({
                      ...state,
                      [connector.key]: "Sync requested",
                    }));
                  }}
                  disabled={busy}
                >
                  <RefreshCw size={15} />
                  Sync now
                </Button>
              </div>
            ))}
          </div>
        </Panel>
      </div>
      {rows.length ? (
        <Panel
          className="op-preview-panel"
          title="Import preview"
          description="First five rows only. This is a browser-side parse, not a database write."
        >
          <div className="table-wrap">
            <table className="data-table op-table">
              <thead>
                <tr>
                  {Object.keys(rows[0])
                    .slice(0, 6)
                    .map(key => (
                      <th key={key}>{key.replace(/_/g, " ")}</th>
                    ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 5).map((row, index) => (
                  <tr key={index}>
                    {Object.entries(row)
                      .slice(0, 6)
                      .map(([key, value]) => (
                        <td
                          key={key}
                          className={
                            /amount|total|value|paise/i.test(key)
                              ? "right op-mono"
                              : ""
                          }
                        >
                          {/amount|total|value/i.test(key)
                            ? money(parseImportedMoney(value))
                            : value || "—"}
                        </td>
                      ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : (
        <Panel className="op-import-empty">
          <OperationEmpty
            title="Start with a real export"
            description="Choose a CSV to see validation-friendly rows before you send an import request."
            action={
              <label className="bk-button secondary op-upload-button">
                <Upload size={15} />
                Choose CSV
                <input type="file" accept=".csv,text/csv" onChange={onFile} />
              </label>
            }
          />
        </Panel>
      )}
    </div>
  );
}

const defaultSteps: SequenceStep[] = [
  {
    id: "heads-up",
    offset: "-3 days",
    channel: "WhatsApp",
    purpose: "Friendly heads-up with the amount and due date",
    active: true,
  },
  {
    id: "due-today",
    offset: "Due date",
    channel: "WhatsApp",
    purpose: "Due today, payment details and portal link",
    active: true,
  },
  {
    id: "polite",
    offset: "+3 days",
    channel: "WhatsApp + email",
    purpose: "Ask if anything is holding the payment up",
    active: true,
  },
  {
    id: "voice",
    offset: "+15 days",
    channel: "Voice",
    purpose: "Confirm receipt and ask for a date",
    active: true,
  },
  {
    id: "firm",
    offset: "+30 days",
    channel: "Email + WhatsApp",
    purpose: "Factual reminder and collector task",
    active: true,
  },
  {
    id: "owner-review",
    offset: "+60 days",
    channel: "Task only",
    purpose: "Owner decides the next respectful step",
    active: false,
  },
];
function loadSequence() {
  try {
    const value = localStorage.getItem("baaki-sequence-steps");
    return value ? (JSON.parse(value) as SequenceStep[]) : defaultSteps;
  } catch {
    return defaultSteps;
  }
}

export function SequencesPage() {
  const { act, busy } = useWorkspace();
  const [steps, setSteps] = useState<SequenceStep[]>(loadSequence);
  const [saved, setSaved] = useState(false);
  const updateStep = (
    id: string,
    field: keyof SequenceStep,
    value: string | boolean
  ) => {
    setSaved(false);
    setSteps(current =>
      current.map(step => (step.id === id ? { ...step, [field]: value } : step))
    );
  };
  const saveSteps = async () => {
    await act("update-sequence", { steps });
  };
  return (
    <div className="op-page">
      <PageHeading
        eyebrow="AUTOMATION"
        title="Sequences"
        description="Edit the ladder without losing the fair-collection guard: no Sunday messages, no opted-out channels and no false urgency."
        actions={
          <>
            <Button variant="secondary" onClick={() => setSteps(defaultSteps)}>
              <RefreshCw size={15} />
              Restore default
            </Button>
            <Button variant="primary" onClick={saveSteps} disabled={busy}>
              <Check size={15} />
              Save ladder
            </Button>
          </>
        }
      />
      {saved && (
        <InlineNote tone="success">
          <CheckCircle2 size={15} />
          Your follow-up ladder has been saved to this workspace.
        </InlineNote>
      )}
      <div className="op-sequence-layout">
        <Panel
          className="op-sequence-editor"
          title="Default follow-up ladder"
          description="Offsets are measured from the invoice due date. Inactive steps remain visible for review."
        >
          <div className="op-sequence-list">
            {steps.map((step, index) => (
              <div
                className={`op-sequence-step ${step.active ? "" : "inactive"}`}
                key={step.id}
              >
                <div className="op-step-rail">
                  <span>{index + 1}</span>
                  {index < steps.length - 1 && <i />}
                </div>
                <div className="op-step-fields">
                  <div className="op-step-topline">
                    <div>
                      <label htmlFor={`offset-${step.id}`}>When</label>
                      <input
                        id={`offset-${step.id}`}
                        value={step.offset}
                        onChange={event =>
                          updateStep(step.id, "offset", event.target.value)
                        }
                      />
                    </div>
                    <div>
                      <label htmlFor={`channel-${step.id}`}>Channel</label>
                      <select
                        id={`channel-${step.id}`}
                        value={step.channel}
                        onChange={event =>
                          updateStep(step.id, "channel", event.target.value)
                        }
                      >
                        <option>WhatsApp</option>
                        <option>Email</option>
                        <option>WhatsApp + email</option>
                        <option>Voice</option>
                        <option>Task only</option>
                      </select>
                    </div>
                    <label className="op-toggle">
                      <input
                        type="checkbox"
                        checked={step.active}
                        onChange={event =>
                          updateStep(step.id, "active", event.target.checked)
                        }
                      />
                      <span>{step.active ? "Active" : "Paused"}</span>
                    </label>
                  </div>
                  <label htmlFor={`purpose-${step.id}`}>Purpose and tone</label>
                  <input
                    id={`purpose-${step.id}`}
                    value={step.purpose}
                    onChange={event =>
                      updateStep(step.id, "purpose", event.target.value)
                    }
                  />
                </div>
                <Pencil size={15} className="op-step-edit" />
              </div>
            ))}
          </div>
        </Panel>
        <Panel
          className="op-sequence-preview"
          title="Guardrails"
          description="Every step is checked before it enters the simulated outbox."
        >
          <div className="op-guard-list">
            <div>
              <CheckCircle2 size={17} />
              <span>
                <strong>Contact window</strong>
                <small>9 am–7 pm, never on Sundays or holidays</small>
              </span>
            </div>
            <div>
              <CheckCircle2 size={17} />
              <span>
                <strong>Promise pause</strong>
                <small>Active promises move reminders out of the queue</small>
              </span>
            </div>
            <div>
              <CheckCircle2 size={17} />
              <span>
                <strong>Channel opt-outs</strong>
                <small>Only listed, opted-in contacts are eligible</small>
              </span>
            </div>
            <div>
              <CheckCircle2 size={17} />
              <span>
                <strong>Weekly limit</strong>
                <small>Up to three touches per customer by default</small>
              </span>
            </div>
          </div>
          <div className="op-ladder-summary">
            <span>Active steps</span>
            <strong>
              {steps.filter(step => step.active).length}{" "}
              <small>of {steps.length}</small>
            </strong>
          </div>
          <div className="op-test-send">
            <span>
              <Play size={15} />
              <strong>Preview only</strong>
              <small>No messages are sent from this screen.</small>
            </span>
            <Button variant="ghost" onClick={() => setSaved(false)}>
              Review changes
            </Button>
          </div>
        </Panel>
      </div>
    </div>
  );
}

export function CallsPage() {
  const { data } = useWorkspace();
  const calls = recordsAt<LooseRecord>(data, "calls");
  const voiceConversations = data.conversations.filter(
    conversation =>
      conversation.channel.toLowerCase().includes("voice") ||
      conversation.channel.toLowerCase().includes("call")
  );
  return (
    <div className="op-page">
      <PageHeading
        eyebrow="VOICE"
        title="Calls"
        description="Review simulated voice outcomes and the promises or disputes captured from them."
        actions={
          <Button
            variant="secondary"
            onClick={() => window.location.assign("/app/sequences")}
          >
            <ArrowRight size={15} />
            Review voice steps
          </Button>
        }
      />
      {calls.length || voiceConversations.length ? (
        <Panel
          className="op-calls-panel"
          title="Call activity"
          description="Transcripts and outcomes stay attached to the customer record."
        >
          <div className="op-call-list">
            {calls.map(call => (
              <article className="op-call-card" key={String(call.id)}>
                <div className="op-call-icon">
                  <Phone size={17} />
                </div>
                <div>
                  <CustomerLine
                    data={data}
                    customerId={textValue(call.customerId)}
                  />
                  <p>{textValue(call.summary, "Simulated call completed.")}</p>
                  <RecordMeta>
                    {textValue(call.outcome, "Outcome captured")} ·{" "}
                    {textValue(call.startedAt, "No date")}
                  </RecordMeta>
                </div>
                <Badge tone="neutral">Simulated</Badge>
              </article>
            ))}
            {voiceConversations.map(conversation => (
              <article className="op-call-card" key={conversation.id}>
                <div className="op-call-icon">
                  <Phone size={17} />
                </div>
                <div>
                  <CustomerLine
                    data={data}
                    customerId={conversation.customerId}
                  />
                  <p>
                    {conversation.messages[conversation.messages.length - 1]
                      ?.text || "Voice conversation ready for review."}
                  </p>
                  <RecordMeta>
                    {conversation.channel} ·{" "}
                    {conversation.intent || "Needs review"}
                  </RecordMeta>
                </div>
                <Badge tone="neutral">Conversation</Badge>
              </article>
            ))}
          </div>
        </Panel>
      ) : (
        <Panel className="op-call-empty">
          <OperationEmpty
            title="No calls logged yet"
            description="Voice steps are simulated and will show here with a transcript when a call outcome is available."
            action={
              <Button
                variant="secondary"
                onClick={() => window.location.assign("/app/sequences")}
              >
                <Phone size={15} />
                Review voice sequence
              </Button>
            }
          />
        </Panel>
      )}
    </div>
  );
}

export default InboxPage;
