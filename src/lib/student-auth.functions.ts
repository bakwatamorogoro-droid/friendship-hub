import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

type StudentLoginResult =
  | {
      ok: true;
      access_token: string;
      refresh_token: string;
      registration_number: string;
    }
  | { ok: false; error: string };

const INVALID_LOGIN = "Namba ya usajili au nenosiri si sahihi. Jaribu tena.";

export const studentLogin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        registration_number: z.string().trim().min(3).max(60),
        password: z.string().min(1).max(72),
      })
      .parse(d),
  )
  .handler(async ({ data }): Promise<StudentLoginResult> => {
    const registrationNumber = data.registration_number.trim().toUpperCase();

    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

      let page = 1;
      let student: { email?: string | null } | null = null;

      while (!student) {
        const { data: list, error } = await supabaseAdmin.auth.admin.listUsers({
          page,
          perPage: 1000,
        });
        if (error) throw new Error(error.message);

        student =
          list.users.find(
            (user) =>
              String(user.user_metadata?.registration_number ?? "")
                .trim()
                .toUpperCase() === registrationNumber,
          ) ?? null;

        if (student || !list.nextPage) break;
        page = list.nextPage;
      }

      if (!student?.email) return { ok: false, error: INVALID_LOGIN };

      const { data: signIn, error: signInError } =
        await supabaseAdmin.auth.signInWithPassword({
          email: student.email,
          password: data.password,
        });

      if (signInError || !signIn.session) return { ok: false, error: INVALID_LOGIN };

      return {
        ok: true,
        access_token: signIn.session.access_token,
        refresh_token: signIn.session.refresh_token,
        registration_number: registrationNumber,
      };
    } catch (error) {
      console.error("[studentLogin]", error);
      return { ok: false, error: "Imeshindikana kuingia. Jaribu tena." };
    }
  });
