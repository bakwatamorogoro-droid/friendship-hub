import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowRight,
  BadgeCheck,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  GraduationCap,
  HeartHandshake,
  Inbox,
  Landmark,
  LoaderCircle,
  LogOut,
  Mail,
  MessageSquare,
  Search,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StudentAccountShell } from "@/components/student-account/StudentAccountShell";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { rememberStudentReg } from "@/lib/student-registration";
import {
  downloadReplyAttachment,
  trackRequests,
  type TrackedRequest,
} from "@/lib/tracking.functions";

export const Route = createFileRoute("/students/dashboard")({
  head: () => ({
    meta: [
      { title: "Akaunti Yangu — MUMSO Students" },
      {
        name: "description",
        content:
          "Dashibodi ya mwanafunzi: maombi yako, majibu ya viongozi, barua na hali ya kila ombi.",
      },
      { property: "og:title", content: "Akaunti Yangu — MUMSO Students" },
      { property: "og:description", content: "Maombi, majibu na barua zako za MUMSO mahali pamoja." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: StudentDashboardPage,
});

type StudentMeta = {
  full_name: string;
  registration_number: string;
  phone?: string;
  course?: string;
  year_of_study?: string;
  email?: string;
};

const SUBMIT_LINKS = [
  {
    to: "/students/huduma" as const,
    label: "Huduma za Wanafunzi",
    hint: "Taaluma, fedha, afya na ushauri",
    icon: Inbox,
    tone: "bg-cyan-50 text-cyan-700",
  },
  {
    to: "/students/mikopo" as const,
    label: "Mkopo / HESLB",
    hint: "Disbursement, allocation na appeal",
    icon: Landmark,
    tone: "bg-emerald-50 text-emerald-700",
  },
  {
    to: "/students/misiba" as const,
    label: "Taarifa ya Msiba",
    hint: "Toa taarifa na pokea pole",
    icon: HeartHandshake,
    tone: "bg-rose-50 text-rose-700",
  },
  {
    to: "/students/changamoto" as const,
    label: "Changamoto",
    hint: "Wasilisha changamoto yako",
    icon: MessageSquare,
    tone: "bg-amber-50 text-amber-700",
  },
];

const KIND_OPTIONS = [
  { value: "all", label: "Aina zote" },
  { value: "idara", label: "Huduma ya idara" },
  { value: "changamoto", label: "Changamoto" },
  { value: "mikopo", label: "Mkopo" },
  { value: "misiba", label: "Msiba" },
];

const STATUS_OPTIONS = [
  { value: "all", label: "Hali zote" },
  { value: "pending", label: "Limepokelewa" },
  { value: "reviewing", label: "Linapitiwa" },
  { value: "forwarded", label: "Limepelekwa" },
  { value: "approved", label: "Limekamilika" },
  { value: "rejected", label: "Limekataliwa" },
];

function statusInfo(status: string) {
  const map: Record<string, { label: string; className: string }> = {
    pending: { label: "Limepokelewa", className: "bg-amber-50 text-amber-700 ring-amber-200" },
    reviewing: { label: "Linapitiwa", className: "bg-sky-50 text-sky-700 ring-sky-200" },
    needs_correction: {
      label: "Linahitaji marekebisho",
      className: "bg-rose-50 text-rose-700 ring-rose-200",
    },
    forwarded: { label: "Limepelekwa", className: "bg-indigo-50 text-indigo-700 ring-indigo-200" },
    approved: { label: "Limekamilika", className: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
    completed: { label: "Limekamilika", className: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
    rejected: { label: "Limekataliwa", className: "bg-rose-50 text-rose-700 ring-rose-200" },
  };
  return map[status] ?? map.pending;
}

function StatusBadge({ status }: { status: string }) {
  const info = statusInfo(status);
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${info.className}`}>
      {info.label}
    </span>
  );
}

function descriptionOf(item: TrackedRequest) {
  return (
    item.fields.find((f) => f.key === "description" || f.key === "problem_description")?.value ?? ""
  );
}

function StudentDashboardPage() {
  const navigate = useNavigate();
  const track = useServerFn(trackRequests);
  const download = useServerFn(downloadReplyAttachment);
  const [student, setStudent] = useState<StudentMeta | null>(null);
  const [items, setItems] = useState<TrackedRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [status, setStatus] = useState("all");
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Akaunti Yangu — MUMSO Students";
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const meta = user?.user_metadata;
      if (!user || !meta?.registration_number) {
        navigate({ to: "/students/login", replace: true });
        return;
      }
      const reg = String(meta.registration_number);
      if (!alive) return;
      setStudent({
        full_name: String(meta.full_name ?? user.email ?? "Mwanafunzi"),
        registration_number: reg,
        phone: meta.phone ? String(meta.phone) : undefined,
        course: meta.course ? String(meta.course) : undefined,
        year_of_study: meta.year_of_study ? String(meta.year_of_study) : undefined,
        email: user.email ?? undefined,
      });
      rememberStudentReg(reg);
      try {
        const res = await track({ data: { query: reg } });
        if (alive) setItems(res.items);
      } catch (err: any) {
        if (alive) setError(err?.message ?? "Imeshindikana kupakia maombi yako.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [navigate, track]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((item) => {
      if (kind !== "all" && item.kind !== kind) return false;
      if (status !== "all" && item.status !== status) return false;
      if (!needle) return true;
      return [item.title, item.kindLabel, descriptionOf(item)]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));
    });
  }, [items, kind, status, query]);

  const stats = useMemo(() => {
    const done = items.filter((i) => ["approved", "completed"].includes(i.status)).length;
    const rejected = items.filter((i) => i.status === "rejected").length;
    const replies = items.reduce((total, item) => total + (item.replies?.length ?? 0), 0);
    return {
      total: items.length,
      active: items.length - done - rejected,
      done,
      replies,
    };
  }, [items]);

  const logout = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/students", replace: true });
  };

  const openAttachment = async (replyId: string) => {
    if (!student) return;
    setDownloading(replyId);
    try {
      const result = await download({
        data: { query: student.registration_number, replyId },
      });
      window.location.assign(result.url);
    } catch {
      setError("Faili haijapatikana. Jaribu tena.");
    } finally {
      setDownloading(null);
    }
  };

  if (loading) {
    return (
      <div className="page-shell flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <img
            src="/mumso-logo.jpg"
            alt="MUMSO"
            className="mx-auto h-16 w-16 rounded-2xl border border-cyan-100 bg-white object-contain p-1 shadow-lg"
          />
          <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle className="h-4 w-4 animate-spin" /> Subiri kidogo...
          </p>
        </div>
      </div>
    );
  }

  if (!student) return null;

  const firstName = student.full_name.split(/\s+/).filter(Boolean)[0] ?? "Mwanafunzi";

  return (
    <StudentAccountShell active="dashboard">
      <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#031b2b_0%,#06384f_35%,#0a5a78_70%,#0e7490_100%)] p-5 text-cyan-50 shadow-[0_24px_55px_-35px_rgba(8,47,73,0.6)] md:p-6">
        <div className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-16 bottom-0 h-72 w-72 rounded-full bg-sky-300/20 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-cyan-300/15 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-100 ring-1 ring-cyan-200/30">
              <GraduationCap className="h-3.5 w-3.5" /> MUMSO Students
            </span>
            <h1 className="mt-3 text-2xl font-black md:text-3xl">Habari, {firstName}</h1>
            <p className="mt-1.5 text-xs text-cyan-50/85">
              Namba ya usajili: <span className="font-mono font-semibold">{student.registration_number}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              asChild
              variant="outline"
              className="border-cyan-200/40 bg-white/5 text-cyan-50 hover:bg-white/10 hover:text-white"
            >
              <Link to="/students/account">
                <ShieldCheck className="mr-2 h-4 w-4" /> Badilisha nenosiri
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={logout}
              className="border-cyan-200/40 bg-white/5 text-cyan-50 hover:bg-white/10 hover:text-white"
            >
              <LogOut className="mr-2 h-4 w-4" /> Toka
            </Button>
          </div>
        </div>

        <div className="relative mt-5 grid grid-cols-2 gap-2.5 md:grid-cols-4">
          {[
            { label: "Maombi yote", value: stats.total, icon: Inbox },
            { label: "Yanapitiwa", value: stats.active, icon: Clock },
            { label: "Yamekamilika", value: stats.done, icon: CheckCircle2 },
            { label: "Majibu", value: stats.replies, icon: MessageSquare },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-xl">
                <Icon className="h-4 w-4 text-cyan-200" />
                <p className="mt-1.5 text-xl font-black">{stat.value}</p>
                <p className="text-[11px] text-cyan-50/75">{stat.label}</p>
              </div>
            );
          })}
        </div>
      </section>

      {error && (
        <div role="alert" className="mt-5 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <aside className="rounded-2xl border border-cyan-100 bg-white p-4 shadow-[0_18px_50px_-42px_rgba(8,145,178,0.5)]">
          <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
            <UserRound className="h-5 w-5 text-cyan-700" /> Taarifa zangu
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            {[
              { label: "Majina kamili", value: student.full_name },
              { label: "Namba ya usajili", value: student.registration_number },
              { label: "Kozi", value: student.course ?? "—" },
              { label: "Mwaka wa masomo", value: student.year_of_study ?? "—" },
              { label: "Barua pepe", value: student.email ?? "—" },
              { label: "Namba ya simu", value: student.phone ?? "—" },
            ].map((row) => (
              <div key={row.label} className="flex items-start justify-between gap-3 border-b border-cyan-50 pb-2 last:border-0 last:pb-0">
                <dt className="text-muted-foreground">{row.label}</dt>
                <dd className="text-right font-semibold text-foreground">{row.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-cyan-50/70 p-3 text-xs leading-relaxed text-cyan-900">
            <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0" />
            Taarifa hizi zinatumika kwenye fomu zote za MUMSO. Kama zinahitaji marekebisho,
            wasiliana na menejimenti.
          </div>
        </aside>

        <section className="rounded-2xl border border-cyan-100 bg-white p-4 shadow-[0_18px_50px_-42px_rgba(8,145,178,0.5)]">
          <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
            <BookOpenCheck className="h-5 w-5 text-cyan-700" /> Tuma ombi jipya
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Chagua aina ya ombi. Taarifa zako zimehifadhiwa, hivyo hutaingiza tena.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {SUBMIT_LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className="group flex items-center gap-3 rounded-xl border border-cyan-100 bg-white p-3 transition hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-md"
                >
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${link.tone}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-foreground group-hover:text-cyan-700">
                      {link.label}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">{link.hint}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-cyan-600 transition group-hover:translate-x-0.5" />
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      <section className="mt-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-black text-foreground">
              <FileText className="h-5 w-5 text-cyan-700" /> Maombi yangu
              <span className="rounded-full bg-cyan-100 px-2.5 py-0.5 text-xs font-bold text-cyan-800">
                {items.length}
              </span>
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Hali ya kila ombi, majibu na barua kutoka kwa viongozi.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tafuta ombi…"
                className="w-48 pl-9"
              />
            </div>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              {KIND_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-cyan-200 bg-cyan-50/40 p-10 text-center">
            <Inbox className="mx-auto h-10 w-10 text-cyan-500" />
            <h3 className="mt-2 text-base font-bold text-foreground">
              {items.length === 0 ? "Hakuna maombi bado" : "Hakuna ombi linalolingana"}
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              {items.length === 0
                ? "Tuma ombi lako la kwanza kwa kuchagua aina ya ombi hapo juu."
                : "Badilisha vichujio au neno la utafutaji."}
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {filtered.map((item) => {
              const description = descriptionOf(item);
              return (
                <article
                  key={`${item.kind}-${item.id}`}
                  className="rounded-2xl border border-cyan-100 bg-white p-4 shadow-[0_18px_50px_-45px_rgba(8,145,178,0.45)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-cyan-700">
                        {item.kindLabel}
                      </span>
                      <h3 className="mt-2 text-base font-bold text-foreground">{item.title}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {new Date(item.createdAt).toLocaleDateString("sw-TZ", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>

                  {description && (
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                      {description}
                    </p>
                  )}

                  {item.replies && item.replies.length > 0 ? (
                    <div className="mt-4 space-y-3 border-t border-cyan-50 pt-4">
                      <p className="flex items-center gap-2 text-sm font-bold text-cyan-800">
                        <MessageSquare className="h-4 w-4" /> Majibu ({item.replies.length})
                      </p>
                      {item.replies.map((reply) => (
                        <div key={reply.id} className="rounded-xl border border-cyan-100 bg-cyan-50/50 p-4">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <p className="font-semibold text-foreground">{reply.subject}</p>
                            <span className="text-xs text-muted-foreground">
                              {new Date(reply.created_at).toLocaleDateString("sw-TZ")}
                            </span>
                          </div>
                          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                            {reply.body}
                          </p>
                          {reply.attachment_path && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="mt-3"
                              disabled={downloading === reply.id}
                              onClick={() => void openAttachment(reply.id)}
                            >
                              {downloading === reply.id ? (
                                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                              ) : (
                                <Download className="mr-2 h-4 w-4" />
                              )}
                              {reply.attachment_name ?? "Pakua kiambatisho"}
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-4 border-t border-cyan-50 pt-3 text-xs text-muted-foreground">
                      Bado hakuna jibu. Kiongozi wa idara husika atakujibu hapa.
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <p className="mt-5 flex flex-wrap items-center justify-center gap-2 text-center text-xs text-muted-foreground">
        <Mail className="h-4 w-4 text-cyan-600" />
        Msaada? Wasiliana na MUMSO kupitia ukurasa wa mawasiliano.
        <Link to="/about" className="font-semibold text-cyan-700 underline-offset-4 hover:underline">
          Kuhusu MUMSO
        </Link>
      </p>
      </div>
    </StudentAccountShell>
  );
}
