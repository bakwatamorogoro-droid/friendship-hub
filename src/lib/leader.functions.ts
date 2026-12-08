import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const regToEmail = (reg: string) =>
  `${reg.toLowerCase().replace(/[^a-z0-9]/g, "-")}@leader.mumso.local`;

const PENDING = "PENDING_APPROVAL";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

// `%` na `_` ni wildcards za ILIKE; tunaziepusha kabla ya kutafuta kwa jina.
const escapeLike = (s: string) => s.trim().replace(/[%_\\]/g, "\\$&");

const signupSchema = z.object({
  full_name: z.string().trim().min(4).max(120),
  registration_number: z.string().trim().min(4).max(60),
  course: z.string().trim().min(2).max(120),
  year_of_study: z.string().trim().min(1).max(40),
  position: z.string().trim().min(1).max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9\s-]{7,20}$/),
  department_id: z.string().uuid(),
  password: z.string().min(6).max(72),
});

// Usajili mpya wa kiongozi: akaunti inaundwa ikiwa imefungwa hadi Admin Mkuu aidhinishe.
// Nenosiri halihifadhiwi kwenye jedwali la maombi.
export const submitLeaderApplication = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => signupSchema.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const reg = data.registration_number.toUpperCase();
    const { data: dept } = await supabaseAdmin
      .from("departments")
      .select("id")
      .eq("id", data.department_id)
      .eq("active", true)
      .maybeSingle();
    if (!dept) throw new Error("Wizara uliyochagua haipatikani.");
    const { data: existing } = await (supabaseAdmin.from("leader_applications") as any)
      .select("id,status")
      .eq("registration_number", reg)
      .in("status", ["pending", "approved"])
      .maybeSingle();
    if (existing)
      throw new Error(
        existing.status === "approved"
          ? "REG hii tayari ina akaunti ya kiongozi. Ingia."
          : "Ombi la REG hii tayari linasubiri idhini.",
      );

    const email = regToEmail(reg);
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: data.password,
      email_confirm: true,
      ban_duration: "876000h",
      user_metadata: {
        full_name: data.full_name,
        registration_number: reg,
        position: data.position,
      },
    });
    if (error || !created.user) {
      const m = (error?.message ?? "").toLowerCase();
      if (m.includes("already") || m.includes("exists") || m.includes("registered"))
        throw new Error("REG hii tayari ina akaunti. Wasiliana na menejimenti.");
      if (m.includes("weak") || m.includes("guess") || m.includes("password"))
        throw new Error(
          "Nenosiri hili ni dhaifu au linajulikana sana. Chagua nenosiri gumu zaidi (mf. herufi, namba na alama, kama Mumso#2026Kiongozi).",
        );
      console.error("[leader signup]", error?.message);
      throw new Error("Usajili haujakamilika. Jaribu tena.");
    }
    const { error: insErr } = await (supabaseAdmin.from("leader_applications") as any).insert({
      full_name: data.full_name,
      registration_number: reg,
      course: data.course,
      year_of_study: data.year_of_study,
      position: data.position,
      phone: data.phone,
      department_id: data.department_id,
      password_hash: PENDING,
      status: "pending",
      approved_user_id: created.user.id,
    });
    if (insErr) {
      await supabaseAdmin.auth.admin.deleteUser(created.user.id);
      throw new Error("Usajili haujakamilika. Jaribu tena.");
    }
    return { ok: true };
  });

async function assertManagement(context: any) {
  const { data: roles } = await context.supabase
    .from("user_roles")
    .select("role,department_id")
    .eq("user_id", context.userId);
  const rows = (roles ?? []) as Array<{ role: string; department_id: string | null }>;
  if (rows.some((r) => r.role === "admin")) return;

  const leader = rows.find((r) => r.role === "leader" && r.department_id);
  if (!leader?.department_id)
    throw new Error("Huna ruhusa. Wizara ya Habari na Mawasiliano ndiyo Management Mkuu.");

  const { data: dept } = await context.supabase
    .from("departments")
    .select("slug")
    .eq("id", leader.department_id)
    .maybeSingle();
  if (dept?.slug !== "habari")
    throw new Error("Huna ruhusa. Wizara ya Habari na Mawasiliano ndiyo Management Mkuu.");
}

