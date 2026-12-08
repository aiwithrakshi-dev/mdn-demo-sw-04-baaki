/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import ErrorBoundary from "./components/ErrorBoundary";
import DeveloperCredit from "./components/DeveloperCredit";
import Shell from "./app/Shell";
import { WorkspaceProvider } from "./app/WorkspaceContext";
const InvitePage = lazy(() => import("./features/InvitePage"));
const Dashboard = lazy(() => import("./features/Dashboard"));
const ReceivablesPage = lazy(() =>
  import("./features/Receivables").then(m => ({ default: m.ReceivablesPage }))
);
const CustomersPage = lazy(() =>
  import("./features/Receivables").then(m => ({ default: m.CustomersPage }))
);
const CustomerPage = lazy(() =>
  import("./features/Receivables").then(m => ({ default: m.CustomerPage }))
);
const InvoicePage = lazy(() =>
  import("./features/Receivables").then(m => ({ default: m.InvoicePage }))
);
const ForecastPage = lazy(() =>
  import("./features/Insights").then(m => ({ default: m.ForecastPage }))
);
const ReportsPage = lazy(() =>
  import("./features/Insights").then(m => ({ default: m.ReportsPage }))
);
const ActivityPage = lazy(() =>
  import("./features/Insights").then(m => ({ default: m.ActivityPage }))
);
const SettingsPage = lazy(() =>
  import("./features/SystemPages").then(m => ({ default: m.SettingsPage }))
);
const OnboardingPage = lazy(() =>
  import("./features/SystemPages").then(m => ({ default: m.OnboardingPage }))
);
const DesignSystemPage = lazy(() =>
  import("./features/SystemPages").then(m => ({ default: m.DesignSystemPage }))
);
const AdminPage = lazy(() =>
  import("./features/SystemPages").then(m => ({ default: m.AdminPage }))
);
const LandingPage = lazy(() =>
  import("./features/PublicPages").then(m => ({ default: m.LandingPage }))
);
const AuthPage = lazy(() =>
  import("./features/PublicPages").then(m => ({ default: m.AuthPage }))
);
const PortalPage = lazy(() =>
  import("./features/PublicPages").then(m => ({ default: m.PortalPage }))
);
const LegalPage = lazy(() =>
  import("./features/PublicPages").then(m => ({ default: m.LegalPage }))
);
const InboxPage = lazy(() =>
  import("./features/Operations").then(m => ({ default: m.InboxPage }))
);
const PaymentsPage = lazy(() =>
  import("./features/Operations").then(m => ({ default: m.PaymentsPage }))
);
const ReconcilePage = lazy(() =>
  import("./features/Operations").then(m => ({ default: m.ReconcilePage }))
);
const PromisesPage = lazy(() =>
  import("./features/Operations").then(m => ({ default: m.PromisesPage }))
);
const DisputesPage = lazy(() =>
  import("./features/Operations").then(m => ({ default: m.DisputesPage }))
);
const ImportsPage = lazy(() =>
  import("./features/Operations").then(m => ({ default: m.ImportsPage }))
);
const SequencesPage = lazy(() =>
  import("./features/Operations").then(m => ({ default: m.SequencesPage }))
);
const CallsPage = lazy(() =>
  import("./features/Operations").then(m => ({ default: m.CallsPage }))
);
import "./styles/receivables.css";
import "./styles/insights.css";
import "./styles/developer-credit.css";
function WorkspaceRoutes() {
  return (
    <WorkspaceProvider>
      <Shell>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/app" element={<Dashboard />} />
          <Route path="/app/onboarding" element={<OnboardingPage />} />
          <Route path="/app/receivables" element={<ReceivablesPage />} />
          <Route path="/app/invoices/:id" element={<InvoicePage />} />
          <Route path="/app/customers" element={<CustomersPage />} />
          <Route path="/app/customers/:id" element={<CustomerPage />} />
          <Route path="/app/inbox" element={<InboxPage />} />
          <Route path="/app/inbox/:id" element={<InboxPage />} />
          <Route path="/app/calls" element={<CallsPage />} />
          <Route path="/app/calls/:id" element={<CallsPage />} />
          <Route path="/app/promises" element={<PromisesPage />} />
          <Route path="/app/disputes" element={<DisputesPage />} />
          <Route path="/app/payments" element={<PaymentsPage />} />
          <Route path="/app/reconcile" element={<ReconcilePage />} />
          <Route path="/app/forecast" element={<ForecastPage />} />
          <Route path="/app/reports" element={<ReportsPage />} />
          <Route path="/app/activity" element={<ActivityPage />} />
          <Route path="/app/sequences" element={<SequencesPage />} />
          <Route path="/app/sequences/:id" element={<SequencesPage />} />
          <Route path="/app/imports" element={<ImportsPage />} />
          <Route path="/app/settings/*" element={<SettingsPage />} />
          <Route path="/app/design-system" element={<DesignSystemPage />} />
          <Route path="/admin/*" element={<AdminPage />} />
          <Route
            path="*"
            element={
              <div className="empty-state">
                <h1>This page isn’t in the ledger.</h1>
                <p>Let’s get back to a clear next step.</p>
                <Link className="bk-button primary" to="/app">
                  Back to dashboard
                </Link>
              </div>
            }
          />
        </Routes>
      </Shell>
    </WorkspaceProvider>
  );
}
export default function App() {
  useEffect(() => {
    document.documentElement.classList.toggle(
      "dark",
      localStorage.getItem("baaki-theme") === "dark"
    );
  }, []);
  return (
    <ErrorBoundary>
      <TooltipProvider>
        <BrowserRouter>
          <div className="developer-credit-route">
            <Suspense
              fallback={
                <div className="app-loading">
                  <div className="logo-mark">b</div>
                  <p>Opening your accounts desk…</p>
                </div>
              }
            >
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/welcome" element={<LandingPage />} />
                <Route path="/login" element={<AuthPage />} />
                <Route path="/signup" element={<AuthPage mode="signup" />} />
                <Route
                  path="/forgot-password"
                  element={<AuthPage mode="forgot" />}
                />
                <Route
                  path="/reset-password/:token"
                  element={<AuthPage mode="reset" />}
                />
                <Route path="/invite/:token" element={<InvitePage />} />
                <Route path="/a/:token" element={<PortalPage />} />
                <Route path="/privacy" element={<LegalPage />} />
                <Route path="/terms" element={<LegalPage kind="terms" />} />
                <Route path="*" element={<WorkspaceRoutes />} />
              </Routes>
            </Suspense>
            <DeveloperCredit />
          </div>
        </BrowserRouter>
        <Toaster position="bottom-right" richColors closeButton />
      </TooltipProvider>
    </ErrorBoundary>
  );
}
