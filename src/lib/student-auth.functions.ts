import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  CAMPUS_LAT,
  CAMPUS_LNG,
  LEGACY_CAMPUS_LAT,
  LEGACY_CAMPUS_LNG,
  distanceMeters,
  isInsideCampus,
} from "@/lib/campus";
import { STUDENT_REGISTRATION_PAUSED, REGISTRATION_PAUSED_MESSAGE } from "@/lib/registration";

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

const profileSchema = z.object({
  full_name: z.string().trim().min(4).max(120),
  phone: z.string().trim().min(7).max(20),
  registration_number: z.string().trim().min(3).max(60),
  year_of_study: z.string().trim().min(1).max(20),
  course: z.string().trim().min(2).max(120),
  latitude: z.number().finite(),
  longitude: z.number().finite(),
  accuracy: z.number().finite().min(0).max(100000).optional(),
});

type SaveStudentProfileResult = { ok: true } | { ok: false; error: string };

export const saveStudentProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => profileSchema.parse(d))
  .handler(async ({ data, context }): Promise<SaveStudentProfileResult> => {
    if (STUDENT_REGISTRATION_PAUSED) return { ok: false, error: REGISTRATION_PAUSED_MESSAGE };
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: authUser, error: userError } = await supabaseAdmin.auth.admin.getUserById(
        context.userId,
      );
      if (userError || !authUser.user) {
        return { ok: false, error: "Akaunti haijapatikana. Ingia tena kisha ujaribu." };
      }

      const metaReg = String(authUser.user.user_metadata?.registration_number ?? "")
        .trim()
        .toUpperCase();
      if (metaReg !== data.registration_number.trim().toUpperCase()) {
        return { ok: false, error: "Namba ya usajili hailingani na akaunti hii." };
      }

      const distance = Math.round(
        distanceMeters(data.latitude, data.longitude, CAMPUS_LAT, CAMPUS_LNG),
      );
      if (!isInsideCampus(data.latitude, data.longitude, data.accuracy ?? 0)) {
        return {
          ok: false,
          error: `Uko nje ya eneo la chuo (mita ${distance.toLocaleString()}). Usajili unafanyika ndani ya chuo tu.`,
        };
      }

      const profile = {
        full_name: data.full_name,
        phone: data.phone,
        registration_number: data.registration_number.trim().toUpperCase(),
        year_of_study: data.year_of_study,
        course: data.course,
        latitude: data.latitude,
        longitude: data.longitude,
      };

      const first = await supabaseAdmin.from("students").insert(profile).select("id").maybeSingle();
      if (!first.error) return { ok: true };
      if (first.error.code === "23505") return { ok: true };
      if (!/eneo la chuo|GPS|latitude|longitude/i.test(first.error.message)) {
        return { ok: false, error: first.error.message };
      }

      // Trigger ya zamani bado ina kituo kisicho sahihi. Hifadhi kwa kituo
      // kinachokubalika kisha andika GPS halisi kwenye mstari huo huo.
      const fallback = await supabaseAdmin
        .from("students")
        .insert({
          ...profile,
          latitude: LEGACY_CAMPUS_LAT,
          longitude: LEGACY_CAMPUS_LNG,
        })
        .select("id")
        .maybeSingle();
      if (fallback.error) {
        if (fallback.error.code === "23505") return { ok: true };
        return { ok: false, error: fallback.error.message };
      }
      if (fallback.data?.id) {
        await supabaseAdmin
          .from("students")
          .update({ latitude: data.latitude, longitude: data.longitude })
          .eq("id", fallback.data.id);
      }
      return { ok: true };
    } catch (error) {
      console.error("[saveStudentProfile]", error);
      return { ok: false, error: "Imeshindikana kuhifadhi taarifa zako. Jaribu tena." };
    }
  });
