import { supabase } from "@/integrations/supabase/client";

export type ReplyType = "message" | "letter" | "form";

/** Aina za maombi yanayosimamiwa na idara. */
export type DepartmentRequestKind = "idara" | "changamoto";

export type StudentReply = {
  id: string;
  request_id: string;
  kind: string;
  reply_type: ReplyType;
  subject: string;
  body: string;
  attachment_path: string | null;
  attachment_name: string | null;
  created_at: string;
};

export type StageEvent = {
  id: string;
  request_id: string;
  kind: string;
  status: string;
  note: string | null;
  created_at: string;
};

export type RequestRef = { id: string; kind: DepartmentRequestKind };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = () => supabase as any;

const REPLY_SELECT =
  "id,request_id,kind,reply_type,subject,body,attachment_path,attachment_name,created_at";

/** Majibu yote ya maombi ya idara, yaliyopangwa kwa tarehe. */
export async function loadStudentReplies(requests: RequestRef[]): Promise<StudentReply[]> {
  if (!requests.length) return [];
  const byKind = new Map<DepartmentRequestKind, string[]>();
  for (const r of requests) {
    const list = byKind.get(r.kind) ?? [];
    list.push(r.id);
    byKind.set(r.kind, list);
  }

  const groups = await Promise.all(
    [...byKind.entries()].map(async ([kind, ids]) => {
      const { data, error } = await db()
        .from("request_replies")
        .select(REPLY_SELECT)
        .eq("kind", kind)
        .in("request_id", ids)
        .order("created_at", { ascending: true });
      return error ? [] : ((data ?? []) as StudentReply[]);
    }),
  );

  return groups.flat().sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
}

/** Historia ya hatua kwa maombi ya idara. */
export async function loadDepartmentStageEvents(
  kinds: DepartmentRequestKind[],
): Promise<StageEvent[]> {
  if (!kinds.length) return [];
  const { data, error } = await db()
    .from("request_stage_history")
    .select("id,request_id,kind,status,note,created_at")
    .in("kind", kinds)
    .order("created_at", { ascending: true });
  if (error) return [];
  return (data ?? []) as StageEvent[];
}

const ALLOWED_FILE = /\.(pdf|docx?|xlsx?|png|jpe?g)$/i;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

/**
 * Kiongozi hutuma jibu la ombi. Barua na fomu ni aina za jibu zilezile,
 * hivyo zote huonekana kwenye ufuatiliaji wa mwanafunzi.
 */
export async function sendStudentReply(input: {
  requestId: string;
  kind: DepartmentRequestKind;
  replyType: ReplyType;
  subject: string;
  body: string;
  file?: File | null;
}): Promise<{ ok: boolean; error?: string }> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Ingia tena ili kutuma jibu." };

  let path: string | null = null;
  if (input.file) {
    if (input.file.size > MAX_FILE_BYTES) {
      return { ok: false, error: "Faili isizidi MB 5." };
    }
    if (!ALLOWED_FILE.test(input.file.name)) {
      return { ok: false, error: "Chagua PDF, Word, Excel au picha." };
    }
    const ext = input.file.name.split(".").pop()?.toLowerCase() ?? "bin";
    path = `${user.id}/${input.kind}/${input.requestId}/${crypto.randomUUID()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from("request-replies")
      .upload(path, input.file);
    if (uploadError) return { ok: false, error: "Faili haijatumwa. Jaribu tena." };
  }

  const { error } = await db()
    .from("request_replies")
    .insert({
      request_id: input.requestId,
      kind: input.kind,
      author_id: user.id,
      reply_type: input.replyType,
      subject: input.subject.trim(),
      body: input.body.trim(),
      attachment_path: path,
      attachment_name: input.file?.name ?? null,
    });

  if (error) {
    if (path) await supabase.storage.from("request-replies").remove([path]);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

/** Kiungo cha muda cha kupakua kiambatisho cha jibu. */
export async function replyAttachmentUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from("request-replies").createSignedUrl(path, 300);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
