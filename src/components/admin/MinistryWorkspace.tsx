import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Bell,
  Building2,
  ChevronRight,
  ClipboardCheck,
  Download,
  FileText,
  Inbox,
  Lock,
  Mail,
  Megaphone,
  MessageSquare,
  Paperclip,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import {
  formatWeek,
  loadCabinetContacts,
  loadLeaderDirectory,
  loadMessages,
  loadNewsInbox,
  loadReports,
  markMessageRead,
  saveReport,
  sendMessage,
  weekStart,
  type InternalMessage,
  type LeaderContact,
  type MinistryReport,
  type MinistryRole,
} from "@/lib/ministry";
import { CabinetOverview } from "@/components/admin/CabinetOverview";
import { StudentTracker } from "@/components/admin/StudentTracker";
import { ApprovalsPanel } from "@/components/admin/ApprovalsPanel";
import { DocumentsPanel } from "@/components/admin/DocumentsPanel";
import { StudentRequestsPanel } from "@/components/admin/StudentRequestsPanel";
import { LettersPanel } from "@/components/admin/LettersPanel";
import { AnnouncementManager } from "@/components/admin/AnnouncementManager";
import { LeaderApplicationsPanel } from "@/components/admin/LeaderApplicationsPanel";
import { buildDepartmentRequests } from "@/lib/department-requests";
import { downloadCSV, toCSV } from "@/lib/csv";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

type Section =
  | "maombi"
  | "barua"
  | "wanafunzi"
  | "idhini"
  | "nyaraka"
  | "ripoti"
  | "mawasiliano"
  | "matangazo"
  | "uongozi";

/**
 * Paneli ya kiongozi: ministry portal yenye urambazaji wa kando, maombi ya
 * wanafunzi, ombi la tangazo, ripoti na mawasiliano ya wizara.
 * Kila idara inaona data yake pekee.
 */
