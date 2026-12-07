import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  HeartHandshake,
  Inbox,
  Landmark,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { rememberStudentReg } from "@/lib/student-registration";

const ITEMS = [
  { key: "dashboard", to: "/students/dashboard", label: "Dashibodi", icon: LayoutDashboard },
  { key: "huduma", to: "/students/huduma", label: "Huduma za Wanafunzi", icon: Inbox },
  { key: "mikopo", to: "/students/mikopo", label: "Mikopo / HESLB", icon: Landmark },
  { key: "misiba", to: "/students/misiba", label: "Taarifa ya Misiba", icon: HeartHandshake },
  { key: "changamoto", to: "/students/changamoto", label: "Changamoto", icon: MessageSquare },
] as const;

export type StudentAccountSection = (typeof ITEMS)[number]["key"];

export function StudentAccountShell({
  active,
  children,
}: {
  active: StudentAccountSection;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!alive) return;
      const reg = user?.user_metadata?.registration_number;
      if (!reg) {
        navigate({ to: "/students/login", replace: true });
        return;
      }
      rememberStudentReg(String(reg));
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [navigate]);

  const logout = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/students", replace: true });
  };

  if (!ready) {
    return (
      <div className="page-shell flex min-h-[50vh] items-center justify-center">
        <p className="text-sm font-medium text-muted-foreground">Subiri kidogo...</p>
      </div>
    );
  }

  return (
    <div className="page-shell page-shell-wide py-8 md:py-10">
      <div className="grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-cyan-100 bg-white p-3 shadow-[0_18px_50px_-45px_rgba(8,145,178,0.5)]">
            <p className="flex items-center gap-2 px-2 py-1 text-xs font-bold uppercase tracking-[0.14em] text-cyan-700">
              <ShieldCheck className="h-4 w-4" /> Akaunti ya Mwanafunzi
            </p>
            <nav className="mt-3 flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
              {ITEMS.map(({ key, to, label, icon: Icon }) => (
                <Link
                  key={key}
                  to={to}
                  resetScroll
                  className={`flex min-w-0 shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-semibold leading-snug transition lg:text-sm ${
                    active === key
                      ? "bg-cyan-600 text-white shadow-sm"
                      : "text-foreground/75 hover:bg-cyan-50 hover:text-cyan-800"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap lg:whitespace-normal">{label}</span>
                </Link>
              ))}
            </nav>
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-cyan-50 pt-3">
              <Link
                to="/"
                resetScroll
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-muted-foreground transition hover:text-cyan-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Nyumbani
              </Link>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-muted-foreground transition hover:text-destructive"
              >
                <LogOut className="h-3.5 w-3.5" /> Toka
              </button>
            </div>
          </div>
        </aside>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
