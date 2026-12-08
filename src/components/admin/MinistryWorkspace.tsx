import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  ClipboardCheck,
  FileText,
  Inbox,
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
 * Paneli ya kiongozi: maombi ya wanafunzi wa idara yake, majibu na barua,
 * ufuatiliaji wa wanafunzi, ripoti ya wiki na mawasiliano ya ndani.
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
  const [section, setSection] = useState<Section>("maombi");
  const deptName = role.departmentName ?? t("mw.my_ministry");

  // Wizara ya Habari ianze kwenye kazi yake kuu: matangazo.
  useEffect(() => {
    if (role.isNewsMinistry) setSection("matangazo");
  }, [role.isNewsMinistry]);
  const requests = useMemo(
    () => buildDepartmentRequests(deptSubs, challenges, role.departmentId),
    [deptSubs, challenges, role.departmentId],
  );

  const sections: Array<{
    key: Section;
    label: string;
    icon: typeof Inbox;
    count?: number;
  }> = [
    { key: "maombi", label: t("mw.requests"), icon: Inbox, count: requests.length },
    { key: "barua", label: t("mw.letters"), icon: Mail },
    { key: "wanafunzi", label: t("mw.students"), icon: UserRound },
    { key: "idhini", label: t("mw.approvals"), icon: ClipboardCheck },
    { key: "nyaraka", label: t("mw.documents"), icon: Paperclip },
    { key: "ripoti", label: t("mw.report"), icon: FileText },
    { key: "mawasiliano", label: t("mw.messages"), icon: MessageSquare },
  ];

  if (role.isNewsMinistry) {
    sections.splice(1, 0, {
      key: "matangazo",
      label: t("mgmt.tab_announce"),
      icon: Megaphone,
    });
    sections.splice(2, 0, {
      key: "uongozi",
      label: "Maombi ya Viongozi",
      icon: UserCheck,
    });
  }

  return (
    <div className="mw-shell">
      <section className="mgmt-hero">
        <div className="mgmt-hero-inner flex flex-wrap items-center gap-5">
          <span className="mgmt-avatar">
            {role.displayName
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map((w) => w[0]?.toUpperCase())
              .join("") || "KG"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary-foreground/75">
              {role.position ?? t("mgmt.leader")}
            </p>
            <h1 className="mt-1 truncate text-2xl font-black md:text-3xl">{deptName}</h1>
            <p className="mt-1 text-sm text-primary-foreground/85">
              {role.displayName || t("mgmt.leader")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="mgmt-chip">
              <Inbox className="h-3.5 w-3.5" /> {requests.length} {t("mw.services_short")}
            </span>
            <span className="mgmt-chip">
              <MessageSquare className="h-3.5 w-3.5" /> {challenges.length}{" "}
              {t("mw.challenges_short")}
            </span>
            {role.isNewsMinistry && (
              <>
                <span className="mgmt-chip">
                  <ShieldCheck className="h-3.5 w-3.5" /> Management Mkuu
                </span>
                <span className="mgmt-chip">
                  <Megaphone className="h-3.5 w-3.5" /> {t("news.newsroom")}
                </span>
              </>
            )}
          </div>
        </div>
      </section>

      <nav className="mw-tabs" aria-label={t("mw.sections")}>
        {sections.map((s) => {
          const Icon = s.icon;
          const active = section === s.key;
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => setSection(s.key)}
              aria-current={active ? "page" : undefined}
              className={`mw-tab ${active ? "is-active" : ""}`}
            >
              <Icon className="h-4 w-4" />
              <span>{s.label}</span>
              {s.count !== undefined && <span className="mw-tab-count">{s.count}</span>}
            </button>
          );
        })}
      </nav>

      {section === "maombi" && <StudentRequestsPanel requests={requests} onChanged={onSaved} />}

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

      {section === "matangazo" && role.isNewsMinistry && (
        <AnnouncementManager
          canPublish
          departmentId={role.departmentId}
          departmentName={role.departmentName}
          authorName={role.displayName}
          authorPosition={role.position}
        />
      )}

      {section === "uongozi" && role.isNewsMinistry && <LeaderApplicationsPanel />}

      {section === "idhini" && (
        <ApprovalsPanel canDecide={role.isNewsMinistry || role.isAdmin} userId={userId} />
      )}

      {section === "nyaraka" && <DocumentsPanel />}

      {section === "ripoti" && (
        <WeeklyReportPanel role={role} deptSubs={deptSubs} challenges={challenges} depts={depts} />
      )}

      {section === "mawasiliano" && <MessagingPanel role={role} userId={userId} depts={depts} />}

      {role.isCabinet && (
        <CabinetOverview role={role} depts={depts} currentDepartmentId={role.departmentId} />
      )}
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
    const scope =
      role.isCabinet || role.isNewsMinistry ? {} : { departmentId: role.departmentId };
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
