import { useEffect, useState } from "react";
import { FileText, LoaderCircle, MessageSquare, Paperclip, Send, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import {
  sendStudentReply,
  type DepartmentRequestKind,
  type ReplyType,
} from "@/lib/student-replies";

export type ReplyTarget = {
  id: string;
  kind: DepartmentRequestKind;
  studentName: string;
  registrationNumber?: string | null;
  title: string;
};

const TYPES: Array<{ value: ReplyType; labelKey: string; Icon: typeof MessageSquare }> = [
  { value: "message", labelKey: "mw.reply_message", Icon: MessageSquare },
  { value: "letter", labelKey: "mw.reply_letter", Icon: FileText },
  { value: "form", labelKey: "mw.reply_form", Icon: FileText },
];

/**
 * Kiongozi hujibu ombi la mwanafunzi. Jibu huonekana mara moja kwenye
 * ufuatiliaji wa mwanafunzi (barua, ujumbe au fomu).
 */
export function RequestReplyDialog({
  target,
  open,
  onOpenChange,
  defaultType = "message",
  onSent,
}: {
  target: ReplyTarget | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultType?: ReplyType;
  onSent: () => void;
}) {
  const { t } = useI18n();
  const [type, setType] = useState<ReplyType>(defaultType);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setType(defaultType);
    setSubject("");
    setBody("");
    setFile(null);
    setError("");
  }, [open, defaultType, target?.id]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target || busy) return;
    setBusy(true);
    setError("");
    const res = await sendStudentReply({
      requestId: target.id,
      kind: target.kind,
      replyType: type,
      subject,
      body,
      file,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? t("mw.reply_failed"));
      return;
    }
    toast.success(t("mw.reply_sent"));
    onOpenChange(false);
    onSent();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            {defaultType === "letter" ? t("mw.send_letter") : t("mw.reply_request")}
          </DialogTitle>
          <DialogDescription>
            {target ? (
              <>
                {target.studentName}
                {target.registrationNumber ? ` · ${target.registrationNumber}` : ""} —{" "}
                {target.title}
              </>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={send} className="space-y-4">
          <div className="mw-reply-types" role="group" aria-label={t("mw.reply_type")}>
            {TYPES.map(({ value, labelKey, Icon }) => (
              <button
                key={value}
                type="button"
                className={`mw-reply-type ${type === value ? "is-active" : ""}`}
                onClick={() => setType(value)}
                aria-pressed={type === value}
              >
                <Icon className="h-4 w-4" />
                {t(labelKey)}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <Label htmlFor={`reply-subject-${target?.id ?? "new"}`}>{t("mw.subject")} *</Label>
            <Input
              id={`reply-subject-${target?.id ?? "new"}`}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              maxLength={200}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`reply-body-${target?.id ?? "new"}`}>{t("mw.reply_body")} *</Label>
            <Textarea
              id={`reply-body-${target?.id ?? "new"}`}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={6}
              required
              maxLength={10000}
            />
          </div>

          <div className="space-y-2">
            <Label
              htmlFor={`reply-file-${target?.id ?? "new"}`}
              className="flex items-center gap-1"
            >
              <Paperclip className="h-4 w-4" /> {t("mw.reply_attachment")}
            </Label>
            <Input
              key={file ? "selected" : "empty"}
              id={`reply-file-${target?.id ?? "new"}`}
              type="file"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <p className="text-xs text-muted-foreground">{t("mw.reply_file_hint")}</p>
          </div>

          <p className="mw-reply-visibility">
            <ShieldCheck className="h-4 w-4" /> {t("mw.reply_visibility")}
          </p>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <Button
            type="submit"
            disabled={busy || !subject.trim() || !body.trim()}
            className="w-full sm:w-auto"
          >
            {busy ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {t("mw.reply_send")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
