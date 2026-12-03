import { useEffect, useMemo, useState } from "react";
import { Download, FileText, LoaderCircle, Mail, Paperclip, Send, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n";
import type { DepartmentRequest } from "@/lib/department-requests";
import {
  createPdfFile,
  createWordFile,
  downloadPdfLetter,
  downloadWordLetter,
  type LetterExportData,
} from "@/lib/letter-export";
import {
  loadStudentReplies,
  replyAttachmentUrl,
  sendStudentReply,
  type StudentReply,
} from "@/lib/student-replies";

type LetterSender = { name?: string; position?: string; department?: string };

/** Kiongozi hutuma barua kwa mwanafunzi; barua huonekana kwenye ufuatiliaji. */
export function LettersPanel({
  requests,
  onChanged,
  sender,
}: {
  requests: DepartmentRequest[];
  onChanged: () => void;
  sender?: LetterSender;
}) {
  const { t } = useI18n();
  const [replies, setReplies] = useState<StudentReply[]>([]);
  const [version, setVersion] = useState(0);
  const [requestId, setRequestId] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [attachFormat, setAttachFormat] = useState<"word" | "pdf" | "none">("word");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const refs = useMemo(() => requests.map((r) => ({ id: r.id, kind: r.kind })), [requests]);

  useEffect(() => {
    let alive = true;
    loadStudentReplies(refs).then((rows) => {
      if (alive) setReplies(rows.filter((r) => r.reply_type === "letter"));
    });
    return () => {
      alive = false;
    };
  }, [refs, version]);

  const requestMap = useMemo(() => new Map(requests.map((r) => [r.id, r] as const)), [requests]);

  const letters = useMemo(
    () =>
      replies
        .filter((r) => requestMap.has(r.request_id))
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1)),
    [replies, requestMap],
  );

  const exportData = (
    request: DepartmentRequest | undefined,
    subjectValue = subject,
    bodyValue = body,
  ): LetterExportData => ({
    subject: subjectValue,
    body: bodyValue,
    studentName: request?.studentName,
    registrationNumber: request?.registrationNumber,
    requestTitle: request?.title,
    senderName: sender?.name,
    senderPosition: sender?.position,
    departmentName: sender?.department,
  });

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const request = requestMap.get(requestId);
    if (!request) {
      setError(t("mw.choose_request"));
      return;
    }
    if (subject.trim().length < 3 || body.trim().length < 5) {
      setError(t("mw.message_too_short"));
      return;
    }
    setBusy(true);
    setError("");
    let attachment = file;
    try {
      if (!attachment && attachFormat !== "none") {
        const data = exportData(request);
        attachment = attachFormat === "word" ? createWordFile(data) : await createPdfFile(data);
      }
    } catch {
      setBusy(false);
      setError("Imeshindikana kuunda nakala ya barua. Jaribu tena.");
      return;
    }
    const res = await sendStudentReply({
      requestId: request.id,
      kind: request.kind,
      replyType: "letter",
      subject,
      body,
      file: attachment,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? t("mw.reply_failed"));
      return;
    }
    toast.success(t("mw.letter_sent"));
    setSubject("");
    setBody("");
    setFile(null);
    setRequestId("");
    setVersion((v) => v + 1);
    onChanged();
  };

  return (
    <div className="mw-panel">
      <div className="mw-panel-head">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Mail className="h-5 w-5 text-primary" />
          {t("mw.letters")}
          <span className="mw-count">{letters.length}</span>
        </h2>
        <span className="mw-count">{t("mw.letters_scope")}</span>
      </div>

      <form onSubmit={send} className="mw-form mw-letter-form">
        <p className="mw-form-lead">{t("mw.letters_lead")}</p>

        <div className="space-y-2">
          <Label htmlFor="letter-request">{t("mw.choose_request")} *</Label>
          <select
            id="letter-request"
            className="mw-select w-full"
            value={requestId}
            onChange={(e) => setRequestId(e.target.value)}
            required
            disabled={!requests.length}
          >
            <option value="">{t("mw.choose_request_ph")}</option>
            {requests.map((r) => (
              <option key={`${r.kind}-${r.id}`} value={r.id}>
                {r.studentName} — {r.title} ({r.registrationNumber})
              </option>
            ))}
          </select>
          {!requests.length && (
            <p className="text-xs text-muted-foreground">{t("mw.no_requests")}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="letter-subject">{t("mw.subject")} *</Label>
          <Input
            id="letter-subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
            maxLength={200}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="letter-body">{t("mw.letter_body")} *</Label>
          <Textarea
            id="letter-body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={6}
            required
            maxLength={10000}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="letter-format">Nakala ya barua</Label>
          <select
            id="letter-format"
            className="mw-select w-full"
            value={attachFormat}
            onChange={(e) => setAttachFormat(e.target.value as "word" | "pdf" | "none")}
          >
            <option value="word">Word (.doc) — ambatisha kwenye barua</option>
            <option value="pdf">PDF (.pdf) — ambatisha kwenye barua</option>
            <option value="none">Hakuna — nitapakia faili mwenyewe</option>
          </select>
          <p className="text-xs text-muted-foreground">
            Nakala hii itaundwa kutoka kwa maudhui ya barua na kuambatishwa kwa mwanafunzi.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!subject.trim() || !body.trim()}
            onClick={() => downloadWordLetter(exportData(requestMap.get(requestId)))}
          >
            <Download className="h-4 w-4" /> Pakua Word
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!subject.trim() || !body.trim()}
            onClick={() => void downloadPdfLetter(exportData(requestMap.get(requestId)))}
          >
            <Download className="h-4 w-4" /> Pakua PDF
          </Button>
        </div>

        <div className="space-y-2">
          <Label htmlFor="letter-file" className="flex items-center gap-1">
            <Paperclip className="h-4 w-4" /> {t("mw.reply_attachment")}
          </Label>
          <Input
            key={file ? "selected" : "empty"}
            id="letter-file"
            type="file"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <p className="text-xs text-muted-foreground">
            {t("mw.reply_file_hint")} Ukipakia faili hapa, litatumika badala ya nakala iliyoundwa.
          </p>
        </div>

        <p className="mw-reply-visibility">
          <ShieldCheck className="h-4 w-4" /> {t("mw.reply_visibility")}
        </p>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" disabled={busy || !requestId} className="self-start">
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {t("mw.send_letter")}
        </Button>
      </form>

      <div className="mw-messages">
        <h3 className="mw-subhead">
          <FileText className="h-4 w-4" /> {t("mw.sent_letters")}
        </h3>
        {letters.length === 0 ? (
          <p className="mw-empty">{t("mw.letters_empty")}</p>
        ) : (
          <ul className="mw-list">
            {letters.map((letter) => {
              const request = requestMap.get(letter.request_id);
              return (
                <li key={letter.id} className="mw-message">
                  <div className="mw-message-top">
                    <strong>{letter.subject}</strong>
                    <span className="mw-count">
                      {new Date(letter.created_at).toLocaleDateString("sw-TZ")}
                    </span>
                  </div>
                  <p className="mw-message-dept">
                    {request
                      ? `${request.studentName} · ${request.registrationNumber} — ${request.title}`
                      : t("mw.unknown_student")}
                  </p>
                  <p className="mw-message-body">{letter.body}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        downloadWordLetter(exportData(request, letter.subject, letter.body))
                      }
                    >
                      <Download className="h-4 w-4" /> Word
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        void downloadPdfLetter(exportData(request, letter.subject, letter.body))
                      }
                    >
                      <Download className="h-4 w-4" /> PDF
                    </Button>
                    {letter.attachment_path && (
                      <LetterAttachment
                        path={letter.attachment_path}
                        name={letter.attachment_name}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function LetterAttachment({ path, name }: { path: string; name: string | null }) {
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
    <Button variant="outline" size="sm" onClick={open} disabled={busy}>
      <Download className="h-4 w-4" /> {name ?? t("mw.download")}
    </Button>
  );
}
