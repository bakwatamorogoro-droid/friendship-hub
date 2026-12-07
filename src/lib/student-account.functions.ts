import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type ContactResult = { ok: true; email: string } | { ok: false; error: string };
type PasswordResult = { ok: true } | { ok: false; error: string };

async function saveStudentPhone(registration: string, phone: string) {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !key) return { ok: false as const, error: "Mfumo haujaandaliwa ipasavyo." };

  const response = await fetch(
    `${url}/rest/v1/students?registration_number=eq.${encodeURIComponent(registration)}`,
    {
      method: "PATCH",
      headers: {
        apikey: key,
        ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}),
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({ phone }),
    },
  );
  if (!response.ok) {
    console.error("[updateStudentContact] students update failed", response.status, await response.text());
    return { ok: false as const, error: "Imeshindikana kuhifadhi namba ya simu. Jaribu tena." };
  }
  const rows = (await response.json()) as unknown[];
  if (!Array.isArray(rows) || rows.length === 0) {
    console.error("[updateStudentContact] no student row for", registration);
    return { ok: false as const, error: "Rekodi yako ya mwanafunzi haijapatikana. Wasiliana na menejimenti." };
  }
  return { ok: true as const };
}

const contactSchema = z.object({
  phone: z.string().trim().min(7).max(20),
  email: z.string().trim().email().max(160),
  current_password: z.string().max(72).optional(),
});

export const updateStudentContact = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => contactSchema.parse(d))
  .handler(async ({ data, context }): Promise<ContactResult> => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: authUser, error: userError } = await supabaseAdmin.auth.admin.getUserById(
        context.userId,
      );
      const user = authUser?.user;
      if (userError || !user?.email) {
        return { ok: false, error: "Akaunti haijapatikana. Ingia tena kisha ujaribu." };
      }

      const meta = user.user_metadata ?? {};
      const registration = String(meta.registration_number ?? "")
        .trim()
        .toUpperCase();
      if (!registration) {
        return { ok: false, error: "Akaunti hii si ya mwanafunzi." };
      }

      const nextEmail = data.email.trim().toLowerCase();
      const emailChanged = nextEmail !== user.email.toLowerCase();
      if (emailChanged) {
        if (!data.current_password) {
          return { ok: false, error: "Weka nenosiri la sasa ili kubadilisha barua pepe." };
        }
        const { error: passwordError } = await supabaseAdmin.auth.signInWithPassword({
          email: user.email,
          password: data.current_password,
        });
        if (passwordError) {
          return { ok: false, error: "Nenosiri la sasa si sahihi." };
        }
      }

      const studentSaved = await saveStudentPhone(registration, data.phone);
      if (!studentSaved.ok) return studentSaved;

      const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
        context.userId,
        {
          ...(emailChanged ? { email: nextEmail, email_confirm: true } : {}),
          user_metadata: { ...meta, phone: data.phone },
        },
      );
      if (updateError) {
        if (/already|registered|exists|in use/i.test(updateError.message)) {
          return { ok: false, error: "Barua pepe hii tayari inatumika kwenye akaunti nyingine." };
        }
        return { ok: false, error: "Imeshindikana kuhifadhi taarifa. Jaribu tena." };
      }

      return { ok: true, email: nextEmail };
    } catch (error) {
      console.error("[updateStudentContact]", error);
      return { ok: false, error: "Imeshindikana kuhifadhi taarifa. Jaribu tena." };
    }
  });

const passwordSchema = z.object({
  current_password: z.string().min(1).max(72),
  new_password: z.string().min(6).max(72),
});

export const changeStudentPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => passwordSchema.parse(d))
  .handler(async ({ data, context }): Promise<PasswordResult> => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: authUser, error: userError } = await supabaseAdmin.auth.admin.getUserById(
        context.userId,
      );
      const user = authUser?.user;
      if (userError || !user?.email) {
        return { ok: false, error: "Akaunti haijapatikana. Ingia tena kisha ujaribu." };
      }

      const { error: passwordError } = await supabaseAdmin.auth.signInWithPassword({
        email: user.email,
        password: data.current_password,
      });
      if (passwordError) {
        return { ok: false, error: "Nenosiri la sasa si sahihi." };
      }

      const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
        context.userId,
        { password: data.new_password },
      );
      if (updateError) {
        return { ok: false, error: "Imeshindikana kubadilisha nenosiri. Jaribu tena." };
      }

      return { ok: true };
    } catch (error) {
      console.error("[changeStudentPassword]", error);
      return { ok: false, error: "Imeshindikana kubadilisha nenosiri. Jaribu tena." };
    }
  });