export function MinistryWorkspace({
  role,
  deptSubs,
  challenges,
  depts,
  userId,
  onSaved,
}: {
  role: MinistryRole;
  deptSubs: Row[];
  challenges: Row[];
  depts: Row[];
  userId: string;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const [section, setSection] = useState<Section>(() =>
    role.isNewsMinistry ? "matangazo" : "maombi",
  );
  const deptName = role.departmentName ?? t("mw.my_ministry");

  useEffect(() => {
    setSection(role.isNewsMinistry ? "matangazo" : "maombi");
  }, [role.isNewsMinistry]);

  const requests = useMemo(
    () => buildDepartmentRequests(deptSubs, challenges, role.departmentId),
    [deptSubs, challenges, role.departmentId],
  );

  const challengeRows = useMemo(
    () => requests.filter((request) => request.kind === "changamoto"),
    [requests],
  );

  const orderedDepts = useMemo(
    () =>
      [...depts].sort((a, b) => {
        if (a.id === role.departmentId) return -1;
        if (b.id === role.departmentId) return 1;
        return String(a.name ?? "").localeCompare(String(b.name ?? ""));
      }),
    [depts, role.departmentId],
  );

  const simplePortal = !role.isNewsMinistry && !role.isCabinet;
  const allSections: Array<{
    key: Section;
    label: string;
    icon: typeof Inbox;
    count?: number;
  }> = [
    {
      key: "maombi",
      label: "Changamoto za Wanafunzi",
      icon: Inbox,
      count: requests.length,
    },
    {
      key: "matangazo",
      label: role.isNewsMinistry ? "Matangazo" : "Tuma Ombi la Tangazo",
      icon: Megaphone,
    },
    { key: "ripoti", label: "Pakia Taarifa & Ripoti", icon: FileText },
    { key: "barua", label: "Barua za Wizara", icon: Mail },
    { key: "wanafunzi", label: "Wanafunzi", icon: UserRound },
    { key: "idhini", label: "Idhini", icon: ClipboardCheck },
    { key: "nyaraka", label: "Nyaraka", icon: Paperclip },
    { key: "mawasiliano", label: "Mawasiliano", icon: MessageSquare },
  ];

  if (role.isNewsMinistry) {
    allSections.splice(2, 0, {
      key: "uongozi",
      label: "Maombi ya Viongozi",
      icon: UserCheck,
    });
  }

  const sections = simplePortal ? allSections.slice(0, 2) : allSections;

  const initials =
    role.displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase())
      .join("") || "KG";

  const exportChallenges = () => {
    if (!challengeRows.length) {
      toast.info("Hakuna changamoto za kupakua kwa sasa.");
      return;
    }
    downloadCSV(
      `changamoto-${new Date().toISOString().slice(0, 10)}.csv`,
      toCSV(
        challengeRows.map((request) => ({
          JINA: request.studentName,
          REG: request.registrationNumber,
          SIMU: request.phone ?? "",
          KOZI: request.course ?? "",
          KICHWA: request.title,
          MAELEZO: request.description ?? "",
          HALI: request.status,
          TAREHE: new Date(request.createdAt).toLocaleString("sw-TZ"),
        })),
      ),
    );
    toast.success("Changamoto zimepakuliwa.");
  };

  const noticeManager = (
    <AnnouncementManager
      canPublish={role.isNewsMinistry}
      requestOnly={!role.isNewsMinistry}
      departmentId={role.departmentId}
      departmentName={role.departmentName}
      authorName={role.displayName}
      authorPosition={role.position}
    />
  );

  return (
    <div className="mp-shell">
      <aside className="mp-rail">
        <div className="mp-brand">
          <img src="/mumso-logo.jpg" alt="MUMSO" />
          <div className="min-w-0">
            <strong>MUMSO</strong>
            <span>MINISTRY PORTAL</span>
          </div>
        </div>

        <div className="mp-rail-access">
          <ShieldCheck className="h-4 w-4" />
          <span>Ufikiaji wa wizara yako pekee</span>
        </div>

        <nav className="mp-nav" aria-label="Urambazaji wa wizara">
          <p className="mp-nav-label">Kazi za Wizara</p>
          {sections.map((item) => {
            const Icon = item.icon;
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSection(item.key)}
                className={`mp-nav-item ${active ? "is-active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {item.count !== undefined && <span className="mp-nav-count">{item.count}</span>}
              </button>
            );
          })}

          {!simplePortal && (
            <>
              <p className="mp-nav-label">Wizara</p>
              <ul className="mp-ministry-list">
                {orderedDepts.map((department) => {
                  const active = department.id === role.departmentId;
                  return (
                    <li key={department.id} className={active ? "is-active" : "is-locked"}>
                      <span className="mp-ministry-dot" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{department.name}</span>
                      {active ? (
                        <span className="mp-active-badge">Active</span>
                      ) : (
                        <Lock className="h-3 w-3 shrink-0 opacity-45" aria-hidden />
                      )}
                    </li>
                  );
                })}
              </ul>

              <p className="mp-nav-label">Malalamiko ya Wanafunzi</p>
              <button
                type="button"
                onClick={exportChallenges}
                className="mp-nav-item mp-nav-action"
                disabled={!challengeRows.length}
              >
                <Download className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate">Pakua Changamoto</span>
                <span className="mp-nav-count">{challengeRows.length}</span>
              </button>
            </>
          )}
        </nav>

        <div className="mp-rail-user">
          <span className="mp-avatar mp-avatar-sm">{initials}</span>
          <div className="min-w-0">
            <p className="truncate">{role.displayName || t("mgmt.leader")}</p>
            <span className="truncate">{role.position ?? deptName}</span>
          </div>
        </div>
      </aside>

      <div className="mp-main">
        <header className="mp-topbar">
          <div className="flex min-w-0 items-center gap-3">
            <span className="mp-portal-badge">
              <Building2 className="h-3.5 w-3.5" /> MUMSO / Wizara
            </span>
            <span className="mp-topbar-dept">{deptName}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="mp-access-pill">
              {role.isNewsMinistry ? (
                <ShieldCheck className="h-3.5 w-3.5" />
              ) : (
                <Lock className="h-3.5 w-3.5" />
              )}
              {role.isNewsMinistry ? "Management Mkuu" : "Ufikiaji wa wizara pekee"}
            </span>
            <button type="button" className="mp-icon-button" title="Arifa" aria-label="Arifa">
              <Bell className="h-4 w-4" />
              {requests.length > 0 && <span className="mp-notify-dot" aria-hidden />}
            </button>
            <div className="mp-user">
              <span className="mp-avatar">{initials}</span>
              <div className="min-w-0">
                <strong className="truncate">{role.displayName || t("mgmt.leader")}</strong>
                <span className="truncate">{role.position ?? deptName}</span>
              </div>
            </div>
          </div>
        </header>

        <div className="mp-content">
          {section === "maombi" && (
            <div className={role.isNewsMinistry || simplePortal ? "" : "mp-dashboard-grid"}>
              <StudentRequestsPanel
                requests={requests}
                onChanged={onSaved}
                title={`Changamoto za Wanafunzi — ${deptName}`}
                subtitle="Maombi, changamoto na mawasiliano ya wanafunzi wa wizara yako."
                variant={simplePortal ? "table" : "cards"}
              />
              {!role.isNewsMinistry && !simplePortal && noticeManager}
            </div>
          )}

          {section === "barua" && (
            <LettersPanel
              requests={requests}
              onChanged={onSaved}
              sender={{
                name: role.displayName,
                position: role.position ?? undefined,
                department: role.departmentName ?? undefined,
              }}
            />
          )}

          {section === "wanafunzi" && (
            <StudentTracker depts={depts} departmentId={role.departmentId} />
          )}

          {section === "matangazo" && noticeManager}

          {section === "uongozi" && role.isNewsMinistry && <LeaderApplicationsPanel />}

          {section === "idhini" && (
            <ApprovalsPanel canDecide={role.isNewsMinistry || role.isAdmin} userId={userId} />
          )}

          {section === "nyaraka" && <DocumentsPanel />}

          {section === "ripoti" && (
            <WeeklyReportPanel
              role={role}
              deptSubs={deptSubs}
              challenges={challenges}
              depts={depts}
            />
          )}

          {section === "mawasiliano" && (
            <MessagingPanel role={role} userId={userId} depts={depts} />
          )}

          {role.isCabinet && (
            <CabinetOverview role={role} depts={depts} currentDepartmentId={role.departmentId} />
          )}
        </div>
      </div>
    </div>
  );
}

/** Ripoti ya wiki: kiongozi huandika kazi alizofanya kila wiki. */
function WeeklyReportPanel({
  role,
  deptSubs,
  challenges,
  depts,
}: {
  role: MinistryRole;
  deptSubs: Row[];
  challenges: Row[];
  depts: Row[];
}) {
  const { t } = useI18n();
  const currentWeek = weekStart();
  const [reports, setReports] = useState<MinistryReport[]>([]);
  const [summary, setSummary] = useState("");
  const [challengesText, setChallengesText] = useState("");
  const [nextWeek, setNextWeek] = useState("");
  const [busy, setBusy] = useState(false);
  const deptMap = useMemo(() => new Map(depts.map((d) => [d.id, d.name] as const)), [depts]);

  const handled = useMemo(() => {
    const inWeek = (r: Row) => {
      const created = new Date(String(r.created_at ?? ""));
      const start = new Date(`${currentWeek}T00:00:00Z`);
      const end = new Date(start);
      end.setUTCDate(end.getUTCDate() + 7);
      return created >= start && created < end;
    };
    return [...deptSubs, ...challenges].filter(inWeek).length;
  }, [deptSubs, challenges, currentWeek]);

  const reload = () => {
    // Wizara ya Habari na kamati kuu huona ripoti za wizara zote.
    const scope = role.isCabinet || role.isNewsMinistry ? {} : { departmentId: role.departmentId };
    loadReports(scope).then(setReports);
  };

  useEffect(() => {
    reload();
  }, [role.departmentId, role.isCabinet, role.isNewsMinistry]);

  const mine = reports.find(
    (r) => r.week_start === currentWeek && r.department_id === role.departmentId,
  );

  useEffect(() => {
    if (mine) {
      setSummary(mine.summary);
      setChallengesText(mine.challenges ?? "");
      setNextWeek(mine.next_week ?? "");
    }
  }, [mine?.id]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role.departmentId) {
      toast.error(t("mw.no_ministry"));
      return;
    }
    if (summary.trim().length < 10) {
      toast.error(t("mw.report_too_short"));
      return;
    }
    setBusy(true);
    const res = await saveReport({
      departmentId: role.departmentId,
      weekStart: currentWeek,
      summary,
      challenges: challengesText,
      nextWeek,
      requestsHandled: handled,
    });
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error ?? t("common.error"));
      return;
    }
    toast.success(t("mw.report_saved"));
    reload();
  };

  const history = role.isNewsMinistry
    ? reports
    : reports.filter((r) => r.department_id === role.departmentId);

  return (
    <div className="mw-panel">
      <div className="mw-panel-head">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <FileText className="h-5 w-5 text-primary" /> {t("mw.report")}
        </h2>
        <span className="mw-count">{formatWeek(currentWeek)}</span>
      </div>

      <form onSubmit={submit} className="mw-form">
        <p className="mw-form-lead">{t("mw.report_lead")}</p>
        <div className="mw-metric">
          <Sparkles className="h-4 w-4 text-primary" />
          {t("mw.handled_auto")}: <strong>{handled}</strong>
        </div>
        <div className="space-y-2">
          <Label htmlFor="report-summary">{t("mw.report_summary")} *</Label>
          <Textarea
            id="report-summary"
            rows={5}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder={t("mw.report_summary_ph")}
            required
            maxLength={4000}
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="report-challenges">{t("mw.report_challenges")}</Label>
            <Textarea
              id="report-challenges"
              rows={3}
              value={challengesText}
              onChange={(e) => setChallengesText(e.target.value)}
              maxLength={2000}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="report-next">{t("mw.report_next")}</Label>
            <Textarea
              id="report-next"
              rows={3}
              value={nextWeek}
              onChange={(e) => setNextWeek(e.target.value)}
              maxLength={2000}
            />
          </div>
        </div>
        <Button type="submit" disabled={busy}>
          <Save className="mr-2 h-4 w-4" />
          {mine ? t("mw.report_update") : t("mw.report_submit")}
        </Button>
      </form>

      <div className="mw-report-history">
        <h3 className="mw-subhead">{t("mw.report_history")}</h3>
        {history.length === 0 ? (
          <p className="mw-empty">{t("mw.no_reports")}</p>
        ) : (
          <ul className="mw-list">
            {history.map((r) => (
              <li key={r.id} className="mw-report">
                <div className="mw-report-top">
                  <strong>{formatWeek(r.week_start)}</strong>
                  <span className="mw-count">
                    {r.requests_handled} {t("mw.services_short")}
                  </span>
                </div>
                <p className="mw-report-body">{r.summary}</p>
                {(role.isCabinet || role.isNewsMinistry) && (
                  <p className="mw-report-dept">{deptMap.get(r.department_id) ?? "-"}</p>
                )}
                {r.challenges && (
                  <p className="mw-report-sub">
                    <AlertTriangle className="h-3.5 w-3.5" /> {r.challenges}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** Mawasiliano: Waziri Mkuu na Wizara ya Habari, pamoja na kikasha. */
function MessagingPanel({
  role,
  userId,
  depts,
}: {
  role: MinistryRole;
  userId: string;
  depts: Row[];
}) {
  const { t } = useI18n();
  const [box, setBox] = useState<"inbox" | "sent">("inbox");
  const [inbox, setInbox] = useState<InternalMessage[]>([]);
  const [sent, setSent] = useState<InternalMessage[]>([]);
  const [newsInbox, setNewsInbox] = useState<InternalMessage[]>([]);
  const [contacts, setContacts] = useState<
    Array<{ user_id: string; full_name: string; position: string }>
  >([]);
  const [leaders, setLeaders] = useState<LeaderContact[]>([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [recipient, setRecipient] = useState("");
  const [channel, setChannel] = useState<"direct" | "news" | "cabinet">("cabinet");
  const [busy, setBusy] = useState(false);
  const deptMap = useMemo(() => new Map(depts.map((d) => [d.id, d.name] as const)), [depts]);

  const reload = async () => {
    const [inb, snt, news, cts, dir] = await Promise.all([
      loadMessages({ userId, box: "inbox" }),
      loadMessages({ userId, box: "sent" }),
      role.isNewsMinistry && role.departmentId
        ? loadNewsInbox(role.departmentId)
        : Promise.resolve([] as InternalMessage[]),
      loadCabinetContacts(),
      loadLeaderDirectory(),
    ]);
    setInbox(inb);
    setSent(snt);
    setNewsInbox(news);
    setContacts(cts);
    setLeaders(dir);
  };

  useEffect(() => {
    void reload();
  }, [userId, role.isNewsMinistry, role.departmentId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (subject.trim().length < 3 || body.trim().length < 5) {
      toast.error(t("mw.message_too_short"));
      return;
    }
    if (channel === "cabinet" && !recipient) {
      toast.error(t("mw.choose_recipient"));
      return;
    }
    if (channel === "direct" && !recipient) {
      toast.error(t("mw.choose_leader"));
      return;
    }
    setBusy(true);
    const res = await sendMessage({
      channel,
      recipientId: channel === "cabinet" || channel === "direct" ? recipient : null,
      subject,
      body,
    });
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error ?? t("common.error"));
      return;
    }
    toast.success(t("mw.message_sent"));
    setSubject("");
    setBody("");
    setBox("sent");
    await reload();
  };

  const openMessage = async (m: InternalMessage) => {
    if (box === "inbox" && !m.read_at) {
      await markMessageRead(m.id);
      setInbox((list) =>
        list.map((x) => (x.id === m.id ? { ...x, read_at: new Date().toISOString() } : x)),
      );
    }
  };

  const list = box === "inbox" ? inbox : sent;

  return (
    <div className="mw-panel">
      <div className="mw-panel-head">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Mail className="h-5 w-5 text-primary" /> {t("mw.messages")}
        </h2>
        <div className="mw-filters">
          <button
            type="button"
            onClick={() => setBox("inbox")}
            className={`mw-chip ${box === "inbox" ? "is-active" : ""}`}
          >
            <Inbox className="h-3.5 w-3.5" /> {t("mw.inbox")}
            {inbox.some((m) => !m.read_at) && <span className="mw-dot" />}
          </button>
          <button
            type="button"
            onClick={() => setBox("sent")}
            className={`mw-chip ${box === "sent" ? "is-active" : ""}`}
          >
            <Send className="h-3.5 w-3.5" /> {t("mw.sent")}
          </button>
        </div>
      </div>

      <div className="mw-compose">
        <form onSubmit={submit} className="mw-form">
          <h3 className="mw-subhead">{t("mw.compose")}</h3>
          <div className="mw-channel-row" role="group" aria-label={t("mw.channel")}>
            <button
              type="button"
              onClick={() => setChannel("cabinet")}
              className={`mw-channel ${channel === "cabinet" ? "is-active" : ""}`}
            >
              <BadgeCheck className="h-4 w-4" />
              <span>
                <strong>{t("mw.to_pm")}</strong>
                <small>{t("mw.to_pm_lead")}</small>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setChannel("news")}
              className={`mw-channel ${channel === "news" ? "is-active" : ""}`}
            >
              <Megaphone className="h-4 w-4" />
              <span>
                <strong>{t("mw.to_news")}</strong>
                <small>{t("mw.to_news_lead")}</small>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setChannel("direct")}
              className={`mw-channel ${channel === "direct" ? "is-active" : ""}`}
            >
              <UserRound className="h-4 w-4" />
              <span>
                <strong>{t("mw.to_leader")}</strong>
                <small>{t("mw.to_leader_lead")}</small>
              </span>
            </button>
          </div>

          {channel === "direct" && (
            <div className="space-y-2">
              <Label htmlFor="msg-leader">{t("mw.choose_leader")} *</Label>
              <select
                id="msg-leader"
                className="mw-select w-full"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                required
              >
                <option value="">{t("mw.choose_leader")}</option>
                {leaders.map((l) => (
                  <option key={l.user_id} value={l.user_id}>
                    {l.full_name}
                    {l.position ? ` — ${l.position}` : ""}
                    {l.department_name ? ` (${l.department_name})` : ""}
                  </option>
                ))}
              </select>
              {leaders.length === 0 && (
                <p className="text-xs text-muted-foreground">{t("mw.no_contacts")}</p>
              )}
            </div>
          )}

          {channel === "cabinet" && (
            <div className="space-y-2">
              <Label htmlFor="msg-recipient">{t("mw.recipient")} *</Label>
              <select
                id="msg-recipient"
                className="mw-select w-full"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                required
              >
                <option value="">{t("mw.choose_recipient")}</option>
                {contacts.map((c) => (
                  <option key={c.user_id} value={c.user_id}>
                    {c.position} — {c.full_name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="msg-subject">{t("mw.subject")} *</Label>
            <Input
              id="msg-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              maxLength={200}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="msg-body">{t("mw.message")} *</Label>
            <Textarea
              id="msg-body"
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
              maxLength={5000}
            />
          </div>
          <Button type="submit" disabled={busy}>
            <Send className="mr-2 h-4 w-4" />
            {t("mw.send_message")}
          </Button>
        </form>
      </div>

      {role.isNewsMinistry && (
        <div className="mw-news-inbox">
          <h3 className="mw-subhead">
            <Megaphone className="h-4 w-4" /> {t("mw.news_requests")}
          </h3>
          {newsInbox.length === 0 ? (
            <p className="mw-empty">{t("mw.no_inbox")}</p>
          ) : (
            <ul className="mw-list">
              {newsInbox.map((m) => (
                <li key={m.id} className="mw-message">
                  <div className="mw-message-top">
                    <strong>{m.subject}</strong>
                    <span className="mw-count">
                      {new Date(m.created_at).toLocaleDateString("sw-TZ")}
                    </span>
                  </div>
                  <p className="mw-message-body">{m.body}</p>
                  <p className="mw-message-dept">
                    {t("mw.from_ministry")}:{" "}
                    {deptMap.get(m.sender_department_id ?? "") ?? t("mw.unknown_ministry")}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="mw-messages">
        {list.length === 0 ? (
          <p className="mw-empty">{box === "inbox" ? t("mw.no_inbox") : t("mw.no_sent")}</p>
        ) : (
          <ul className="mw-list">
            {list.map((m) => (
              <li
                key={m.id}
                className={`mw-message ${box === "inbox" && !m.read_at ? "is-unread" : ""}`}
              >
                <div className="mw-message-top">
                  <strong>{m.subject}</strong>
                  <span className="mw-count">
                    {new Date(m.created_at).toLocaleDateString("sw-TZ")}
                  </span>
                </div>
                <p className="mw-message-body">{m.body}</p>
                <p className="mw-message-dept">
                  {m.channel === "news"
                    ? t("mw.channel_news")
                    : (deptMap.get(m.sender_department_id ?? "") ?? t("mw.channel_direct"))}
                </p>
                {box === "inbox" && !m.read_at && (
                  <Button size="sm" variant="outline" onClick={() => openMessage(m)}>
                    {t("mw.mark_read")}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
