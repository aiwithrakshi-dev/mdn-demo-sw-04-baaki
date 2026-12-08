/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ReceiptText, ArrowRight } from "lucide-react";
import { api, APP_NAME } from "@/lib/baaki";
import { Button } from "@/components/ui/baaki";
export default function InvitePage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function accept(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/auth/accept-invite", { token, name, password });
      window.dispatchEvent(new Event("baaki-auth"));
      navigate("/app");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="public-auth-page">
      <div className="public-container">
        <header className="public-auth-nav">
          <Link to="/" className="brand">
            <ReceiptText />
            {APP_NAME}
          </Link>
          <Link to="/login">Already have an account? Sign in</Link>
        </header>
        <section className="public-auth-form-wrap">
          <div className="public-auth-form-heading">
            <span className="public-eyebrow">
              A good accounts team starts here
            </span>
            <h1>Join your workspace.</h1>
            <p>
              This invitation is valid for seven days and can be used once.
              Existing members should sign in before accepting.
            </p>
          </div>
          <form className="public-form" onSubmit={accept}>
            <label>
              Your name
              <input
                autoComplete="name"
                required
                minLength={2}
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </label>
            <label>
              Password
              <input
                autoComplete="new-password"
                type="password"
                required
                minLength={8}
                pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,}"
                title="At least 8 characters including a letter and a number"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </label>
            {error && (
              <p
                role="alert"
                className="public-form-message public-form-message--error"
              >
                {error}
              </p>
            )}
            <Button type="submit" variant="primary" loading={busy}>
              Accept invitation
              <ArrowRight size={15} />
            </Button>
          </form>
        </section>
      </div>
    </main>
  );
}