/** Orodha ya maombi ya viongozi kwa Management Mkuu (Wizara ya Habari). */
export const listLeaderApplications = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertManagement(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: rows, error }, { data: depts }] = await Promise.all([
      (supabaseAdmin.from("leader_applications") as any)
        .select(
          "id,full_name,registration_number,course,year_of_study,position,phone,department_id,status,created_at,approved_user_id",
        )
        .order("created_at", { ascending: false })
        .limit(200),
      supabaseAdmin.from("departments").select("id,name,slug").order("name"),
    ]);
    if (error) throw new Error(error.message);
    return { rows: (rows ?? []) as any[], departments: (depts ?? []) as any[] };
  });

export const approveLeaderApplication = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ applicationId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertManagement(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: app } = await (supabaseAdmin.from("leader_applications") as any)
      .select("*")
      .eq("id", data.applicationId)
      .maybeSingle();
    if (!app) throw new Error("Ombi halijapatikana");
    if (app.status === "approved") throw new Error("Ombi hili tayari limeidhinishwa");
    if (!app.department_id) throw new Error("Ombi halina wizara.");

    const email = regToEmail(app.registration_number);
    let userId: string | null = app.approved_user_id ?? null;
    if (userId) {
      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
        ban_duration: "none",
      });
      if (error) throw new Error("Akaunti haijafunguliwa: " + error.message);
    } else {
      // Maombi ya zamani (kabla ya mfumo mpya)
      const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: app.password_hash,
        email_confirm: true,
        user_metadata: { full_name: app.full_name, registration_number: app.registration_number },
      });
      if (error || !created.user) throw new Error(error?.message ?? "Imeshindikana kuunda akaunti");
      userId = created.user.id;
    }

    await (supabaseAdmin.from("profiles") as any).upsert(
      { id: userId, full_name: app.full_name, phone: app.phone ?? null },
      { onConflict: "id" },
    );
    await (supabaseAdmin.from("user_roles") as any)
      .delete()
      .eq("user_id", userId)
      .eq("role", "leader");
    const { error: rErr } = await (supabaseAdmin.from("user_roles") as any).insert({
      user_id: userId,
      role: "leader",
      department_id: app.department_id,
    });
    if (rErr) throw new Error(rErr.message);

    // Wizara ya kiongozi ionekane kwenye Huduma za Wanafunzi mara moja.
    await (supabaseAdmin.from("departments") as any)
      .update({ active: true })
      .eq("id", app.department_id);

    // Unda ukurasa wake wa umma ikiwa haupo, ili kiongozi aone na kuhariri ukurasa wake.
    // `user_id` humfunga ukurasa na akaunti yake; `published` hubaki kwa Menejimenti.
    // Kabla ya migrasheni ya umiliki, safu hizo hazipo — uthibitisho usikwame.
    const { data: existingPage } = await (supabaseAdmin.from("leaders") as any)
      .select("id")
      .ilike("full_name", escapeLike(app.full_name))
      .limit(1)
      .maybeSingle();
    if (!existingPage) {
      const base = slugify(app.full_name) || `kiongozi-${Date.now().toString().slice(-6)}`;
      const { data: clash } = await (supabaseAdmin.from("leaders") as any)
        .select("id")
        .eq("slug", base)
        .maybeSingle();
      const slug = clash ? `${base}-${Date.now().toString().slice(-4)}` : base;
      const { error: insErr } = await (supabaseAdmin.from("leaders") as any).insert({
        slug,
        full_name: app.full_name,
        position: app.position,
        phone: app.phone ?? null,
        published: true,
        user_id: userId,
        department_id: app.department_id,
      });
      if (insErr?.message?.includes("user_id")) {
        await (supabaseAdmin.from("leaders") as any).insert({
          slug,
          full_name: app.full_name,
          position: app.position,
          phone: app.phone ?? null,
          published: true,
        });
      }
    } else {
      const { error: linkErr } = await (supabaseAdmin.from("leaders") as any)
        .update({
          user_id: userId,
          department_id: app.department_id,
        })
        .eq("id", existingPage.id)
        .is("user_id", null);
      // Safu haipo bado; wasifu upo tayari hivyo hakuna cha kuunganisha.
      if (linkErr && !linkErr.message.includes("user_id")) throw new Error(linkErr.message);
    }

    await (supabaseAdmin.from("leader_applications") as any)
      .update({
        status: "approved",
        approved_user_id: userId,
        password_hash: PENDING,
        updated_at: new Date().toISOString(),
      })
      .eq("id", app.id);
    return { ok: true, email };
  });

