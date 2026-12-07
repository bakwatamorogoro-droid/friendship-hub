import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ChevronRight,
  HeartHandshake,
  Inbox,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { rememberStudentReg } from "@/lib/student-registration";

const ITEMS = [
  { key: "dashboard", to: "/students/dashboard", label: "Dashibodi", icon: LayoutDashboard },
  { key: "huduma", to: "/students/huduma", label: "Huduma", icon: Inbox },
  { key: "mikopo", to: "/students/mikopo", label: "Mikopo", icon: Landmark },
  { key: "misiba", to: "/students/misiba", label: "Misiba", icon: HeartHandshake },
  { key: "changamoto", to: "/students/changamoto", label: "Changamoto", icon: MessageSquare },
  { key: "account", to: "/students/account", label: "Mipangilio", icon: Settings },
] as const;

export type StudentAccountSection = (typeof ITEMS)[number]["key"];

type Profile = { name: string; registration: string };

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function ProfileCard({ profile }: { profile: Profile }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cyan-300/20 text-sm font-black text-cyan-100 ring-1 ring-cyan-200/25">
        {initialsOf(profile.name) || "M"}
      </span>
      <div className="min-w-0">
        <p className="break-words text-[13px] font-bold leading-snug text-white">{profile.name}</p>
        <p className="truncate font-mono text-[10px] tracking-wide text-cyan-100/65">
          {profile.registration}
        </p>
      </div>
    </div>
  );
}

function AccountNav({
  active,
  onNavigate,
}: {
  active: StudentAccountSection;
  onNavigate?: () => void;
}) {
  return (
    <nav className="space-y-1">
      {ITEMS.map(({ key, to, label, icon: Icon }) => (
        <Link
          key={key}
          to={to}
          resetScroll
          onClick={onNavigate}
          className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition ${
            active === key
              ? "bg-white text-cyan-950 shadow-[0_10px_24px_-16px_rgba(0,0,0,0.7)]"
              : "text-cyan-50/75 hover:bg-white/10 hover:text-white"
          }`}
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1 truncate">{label}</span>
          {active === key && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-cyan-700" />}
        </Link>
      ))}
    </nav>
  );
}

export function StudentAccountShell({
  active,
  children,
}: {
  active: StudentAccountSection;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profile, setProfile] = useState<Profile>({ name: "Mwanafunzi", registration: "" });

  useEffect(() => {
    document.title = "Akaunti Yangu — MUMSO Students";
  }, []);

  useEffect(() => {
    let alive = true;
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!alive) return;
      const meta = user?.user_metadata;
      if (!user || !meta?.registration_number) {
        navigate({ to: "/students/login", replace: true });
        return;
      }
      const registration = String(meta.registration_number);
      rememberStudentReg(registration);
      setProfile({
        name: String(meta.full_name ?? user.email ?? "Mwanafunzi"),
        registration,
      });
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
      <div className="flex min-h-screen items-center justify-center bg-[#f4fbfc]">
        <div className="text-center">
          <img
            src="/mumso-logo.jpg"
            alt="MUMSO"
            className="mx-auto h-14 w-14 rounded-2xl border border-cyan-100 bg-white object-contain p-1 shadow-lg"
          />
          <p className="mt-3 text-sm font-medium text-muted-foreground">Subiri kidogo...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_right,#dff7f9_0%,transparent_38%),#f6fbfc]">
      <header className="sticky top-0 z-40 border-b border-cyan-100/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 md:px-6">
          <Link to="/students/dashboard" resetScroll className="flex min-w-0 items-center gap-2.5">
            <img
              src="/mumso-logo.jpg"
              alt="MUMSO"
              className="h-9 w-9 rounded-xl border border-cyan-100 bg-white object-contain p-0.5 shadow-sm"
            />
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-700">
                MUMSO Students
              </span>
              <span className="block truncate text-sm font-black text-foreground">
                Akaunti Yangu
              </span>
            </span>
          </Link>

          <div className="hidden items-center gap-2 md:flex">
            <Link
              to="/"
              resetScroll
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-muted-foreground transition hover:bg-cyan-50 hover:text-cyan-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Tovuti
            </Link>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-muted-foreground transition hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" /> Toka
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="grid h-10 w-10 place-items-center rounded-xl border border-cyan-100 bg-white text-cyan-800 shadow-sm lg:hidden"
            aria-label="Fungua menyu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-5 md:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:py-7">
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-3">
            <div className="overflow-hidden rounded-[1.75rem] bg-[linear-gradient(165deg,#031b2b_0%,#06384f_48%,#0b5f7d_100%)] p-3.5 shadow-[0_28px_60px_-35px_rgba(8,47,73,0.65)]">
              <div className="px-1 pb-2 pt-1">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-200/80">
                  <ShieldCheck className="h-3.5 w-3.5" /> Akaunti ya Mwanafunzi
                </p>
              </div>
              <ProfileCard profile={profile} />
              <div className="mt-3">
                <AccountNav active={active} />
              </div>
            </div>
            <Link
              to="/"
              resetScroll
              className="flex items-center justify-center gap-1.5 rounded-2xl border border-cyan-100 bg-white px-3 py-2.5 text-xs font-semibold text-muted-foreground shadow-sm transition hover:border-cyan-300 hover:text-cyan-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Rudi kwenye tovuti
            </Link>
          </div>
        </aside>

        <main className="min-w-0">{children}</main>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Funga menyu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-sm"
          />
          <aside className="relative flex h-full w-[286px] max-w-[86vw] flex-col bg-[linear-gradient(175deg,#031b2b_0%,#06384f_45%,#0b5f7d_100%)] p-4 text-white shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img
                  src="/mumso-logo.jpg"
                  alt="MUMSO"
                  className="h-9 w-9 rounded-xl bg-white object-contain p-0.5"
                />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-200/80">
                    MUMSO Students
                  </p>
                  <p className="text-sm font-black">Akaunti Yangu</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-cyan-50"
                aria-label="Funga menyu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4">
              <ProfileCard profile={profile} />
            </div>
            <div className="mt-4 flex-1 overflow-y-auto">
              <AccountNav active={active} onNavigate={() => setMenuOpen(false)} />
            </div>
            <div className="mt-3 border-t border-white/10 pt-3">
              <Link
                to="/"
                resetScroll
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-cyan-50/75 transition hover:bg-white/10 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" /> Tovuti
              </Link>
              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-rose-200/85 transition hover:bg-rose-400/10 hover:text-rose-100"
              >
                <LogOut className="h-4 w-4" /> Toka
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
