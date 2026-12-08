/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { useState, type ReactNode, type ButtonHTMLAttributes } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
  Check,
  Clock,
  AlertCircle,
  Inbox,
  Loader2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { money, bucketIndex, type Invoice } from "@/lib/baaki";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./dialog";
export function Button({
  children,
  variant = "secondary",
  className = "",
  loading = false,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  loading?: boolean;
}) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={`bk-button ${variant} ${className}`}
    >
      {loading && <Loader2 size={15} className="spin" />}
      {children}
    </button>
  );
}
export function IconButton({
  children,
  label,
  onClick,
  className = "",
}: {
  children: ReactNode;
  label: string;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      className={"icon-button " + className}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={"badge " + tone}>{children}</span>;
}
export function StatusPill({ status }: { status: string }) {
  const low = status.toLowerCase();
  const paid = ["paid", "verified", "kept", "matched"].includes(low);
  const broken = ["broken", "rejected"].includes(low);
  return (
    <Badge
      tone={
        paid
          ? "success"
          : broken
            ? "age-3"
            : low.includes("overdue")
              ? "age-1"
              : "neutral"
      }
    >
      {paid ? (
        <Check size={12} />
      ) : broken ? (
        <AlertCircle size={12} />
      ) : (
        <Clock size={12} />
      )}{" "}
      {status}
    </Badge>
  );
}
export function Money({
  amount,
  compact = false,
}: {
  amount: number;
  compact?: boolean;
}) {
  return (
    <span className="money" title={money(amount)}>
      {money(amount, compact)}
    </span>
  );
}
export function Panel({
  title,
  description,
  action,
  children,
  className = "",
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={"panel " + className}>
      {title && (
        <div className="panel-heading">
          <div>
            <h2>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
export function TextLink({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  return (
    <Link className="text-link" to={to}>
      {children}
      <ChevronRight size={14} />
    </Link>
  );
}
export function RiskMeter({ value }: { value: number }) {
  const tone = value <= 30 ? "low" : value <= 60 ? "watch" : "high";
  return (
    <span className={"risk " + tone}>
      <span className="risk-bars">
        {[1, 2, 3, 4, 5].map(n => (
          <i key={n} className={n <= Math.ceil(value / 20) ? "filled" : ""} />
        ))}
      </span>
      {value <= 30 ? "Low" : value <= 60 ? "Watch" : "High"}
    </span>
  );
}
export function AgeBadge({ days }: { days: number }) {
  return (
    <Badge
      tone={"age-" + (days <= 30 ? 1 : days <= 60 ? 2 : days <= 90 ? 3 : 4)}
    >
      {days ? `${days} days overdue` : "Current"}
    </Badge>
  );
}
export function AgingStrip({
  invoices,
  showHeading = true,
}: {
  invoices: Invoice[];
  showHeading?: boolean;
}) {
  const values = [0, 0, 0, 0, 0];
  invoices.forEach(i => (values[bucketIndex(i)] += i.outstanding));
  const total = values.reduce((a, b) => a + b, 0);
  const labels = [
    "Current",
    "1–30 days",
    "31–60 days",
    "61–90 days",
    "90+ days",
  ];
  return (
    <div className="aging-content">
      {showHeading && (
        <div className="aging-top">
          <h2>Outstanding by age</h2>
          <span>Know where your money stands</span>
        </div>
      )}
      <div
        className="aging-strip"
        role="img"
        aria-label={values.map((v, i) => labels[i] + " " + money(v)).join(", ")}
      >
        {values.map((v, i) => (
          <div
            key={i}
            className={"age-segment segment-" + i}
            style={{ flex: Math.max(v, 1) }}
            title={labels[i] + ": " + money(v)}
          />
        ))}
      </div>
      <div className="aging-labels">
        {values.map((v, i) => (
          <div key={i}>
            <span className="age-label">
              <i className={"dot segment-" + i} />
              {labels[i]}
            </span>
            <strong>{money(v, true)}</strong>
            <span className="aging-percent">
              {total ? Math.round((v / total) * 100) : 0}% of outstanding
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
export function Kpi({
  title,
  value,
  change,
  sub,
  positive = true,
  points,
  comparisonLabel = "vs. last month",
}: {
  title: string;
  value: ReactNode;
  change: string;
  sub: string;
  positive?: boolean;
  points: number[];
  comparisonLabel?: string;
}) {
  return (
    <div className="kpi">
      <div className="kpi-title">
        {title}
        <span className="tiny-info" title={sub}>
          i
        </span>
      </div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-foot">
        <span className={positive ? "positive" : "muted"}>
          {comparisonLabel === "vs. last month" ? (
            positive ? (
              <ArrowDownRight size={13} />
            ) : (
              <ArrowUpRight size={13} />
            )
          ) : null}{" "}
          {change}
        </span>
        <span>{comparisonLabel}</span>
      </div>
      <svg
        className={"sparkline " + (positive ? "positive" : "")}
        viewBox="0 0 100 35"
        data-description="Distribution of current portfolio by date; not historical account balance"
        aria-hidden="true"
      >
        <polyline
          points={points
            .map((v, i) => `${i * (100 / (points.length - 1))},${35 - v}`)
            .join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
      </svg>
    </div>
  );
}
export function EmptyState({
  title = "All settled for now",
  description = "There are no records in this view. Try another filter.",
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <Inbox size={28} strokeWidth={1.2} />
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="bk-dialog">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {description || "Make an update to your receivables workspace."}
          </DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
export function Tabs({
  items,
  value,
  onChange,
}: {
  items: string[];
  value: string;
  onChange: (s: string) => void;
}) {
  return (
    <div className="bk-tabs" role="tablist">
      {items.map(s => (
        <button
          key={s}
          role="tab"
          aria-selected={value === s}
          className={value === s ? "active" : ""}
          onClick={() => onChange(s)}
        >
          {s}
        </button>
      ))}
    </div>
  );
}
export function SearchInput({
  value,
  onChange,
  placeholder = "Search customers or invoices…",
}: {
  value: string;
  onChange: (s: string) => void;
  placeholder?: string;
}) {
  return (
    <input
      className="search-input"
      aria-label={placeholder}
      placeholder={placeholder}
      value={value}
      onChange={e => onChange(e.target.value)}
    />
  );
}
