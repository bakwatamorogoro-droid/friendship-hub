import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { GraduationCap, KeyRound, MapPin, Send, ShieldCheck } from "lucide-react";
import { FormSection } from "@/components/FormSection";
import { RegistrationPaused } from "@/components/RegistrationPaused";
import { rememberStudentReg } from "@/lib/student-registration";
import { CAMPUS_RADIUS_M, useCampusGate } from "@/lib/geofence";
import { saveStudentProfile } from "@/lib/student-auth.functions";
import { STUDENT_REGISTRATION_PAUSED } from "@/lib/registration";
import { supabase } from "@/integrations/supabase/client";
import { showStatus } from "@/lib/status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/jisajili")({
  head: () => ({
    meta: [
      { title: "Jisajili Mwanafunzi — MUMSO" },
      {
        name: "description",
        content:
          "Kila mwanafunzi wa MUM anatakiwa kujisajili hapa: majina, simu, REG namba, mwaka wa masomo na kozi.",
      },
      { property: "og:title", content: "Jisajili Mwanafunzi — MUMSO" },
      {
        property: "og:description",
        content: "Sajili taarifa zako za mwanafunzi kwenye mfumo wa MUMSO.",
      },
      { property: "og:type", content: "website" },
      { property: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudentSignupPage,
});

const YEARS = ["1", "2", "3", "4", "5"];

const schema = z
  .object({
    full_name: z.string().trim().min(4, "Jina kamili linahitajika.").max(120),
    phone: z
      .string()
      .trim()
      .regex(/^[+0-9\s-]{7,20}$/, "Namba ya simu si sahihi."),
    registration_number: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9][A-Z0-9/._ -]{3,59}$/, "Namba ya usajili si sahihi."),
    year_of_study: z.string().min(1, "Chagua mwaka wa masomo."),
    course: z.string().trim().min(2, "Kozi inahitajika.").max(120),
    email: z.string().trim().email("Barua pepe si sahihi.").max(160),
    password: z.string().min(8, "Nenosiri liwe na herufi 8 au zaidi.").max(72),
    confirm_password: z.string().min(8, "Rudia nenosiri lako.").max(72),
  })
  .refine((data) => data.password === data.confirm_password, {
    path: ["confirm_password"],
    message: "Nenosiri hazifanani.",
  });

function StudentSignupPage() {
  if (STUDENT_REGISTRATION_PAUSED) return <RegistrationPaused audience="student" />;
  return <StudentSignupForm />;
}

function StudentSignupForm() {
  const { t } = useI18n();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [signupError, setSignupError] = useState("");
  const [profileWarning, setProfileWarning] = useState("");
  const { gate, retry } = useCampusGate();
  const saveProfile = useServerFn(saveStudentProfile);
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    registration_number: "",
    year_of_study: "",
    course: "",
    email: "",
    password: "",
    confirm_password: "",
  });

  const years = YEARS.map((y) => `${t("form.year")} ${y}`);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError("");
    setProfileWarning("");
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      showStatus("error", parsed.error.issues[0]?.message ?? t("form.fill_all"));
      return;
    }
    if (gate.status !== "inside") {
      showStatus("error", t("form.verify_first"));
      return;
    }
    const { lat, lng, accuracy } = gate;
    setLoading(true);
    const {
      email,
      password,
      full_name,
      phone,
      registration_number,
      year_of_study,
      course,
    } = parsed.data;

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name,
          phone,
          registration_number,
          year_of_study,
          course,
          latitude: lat,
          longitude: lng,
          gps_accuracy: accuracy,
          role: "student",
        },
      },
    });

    if (authError) {
      setLoading(false);
      const raw = authError.message.toLowerCase();
      const message = raw.includes("already")
        ? "Barua pepe hii imetumika. Ingia kwenye akaunti yako."
        : raw.includes("invalid") && raw.includes("email")
          ? "Barua pepe hii haikubaliwi. Tumia barua pepe halisi (mf. Gmail, Yahoo au barua pepe ya chuo)."
          : authError.message;
      setSignupError(message);
      showStatus("error", message);
      return;
    }

    if (!authData.session || authData.user?.identities?.length === 0) {
      setLoading(false);
      const message =
        "Barua pepe hii inaweza kuwa imetumika. Ingia kwenye akaunti yako au tumia barua pepe nyingine.";
      setSignupError(message);
      showStatus("error", message);
      return;
    }

    const profile = await saveProfile({
      data: {
        full_name,
        phone,
        registration_number,
        year_of_study,
        course,
        latitude: lat,
        longitude: lng,
        accuracy,
      },
    });
    setLoading(false);

    if (!profile.ok) {
      setProfileWarning(profile.error);
      showStatus(
        "error",
        `Akaunti imefunguliwa lakini taarifa za mwanafunzi hazijahifadhiwa: ${profile.error}`,
      );
    }

    rememberStudentReg(registration_number);
    setDone(true);
    setForm({
      full_name: "",
      phone: "",
      registration_number: "",
      year_of_study: "",
      course: "",
      email: "",
      password: "",
      confirm_password: "",
    });
  };

  return (
    <div className="service-form-wrap page-shell page-shell-compact form-page section-y-sm !pt-0">
      <div className="digital-page-hero digital-page-hero--bleed">
        <h1 className="relative z-10 flex items-center gap-3 text-3xl font-bold md:text-4xl">
          <GraduationCap className="h-8 w-8" /> {t("signup.title")}
        </h1>
        <p className="relative z-10 mt-2 text-base text-primary-foreground/85 md:text-lg">
          {t("signup.lead")}
        </p>
      </div>

      {done ? (
        <div className="digital-card text-center">
          <ShieldCheck className="mx-auto h-12 w-12 text-primary" />
          <h2 className="mt-3 text-xl font-bold">Akaunti yako imefunguliwa!</h2>
          <p className="mt-2 text-muted-foreground">
            Sasa unaweza kuingia MUMSO Students kufuatilia maombi yako, kupokea majibu na
            barua kutoka kwa viongozi.
          </p>
          {profileWarning && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Taarifa za usajili hazijahifadhiwa kikamilifu: {profileWarning}. Wasiliana na
              msimamizi wa mfumo.
            </p>
          )}
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button asChild>
              <Link to="/students/dashboard">Nenda kwenye akaunti yangu</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/students/login">Ingia</Link>
            </Button>
            <Button variant="outline" onClick={() => setDone(false)}>
              Jisajili mwingine
            </Button>
          </div>
        </div>
      ) : gate.status !== "inside" ? (
        <div className="digital-card text-center">
          <MapPin className="mx-auto h-12 w-12 text-primary" />
          {gate.status === "checking" && (
            <>
              <h2 className="mt-3 text-xl font-bold">{t("geofence.checking_title")}</h2>
              <p className="mt-2 text-muted-foreground">{t("geofence.checking_hint")}</p>
            </>
          )}
          {gate.status === "outside" && (
            <>
              <h2 className="mt-3 text-xl font-bold">{t("geofence.outside_title")}</h2>
              <p className="mt-2 text-muted-foreground">
                Uko mita {gate.distance.toLocaleString()} kutoka kituo cha chuo
                (kinachokubalika: {CAMPUS_RADIUS_M.toLocaleString()} m).
                {gate.accuracy > 0 && ` Usahihi wa GPS: ±${gate.accuracy.toLocaleString()} m.`}
              </p>
              <Button className="mt-5" onClick={retry}>
                {t("common.try_again")}
              </Button>
            </>
          )}
          {(gate.status === "denied" || gate.status === "unsupported") && (
            <>
              <h2 className="mt-3 text-xl font-bold">{t("geofence.denied_title")}</h2>
              <p className="mt-2 text-muted-foreground">{t("geofence.denied_hint")}</p>
              <Button className="mt-5" onClick={retry}>
                {t("common.try_again")}
              </Button>
            </>
          )}
        </div>
      ) : (
        <form onSubmit={submit} className="digital-card">
          <FormSection step={1} title={t("form.step_identity")} hint={t("form.step_identity_hint")}>
            <div className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm text-primary">
              <MapPin className="h-4 w-4" /> {gate.distance.toLocaleString()} m
              {gate.accuracy > 0 && ` · ±${gate.accuracy.toLocaleString()} m`}
            </div>
            <div className="form-grid">
              <div className="space-y-2 digital-field">
                <Label>{t("form.full_name")} *</Label>
                <Input
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2 digital-field">
                <Label>{t("form.phone")} *</Label>
                <Input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+255 7XX XXX XXX"
                  required
                />
              </div>
              <div className="space-y-2 digital-field">
                <Label>{t("form.reg_number")} *</Label>
                <Input
                  value={form.registration_number}
                  onChange={(e) => setForm({ ...form, registration_number: e.target.value })}
                  placeholder={t("form.reg_placeholder")}
                  required
                />
              </div>
              <div className="space-y-2 digital-field">
                <Label>{t("lsignup.year_label")} *</Label>
                <Select
                  value={form.year_of_study}
                  onValueChange={(v) => setForm({ ...form, year_of_study: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("lsignup.year_placeholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map((y) => (
                      <SelectItem key={y} value={y}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 digital-field">
                <Label>{t("lsignup.course_label")} *</Label>
                <Input
                  value={form.course}
                  onChange={(e) => setForm({ ...form, course: e.target.value })}
                  placeholder={t("lsignup.course_placeholder")}
                  required
                />
              </div>
            </div>
          </FormSection>

          <FormSection
            step={2}
            title="Akaunti ya MUMSO Students"
            hint="Utaitumia kuingia, kufuatilia maombi yako na kupokea majibu."
          >
            <div className="form-grid">
              <div className="space-y-2 digital-field">
                <Label>Barua pepe *</Label>
                <Input
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="jina@mfano.com"
                  required
                />
              </div>
              <div className="space-y-2 digital-field">
                <Label className="flex items-center gap-1.5">
                  <KeyRound className="h-4 w-4" /> Nenosiri *
                </Label>
                <Input
                  type="password"
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  minLength={8}
                  required
                />
              </div>
              <div className="space-y-2 digital-field">
                <Label>Rudia nenosiri *</Label>
                <Input
                  type="password"
                  autoComplete="new-password"
                  value={form.confirm_password}
                  onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
                  minLength={8}
                  required
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Nenosiri liwe na herufi 8 au zaidi. Utalitumia kuingia kwenye MUMSO Students.
            </p>
          </FormSection>

          <FormSection step={3} title={t("form.step_submit")}>
            {signupError && (
              <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                {signupError}{" "}
                <Link to="/students/login" className="font-semibold underline">
                  Ingia hapa
                </Link>
              </div>
            )}
            <Button type="submit" size="lg" className="form-submit" disabled={loading}>
              <Send className="mr-2 h-5 w-5" />
              {loading ? t("common.sending") : t("signup.title")}
            </Button>
          </FormSection>
        </form>
      )}
    </div>
  );
}
