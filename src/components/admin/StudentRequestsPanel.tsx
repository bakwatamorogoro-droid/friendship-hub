import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  FileText,
  Inbox,
  MessageSquare,
  Paperclip,
  Save,
  Search,
  Send,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useResolvedUrl } from "@/lib/storage-url";
import { downloadCSV, toCSV } from "@/lib/csv";
import type { DepartmentRequest } from "@/lib/department-requests";
import {
  loadDepartmentStageEvents,
  loadStudentReplies,
  replyAttachmentUrl,
  type StageEvent,
  type StudentReply,
} from "@/lib/student-replies";
import { RequestReplyDialog, type ReplyTarget } from "@/components/admin/RequestReplyDialog";

const STAGES = [
  { key: "pending", labelKey: "mw.stage_received" },
  { key: "reviewing", labelKey: "mw.stage_review" },
  { key: "needs_correction", labelKey: "mw.stage_fix" },
  { key: "forwarded", labelKey: "mw.stage_forwarded" },
  { key: "approved", labelKey: "mw.stage_done" },
  { key: "rejected", labelKey: "mw.stage_rejected" },
] as const;

const REPLY_LABEL: Record<string, string> = {
  message: "mw.reply_message",
  letter: "mw.reply_letter",
  form: "mw.reply_form",
};

function stageIndex(status: string): number {
  switch (status) {
    case "approved":
    case "completed":
      return 3;
    case "forwarded":
      return 2;
    case "reviewing":
    case "needs_correction":
      return 1;
    default:
      return 0;
  }
}

function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  const tone: Record<string, string> = {
    pending: "mw-badge-pending",
    needs_correction: "mw-badge-fix",
    forwarded: "mw-badge-forwarded",
    approved: "mw-badge-approved",
    completed: "mw-badge-approved",
    rejected: "mw-badge-rejected",
  };
  const label = STAGES.find((s) => s.key === status)?.labelKey;
  return (
    <span className={`mw-badge ${tone[status] ?? "mw-badge-pending"}`}>
      {label ? t(label) : status}
    </span>
  );
}