export const rejectLeaderApplication = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ applicationId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertManagement(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: app } = await (supabaseAdmin.from("leader_applications") as any)
      .select("approved_user_id,status")
      .eq("id", data.applicationId)
      .maybeSingle();
    if (app?.approved_user_id) {
      await (supabaseAdmin.from("user_roles") as any)
        .delete()
        .eq("user_id", app.approved_user_id)
        .eq("role", "leader");
      await supabaseAdmin.auth.admin.deleteUser(app.approved_user_id);
    }
    const { error } = await (supabaseAdmin.from("leader_applications") as any)
      .update({
        status: "rejected",
        approved_user_id: null,
        password_hash: PENDING,
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.applicationId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/**
 * Kiongozi aliyeidhinishwa huhakikisha ukurasa wake wa umma upo na umeunganishwa
 * naye. Huthibitisha ombi lake mwenyewe kwa REG iliyothibitishwa na akaunti —
 * si kwa jina la metadata, ambalo mtumiaji anaweza kulibadilisha.
 */
export const linkOwnLeaderPage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: app } = await (supabaseAdmin.from("leader_applications") as any)
      .select("full_name,position,phone,department_id,status")
      .eq("approved_user_id", context.userId)
      .eq("status", "approved")
      .maybeSingle();
    if (!app) return { ok: false as const, fullName: null };

    const { data: mine } = await (supabaseAdmin.from("leaders") as any)
      .select("id")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (mine) return { ok: true as const, created: false, fullName: app.full_name };

    const { data: existing } = await (supabaseAdmin.from("leaders") as any)
      .select("id")
      .ilike("full_name", escapeLike(app.full_name))
      .limit(1)
      .maybeSingle();
    if (existing) {
      const { error } = await (supabaseAdmin.from("leaders") as any)
        .update({ user_id: context.userId, department_id: app.department_id })
        .eq("id", existing.id)
        .is("user_id", null);
      // Safu haipo kabla ya migrasheni ya umiliki; kosa hilo halizuii kuingia.
      if (error && !error.message.includes("user_id")) throw new Error(error.message);
      return { ok: true as const, created: false, fullName: app.full_name };
    }

    const base = slugify(app.full_name) || `kiongozi-${Date.now().toString().slice(-6)}`;
    const { data: clash } = await (supabaseAdmin.from("leaders") as any)
      .select("id")
      .eq("slug", base)
      .maybeSingle();
    const slug = clash ? `${base}-${Date.now().toString().slice(-4)}` : base;
    const row = {
      slug,
      full_name: app.full_name,
      position: app.position,
      phone: app.phone ?? null,
      published: true,
    };
    const { error } = await (supabaseAdmin.from("leaders") as any).insert({
      ...row,
      user_id: context.userId,
      department_id: app.department_id,
    });
    if (error?.message?.includes("user_id")) {
      await (supabaseAdmin.from("leaders") as any).insert(row);
    } else if (error) {
      throw new Error(error.message);
    }
    return { ok: true as const, created: true, fullName: app.full_name };
  });
