/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Workspace, type User } from "@/lib/baaki";
import { toast } from "sonner";
type Context = {
  data: Workspace;
  user: User | null;
  act: (type: string, payload?: Record<string, unknown>) => Promise<boolean>;
  refresh: () => void;
  busy: boolean;
};
const Ctx = createContext<Context | null>(null);
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const auth = useQuery({
    queryKey: ["session"],
    queryFn: async () => {
      try {
        return await api<{ user: User | null }>("/auth/me");
      } catch {
        return { user: null };
      }
    },
    retry: false,
  });
  const user = auth.data?.user || null;
  const query = useQuery({
    queryKey: ["workspace", user?.email || "demo"],
    queryFn: () => api(user ? "/workspace" : "/demo"),
    enabled: !auth.isLoading,
  });
  useEffect(() => {
    const cb = () => {
      client.invalidateQueries({ queryKey: ["session"] });
      client.invalidateQueries({ queryKey: ["workspace"] });
    };
    window.addEventListener("baaki-auth", cb);
    return () => window.removeEventListener("baaki-auth", cb);
  }, [client]);
  async function act(type: string, payload: Record<string, unknown> = {}) {
    if (!user) {
      toast("Sign in to make changes", {
        description:
          "The product tour is read-only. Use a demo account to try this action.",
        action: {
          label: "Try demo",
          onClick: () => window.location.assign("/login"),
        },
      });
      return false;
    }
    setBusy(true);
    try {
      const data = await api("/actions", { type, ...payload });
      client.setQueryData(["workspace", user.email], data);
      toast.success(
        type === "confirm-match"
          ? "Payment verified. Accounts, settled."
          : type === "send-reminder"
            ? "Reminder added to the simulated outbox"
            : type === "sync"
              ? "Accounting sync complete"
              : "Workspace updated"
      );
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  if (query.isLoading || auth.isLoading)
    return (
      <div className="app-loading">
        <div className="logo-mark">b</div>
        <h2>Getting your accounts in order</h2>
        <div className="loading-line" />
      </div>
    );
  if (query.isError || !query.data)
    return (
      <div className="app-loading">
        <h2>We couldn’t load your workspace</h2>
        <p>{(query.error as Error)?.message}</p>
        <button className="bk-button primary" onClick={() => query.refetch()}>
          Try again
        </button>
      </div>
    );
  return (
    <Ctx.Provider
      value={{
        data: query.data,
        user,
        act,
        busy,
        refresh: () => query.refetch(),
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
export function useWorkspace() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("Workspace provider required");
  return ctx;
}