/** Orodha ya maombi ya idara pamoja na majibu, barua na hatua zake. */
export function StudentRequestsPanel({
  requests,
  onChanged,
  title,
  subtitle,
  variant = "cards",
}: {
  requests: DepartmentRequest[];
  onChanged: () => void;
  title?: string;
  subtitle?: string;
  variant?: "cards" | "table";
}) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [kind, setKind] = useState<"all" | "idara" | "changamoto">("all");
  const [replies, setReplies] = useState<StudentReply[]>([]);
  const [events, setEvents] = useState<StageEvent[]>([]);
  const [version, setVersion] = useState(0);
  const [target, setTarget] = useState<ReplyTarget | null>(null);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyType, setReplyType] = useState<"message" | "letter">("message");

  const refs = useMemo(() => requests.map((r) => ({ id: r.id, kind: r.kind })), [requests]);

  useEffect(() => {
    let alive = true;
    Promise.all([
      loadStudentReplies(refs),
      loadDepartmentStageEvents(["idara", "changamoto"]),
    ]).then(([r, e]) => {
      if (!alive) return;
      setReplies(r);
      setEvents(e);
    });
    return () => {
      alive = false;
    };
  }, [refs, version]);

  const repliesByRequest = useMemo(() => {
    const map = new Map<string, StudentReply[]>();
    for (const reply of replies) {
      const list = map.get(reply.request_id) ?? [];
      list.push(reply);
      map.set(reply.request_id, list);
    }
    return map;
  }, [replies]);

  const eventsByRequest = useMemo(() => {
    const map = new Map<string, StageEvent[]>();
    for (const event of events) {
      const list = map.get(event.request_id) ?? [];
      list.push(event);
      map.set(event.request_id, list);
    }
    return map;
  }, [events]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return requests.filter((r) => {
      if (kind !== "all" && r.kind !== kind) return false;
      if (status !== "all" && r.status !== status) return false;
      if (!needle) return true;
      return [r.studentName, r.registrationNumber, r.title, r.description]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(needle));
    });
  }, [requests, kind, status, query]);

  const openReply = (request: DepartmentRequest, type: "message" | "letter") => {
    setTarget({
      id: request.id,
      kind: request.kind,
      studentName: request.studentName,
      registrationNumber: request.registrationNumber,
      title: request.title,
    });
    setReplyType(type);
    setReplyOpen(true);
  };

  const refresh = () => {
    setVersion((v) => v + 1);
    onChanged();
  };

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of requests) counts[r.status] = (counts[r.status] ?? 0) + 1;
    return counts;
  }, [requests]);

  const challengeRows = useMemo(() => visible.filter((r) => r.kind === "changamoto"), [visible]);

  return (
    <div className="mw-panel">
      <div className="mw-panel-head">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Inbox className="h-5 w-5 text-primary" />
            {title ?? t("mw.requests")}
            <span className="mw-count">{requests.length}</span>
          </h2>
          {subtitle && <p className="mp-panel-subtitle">{subtitle}</p>}
        </div>
        <div className="mw-filters" role="group" aria-label={t("mw.filter_kind")}>
          <button
            type="button"
            className={`mw-chip ${kind === "all" ? "is-active" : ""}`}
            onClick={() => setKind("all")}
          >
            {t("mw.all")}
          </button>
          <button
            type="button"
            className={`mw-chip ${kind === "idara" ? "is-active" : ""}`}
            onClick={() => setKind("idara")}
          >
            {t("mw.kind_idara")}
          </button>
          <button
            type="button"
            className={`mw-chip ${kind === "changamoto" ? "is-active" : ""}`}
            onClick={() => setKind("changamoto")}
          >
            {t("mw.kind_changamoto")}
          </button>
        </div>
      </div>

      <div className="mw-request-toolbar">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!challengeRows.length}
          onClick={() =>
            downloadCSV(
              `changamoto-${new Date().toISOString().slice(0, 10)}.csv`,
              toCSV(
                challengeRows.map((r) => ({
                  JINA: r.studentName,
                  REG: r.registrationNumber,
                  SIMU: r.phone ?? "",
                  KOZI: r.course ?? "",
                  AINA: r.kind === "changamoto" ? "Changamoto" : "Huduma ya Idara",
                  KICHWA: r.title,
                  MAELEZO: r.description ?? "",
                  HALI: r.status,
                  TAREHE: new Date(r.createdAt).toLocaleString("sw-TZ"),
                })),
              ),
            )
          }
        >
          <Download className="h-4 w-4" /> Pakua changamoto
        </Button>
        <div className="mw-search">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            aria-label={t("mw.search_requests")}
            placeholder={t("mw.search_requests")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="border-0 bg-transparent shadow-none focus-visible:ring-0"
          />
        </div>
        <div className="mw-filters" role="group" aria-label={t("mw.filter_stage")}>
          <button
            type="button"
            className={`mw-chip ${status === "all" ? "is-active" : ""}`}
            onClick={() => setStatus("all")}
          >
            {t("mw.all")}
          </button>
          {STAGES.filter((s) => statusCounts[s.key]).map((s) => (
            <button
              key={s.key}
              type="button"
              className={`mw-chip ${status === s.key ? "is-active" : ""}`}
              onClick={() => setStatus(s.key)}
            >
              {t(s.labelKey)} <span className="mw-chip-n">{statusCounts[s.key]}</span>
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="mw-empty">
          <Inbox className="mx-auto mb-2 h-8 w-8 opacity-40" />
          {t("mw.no_requests")}
        </p>
      ) : variant === "table" ? (
        <div className="mw-table-wrap">
          <table className="mw-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Jina la Mwanafunzi</th>
                <th>Changamoto</th>
                <th>Tarehe</th>
                <th>Status</th>
                <th>Hatua</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((request) => (
                <tr key={`${request.kind}-${request.id}`}>
                  <td className="mw-table-id">{request.registrationNumber}</td>
                  <td>
                    <strong className="mw-table-name">{request.studentName}</strong>
                    {request.course && <span className="mw-table-meta">{request.course}</span>}
                  </td>
                  <td>
                    <strong className="mw-table-title">{request.title}</strong>
                    {request.description && (
                      <span className="mw-table-desc" title={request.description}>
                        {request.description}
                      </span>
                    )}
                  </td>
                  <td className="mw-table-date">
                    {new Date(request.createdAt).toLocaleDateString("sw-TZ", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })}
                  </td>
                  <td>
                    <StatusBadge status={request.status} />
                  </td>
                  <td>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openReply(request, "message")}
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> Jibu / Review
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="mw-list">
          {visible.map((request) => {
            const requestReplies = repliesByRequest.get(request.id) ?? [];
            const requestEvents = eventsByRequest.get(request.id) ?? [];
            return (
              <li key={`${request.kind}-${request.id}`} className="mw-request">
                <div className="mw-request-top">
                  <div className="min-w-0">
                    <h3 className="mw-request-name">{request.studentName}</h3>
                    <p className="mw-request-meta">
                      <span className="font-mono">{request.registrationNumber}</span>
                      {request.phone && <span> · {request.phone}</span>}
                      {request.course && <span> · {request.course}</span>}
                    </p>
                  </div>
                  <StatusBadge status={request.status} />
                </div>

                <div className="mw-request-tags">
                  <span className="mw-request-type">
                    {request.kind === "idara" ? (
                      <BadgeCheck className="h-3.5 w-3.5" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5" />
                    )}
                    {request.title}
                  </span>
                  <span className="mw-request-date">
                    <Clock className="h-3.5 w-3.5" />
                    {new Date(request.createdAt).toLocaleDateString("sw-TZ", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>

                {request.description && <p className="mw-request-desc">{request.description}</p>}
                {request.attachmentUrl && (
                  <RequestAttachment url={request.attachmentUrl} name={request.attachmentName} />
                )}

                <div className="mw-request-actions">
                  <Button size="sm" onClick={() => openReply(request, "message")}>
                    <MessageSquare className="h-4 w-4" /> {t("mw.reply")}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => openReply(request, "letter")}>
                    <FileText className="h-4 w-4" /> {t("mw.send_letter")}
                  </Button>
                </div>

                <ReplyHistory replies={requestReplies} />

                <details className="mw-details">
                  <summary>
                    <ChevronDown className="h-4 w-4" /> {t("mw.progress")}
                  </summary>
                  <StageTimeline status={request.status} events={requestEvents} />
                  <StageControl request={request} onSaved={refresh} />
                </details>
              </li>
            );
          })}
        </ul>
      )}

      <RequestReplyDialog
        target={target}
        open={replyOpen}
        onOpenChange={setReplyOpen}
        defaultType={replyType}
        onSent={refresh}
      />
    </div>
  );
}

function ReplyHistory({ replies }: { replies: StudentReply[] }) {
  const { t } = useI18n();
  if (!replies.length) return null;
  return (
    <section className="mw-replies" aria-label={t("mw.replies_title")}>
      <h4 className="mw-replies-title">
        <MessageSquare className="h-4 w-4" /> {t("mw.replies_title")}{" "}
        <span className="mw-count">{replies.length}</span>
      </h4>
      <ul>
        {replies.map((reply) => (
          <li key={reply.id} className="mw-reply">
            <div className="mw-reply-head">
              <span className="mw-reply-kind">
                {t(REPLY_LABEL[reply.reply_type] ?? "mw.reply_message")}
              </span>
              <span className="mw-reply-date">
                {new Date(reply.created_at).toLocaleString("sw-TZ")}
              </span>
            </div>
            <p className="mw-reply-subject">{reply.subject}</p>
            <p className="mw-reply-body">{reply.body}</p>
            {reply.attachment_path && (
              <ReplyAttachment path={reply.attachment_path} name={reply.attachment_name} />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function ReplyAttachment({ path, name }: { path: string; name: string | null }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const open = async () => {
    setBusy(true);
    const url = await replyAttachmentUrl(path);
    setBusy(false);
    if (!url) {
      toast.error(t("mw.reply_file_missing"));
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };
  return (
    <Button variant="outline" size="sm" className="mt-2" onClick={open} disabled={busy}>
      <Download className="h-4 w-4" /> {name ?? t("mw.download")}
    </Button>
  );
}

function RequestAttachment({ url, name }: { url: string; name: string | null }) {
  const resolved = useResolvedUrl(url);
  return (
    <a href={resolved ?? url} target="_blank" rel="noreferrer" className="mw-attachment">
      <Paperclip className="h-3.5 w-3.5" /> {name || "Fungua faili"}
    </a>
  );
}

function StageTimeline({ status, events }: { status: string; events: StageEvent[] }) {
  const { t } = useI18n();
  const rejected = status === "rejected";
  const idx = stageIndex(status);
  const steps = [
    { labelKey: "mw.stage_received", Icon: Clock },
    { labelKey: "mw.stage_review", Icon: FileText },
    { labelKey: "mw.stage_forwarded", Icon: Send },
    { labelKey: "mw.stage_done", Icon: CheckCircle2 },
  ];

  return (
    <div className="mw-stages">
      {rejected && (
        <p className="mw-rejected">
          <XCircle className="h-4 w-4" /> {t("mw.rejected_note")}
        </p>
      )}
      <ol className="mw-stage-track">
        {steps.map((s, i) => {
          const done = i <= idx;
          const Icon = done ? CheckCircle2 : s.Icon;
          const at = events[i]?.created_at;
          return (
            <li key={s.labelKey} className={`mw-stage ${done ? "is-done" : ""}`}>
              <span className="mw-stage-dot">
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="mw-stage-label">{t(s.labelKey)}</span>
              {at && (
                <span className="mw-stage-date">
                  {new Date(at).toLocaleDateString("sw-TZ", { day: "numeric", month: "short" })}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function StageControl({ request, onSaved }: { request: DepartmentRequest; onSaved: () => void }) {
  const { t } = useI18n();
  const [status, setStatus] = useState(request.status);
  const [note, setNote] = useState(request.adminNote ?? "");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setStatus(request.status);
    setNote(request.adminNote ?? "");
  }, [request.status, request.adminNote]);

  const table = request.kind === "idara" ? "department_submissions" : "challenges";

  const save = async () => {
    setBusy(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase.from(table) as any)
      .update({ status, admin_note: note.trim() || null })
      .eq("id", request.id);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("mw.stage_saved"));
    onSaved();
  };

  return (
    <div className="mw-control">
      <div className="mw-control-row">
        <Label htmlFor={`stage-${request.id}`} className="mw-control-label">
          {t("mw.change_stage")}
        </Label>
        <select
          id={`stage-${request.id}`}
          className="mw-select"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {STAGES.map((s) => (
            <option key={s.key} value={s.key}>
              {t(s.labelKey)}
            </option>
          ))}
        </select>
      </div>
      <Textarea
        rows={2}
        className="text-sm"
        placeholder={t("mw.note_placeholder")}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={2000}
      />
      <Button size="sm" disabled={busy} onClick={save} className="self-start">
        <Save className="mr-2 h-4 w-4" />
        {t("mw.save_stage")}
      </Button>
    </div>
  );
}
