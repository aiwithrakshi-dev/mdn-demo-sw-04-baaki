/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { useEffect, useState, type ReactNode } from "react";
import { NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  Users,
  MessageSquare,
  Handshake,
  Flag,
  Landmark,
  ChartNoAxesCombined,
  ListTree,
  ArrowDownToLine,
  ChartPie,
  Settings,
  ChevronDown,
  ChevronsUpDown,
  Search,
  Bell,
  HelpCircle,
  ArrowUpRight,
  X,
  Command,
  Menu,
  Sun,
  Moon,
  LogOut,
  CheckCheck,
  PanelLeftClose,
  PanelLeftOpen,
  ReceiptText,
} from "lucide-react";
import { APP_NAME, api, money, dpd } from "@/lib/baaki";
import { useWorkspace } from "./WorkspaceContext";
import { IconButton, Modal, Button, Badge } from "@/components/ui/baaki";
import { toast } from "sonner";
const nav = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard },
  { to: "/app/receivables", label: "Receivables", icon: FileText },
  { to: "/app/customers", label: "Customers", icon: Users },
  { to: "/app/inbox", label: "Inbox", icon: MessageSquare, badge: "6" },
  { to: "/app/promises", label: "Promises", icon: Handshake },
  { to: "/app/disputes", label: "Disputes", icon: Flag, badge: "5" },
  { to: "/app/payments", label: "Payments", icon: Landmark },
  { to: "/app/forecast", label: "Forecast", icon: ChartNoAxesCombined },
  { to: "/app/sequences", label: "Sequences", icon: ListTree, divider: true },
  { to: "/app/imports", label: "Imports", icon: ArrowDownToLine },
  { to: "/app/reports", label: "Reports", icon: ChartPie },
  { to: "/app/settings", label: "Settings", icon: Settings },
];
export function Brand() {
  return (
    <Link to="/" className="brand" aria-label={APP_NAME + " home"}>
      <span className="brand-symbol">
        <ReceiptText size={24} strokeWidth={1.7} />
        <span />
      </span>
      <span>
        baaki<span className="brand-period">.</span>
      </span>
    </Link>
  );
}
export default function Shell({ children }: { children: ReactNode }) {
  const { data, user } = useWorkspace();
  const location = useLocation();
  const navigate = useNavigate();
  const [banner, setBanner] = useState(!sessionStorage.getItem("hide-demo"));
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState("");
  const [notifications, setNotifications] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [collapse, setCollapse] = useState(false);
  const [workspace, setWorkspace] = useState(false);
  const [account, setAccount] = useState(false);
  const [dark, setDark] = useState(
    document.documentElement.classList.contains("dark")
  );
  const overdue = data.invoices
    .filter(i => dpd(i.dueDate) > 0)
    .reduce((a, i) => a + i.outstanding, 0);
  const active = nav.find(n =>
    n.to === "/app"
      ? ["/", "/app"].includes(location.pathname)
      : location.pathname.startsWith(n.to)
  );
  useEffect(() => {
    const cb = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setSearch(v => !v);
      }
    };
    window.addEventListener("keydown", cb);
    return () => window.removeEventListener("keydown", cb);
  }, []);
  useEffect(() => {
    setMobile(false);
    document.title = `${active?.label || "Workspace"} · ${APP_NAME}`;
  }, [location.pathname]);
  function theme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("baaki-theme", next ? "dark" : "light");
  }
  return (
    <div
      className={
        "app-shell " +
        (collapse ? "collapsed " : "") +
        (mobile ? "mobile-open" : "")
      }
    >
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      {mobile && (
        <button
          className="mobile-shade"
          aria-label="Close menu"
          onClick={() => setMobile(false)}
        />
      )}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Brand />
          <IconButton
            label={collapse ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapse(v => !v)}
          >
            {collapse ? (
              <PanelLeftOpen size={16} />
            ) : (
              <PanelLeftClose size={16} />
            )}
          </IconButton>
        </div>
        <div className="org-switch">
          <button onClick={() => setWorkspace(v => !v)} className="org-button">
            <span className="org-avatar">
              {data.org.name
                .split(" ")
                .map(s => s[0])
                .slice(0, 2)
                .join("")}
            </span>
            <span className="org-name">
              <strong>{data.org.name}</strong>
              <span>{data.org.city} workspace</span>
            </span>
            <ChevronsUpDown size={13} />
          </button>
          {workspace && (
            <div className="workspace-pop">
              <p>Demo workspaces</p>
              {[
                "Kaveri Agro Traders",
                "Nandi Packaging Works",
                "Brightline Studio",
              ].map((n, i) => (
                <button
                  key={n}
                  onClick={() => {
                    navigate("/login?account=" + i);
                    setWorkspace(false);
                  }}
                >
                  {n}
                  <ArrowUpRight size={13} />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {nav.map(n => (
            <div key={n.to} className={n.divider ? "nav-divider" : ""}>
              <NavLink
                to={n.to}
                end={n.to === "/app"}
                className={({ isActive }) =>
                  (isActive || (n.to === "/app" && location.pathname === "/")
                    ? "active "
                    : "") + "nav-item"
                }
              >
                <n.icon size={18} strokeWidth={1.6} />
                <span>{n.label}</span>
                {n.badge && (
                  <span
                    className={
                      "nav-count " + (n.label === "Inbox" ? "unread" : "")
                    }
                  >
                    {n.label === "Inbox"
                      ? data.conversations.filter(c => c.unread).length
                      : data.disputes.filter(d => d.status === "Open").length}
                  </span>
                )}
              </NavLink>
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-overdue">
            <span>
              <i />
              Overdue now
            </span>
            <strong>{money(overdue, true)}</strong>
            <small>Let’s get your dues settled.</small>
          </div>
          <Link className="help-link" to="/welcome#fair-collection">
            <HelpCircle size={17} /> Help & resources
            <ArrowUpRight size={13} />
          </Link>
          <button className="user-row" onClick={() => setAccount(v => !v)}>
            <span className="user-avatar">
              {user?.name
                ?.split(" ")
                .map(s => s[0])
                .slice(0, 2)
                .join("") || "RK"}
            </span>
            <span>
              <strong>{user?.name || "Raghav Kumar"}</strong>
              <small>{user?.role || "Owner · Product tour"}</small>
            </span>
            <ChevronsUpDown size={14} />
          </button>
          {account && (
            <div className="account-pop">
              <Link to="/app/settings/account">Account settings</Link>
              <Link to="/app/design-system">Design system</Link>
              <button onClick={theme}>
                {dark ? <Sun size={15} /> : <Moon size={15} />}Switch to{" "}
                {dark ? "light" : "dark"} mode
              </button>
              {user ? (
                <button
                  onClick={async () => {
                    await api("/auth/logout", {});
                    window.location.assign("/login");
                  }}
                >
                  <LogOut size={15} />
                  Sign out
                </button>
              ) : (
                <Link to="/login">Sign in to a demo account</Link>
              )}
            </div>
          )}
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="breadcrumb">
            <IconButton
              label="Open menu"
              className="mobile-menu"
              onClick={() => setMobile(true)}
            >
              <Menu size={20} />
            </IconButton>
            <span className="breadcrumb-workspace">
              Workspace<span>/</span>
            </span>
            <strong>{active?.label || "Account details"}</strong>
          </div>
          <div className="topbar-right">
            <button className="command-trigger" onClick={() => setSearch(true)}>
              <Search size={15} />
              <span>Search anything…</span>
              <kbd>⌘ K</kbd>
            </button>
            <span className="topbar-divider" />
            <IconButton label="Switch colour theme" onClick={theme}>
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </IconButton>
            <div className="notification-button">
              <IconButton
                label="Notifications"
                onClick={() => setNotifications(v => !v)}
              >
                <Bell size={18} />
              </IconButton>
              <i />
            </div>
            <button
              className="top-avatar"
              aria-label="Open account menu"
              onClick={() => setAccount(v => !v)}
            >
              RK
            </button>
          </div>
        </header>
        {banner && (
          <div className="demo-banner">
            <span>
              <span className="demo-label">DEMO</span> You’re exploring a demo
              workspace.
              <span className="banner-extra">
                {" "}
                All data is sample, all messages simulated.
              </span>
            </span>
            <div>
              <Link to="/app/settings/data">
                Reset any time in Settings <ArrowUpRight size={12} />
              </Link>
              <IconButton
                label="Dismiss demo banner"
                onClick={() => {
                  setBanner(false);
                  sessionStorage.setItem("hide-demo", "1");
                }}
              >
                <X size={14} />
              </IconButton>
            </div>
          </div>
        )}
        {notifications && (
          <div className="notifications-pop">
            <h3>
              You’re up to date <CheckCheck size={16} />
            </h3>
            {data.activity.slice(0, 4).map(a => (
              <p key={a.id}>
                {a.text}
                <small>{a.time}</small>
              </p>
            ))}
            <Link to="/app/activity" onClick={() => setNotifications(false)}>
              View all activity →
            </Link>
          </div>
        )}
        <main id="main" className="page-content">
          {children}
          <footer className="app-footer">
            <span>
              <span className="footer-dot" />
              Your accounts are in good hands.
            </span>
            <Link to="/welcome">
              Made for the way India does business <ArrowUpRight size={12} />
            </Link>
          </footer>
        </main>
      </div>
      <nav className="mobile-bottom" aria-label="Mobile navigation">
        {nav.slice(0, 4).map(n => (
          <NavLink key={n.to} to={n.to} end={n.to === "/app"}>
            <n.icon size={19} />
            <span>{n.label}</span>
          </NavLink>
        ))}
        <button onClick={() => setMobile(true)}>
          <Menu size={19} />
          <span>More</span>
        </button>
      </nav>
      <Modal
        open={search}
        onClose={() => setSearch(false)}
        title="Search your workspace"
        description="Find customers, invoices and conversations. Press Escape to close."
      >
        <div className="command-input">
          <Search size={18} />
          <input
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search customer names or invoice numbers…"
          />
        </div>
        <div className="command-results">
          {data.customers
            .filter(c => c.name.toLowerCase().includes(query.toLowerCase()))
            .slice(0, 5)
            .map(c => (
              <button
                key={c.id}
                onClick={() => {
                  navigate("/app/customers/" + c.id);
                  setSearch(false);
                }}
              >
                <Users size={16} />
                <span>
                  {c.name}
                  <small>{c.city}</small>
                </span>
                <span>{money(c.outstanding)}</span>
              </button>
            ))}
          {query &&
            data.invoices
              .filter(i => i.number.toLowerCase().includes(query.toLowerCase()))
              .slice(0, 4)
              .map(i => (
                <button
                  key={i.id}
                  onClick={() => {
                    navigate("/app/invoices/" + i.id);
                    setSearch(false);
                  }}
                >
                  <FileText size={16} />
                  <span>{i.number}</span>
                  <span>{money(i.outstanding)}</span>
                </button>
              ))}
        </div>
      </Modal>
    </div>
  );
}
