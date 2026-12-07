import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  CheckCircle2,
  KeyRound,
  LoaderCircle,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import { StudentAccountShell } from "@/components/student-account/StudentAccountShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { changeStudentPassword, updateStudentContact } from "@/lib/student-account.functions";

export const Route = createFileRoute("/students/account")({
  head: () => ({
    meta: [
      { title: "Mipangilio ya Akaunti — MUMSO Students" },
      {
        name: "description",
        content: "Badilisha namba ya simu, barua pepe na nenosiri la akaunti yako ya MUMSO Students.",
      },
    ],
  }),
  component: StudentAccountPage,
});

function StudentAccountPage() {
  const updateContact = useServerFn(updateStudentContact);
  const updatePassword = useServerFn(changeStudentPassword);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [currentEmail, setCurrentEmail] = useState("");
  const [contactPassword, setContactPassword] = useState("");
  const [contactSaving, setContactSaving] = useState(false);
  const [contactMessage, setContactMessage] = useState("");
  const [contactError, setContactError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    let alive = true;
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!alive || !user) return;
      const meta = user.user_metadata ?? {};
      setEmail(user.email ?? "");
      setCurrentEmail(user.email ?? "");
      setPhone(String(meta.phone ?? ""));
      const registration = String(meta.registration_number ?? "").trim();
      if (!registration) return;
      const { data } = await supabase.rpc("student_lookup", { _reg: registration });
      if (alive && data?.[0]?.phone) setPhone(String(data[0].phone));
    });
    return () => {
      alive = false;
    };
  }, []);

  const emailChanged = email.trim().toLowerCase() !== currentEmail.toLowerCase();

  const saveContact = async (event: React.FormEvent) => {
    event.preventDefault();
    setContactMessage("");
    setContactError("");
    if (!phone.trim() || !email.trim()) {
      setContactError("Jaza namba ya simu na barua pepe.");
      return;
    }
    if (emailChanged && !contactPassword) {
      setContactError("Weka nenosiri la sasa ili kubadilisha barua pepe.");
      return;
    }
    setContactSaving(true);
    try {
      const result = await updateContact({
        data: {
          phone: phone.trim(),
          email: email.trim(),
          current_password: emailChanged ? contactPassword : undefined,
        },
      });
      if (!result.ok) {
        setContactError(result.error);
        return;
      }
      await supabase.auth.refreshSession();
      setEmail(result.email);
      setCurrentEmail(result.email);
      setContactPassword("");
      setContactMessage("Taarifa zako za mawasiliano zimehifadhiwa.");
    } catch {
      setContactError("Imeshindikana kuhifadhi taarifa. Jaribu tena.");
    } finally {
      setContactSaving(false);
    }
  };

  const savePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordMessage("");
    setPasswordError("");
    if (newPassword.length < 6) {
      setPasswordError("Nenosiri jipya lihitaji herufi au namba 6 au zaidi.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Nenosiri jipya na uthibitisho havilandani.");
      return;
    }
    setPasswordSaving(true);
    try {
      const result = await updatePassword({
        data: { current_password: currentPassword, new_password: newPassword },
      });
      if (!result.ok) {
        setPasswordError(result.error);
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage("Nenosiri lako limebadilishwa kikamilifu.");
    } catch {
      setPasswordError("Imeshindikana kubadilisha nenosiri. Jaribu tena.");
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <StudentAccountShell active="account">
      <div className="space-y-4">
        <section className="relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#031b2b_0%,#06384f_45%,#0e7490_100%)] p-5 text-cyan-50 shadow-[0_24px_55px_-35px_rgba(8,47,73,0.65)]">
          <div className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-cyan-300/20 blur-3xl" />
          <div className="relative flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/15">
              <UserCog className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-black md:text-2xl">Mipangilio ya Akaunti</h1>
              <p className="mt-1 text-xs leading-relaxed text-cyan-50/80 md:text-sm">
                Badilisha namba ya simu, barua pepe na nenosiri lako hapa ndani ya akaunti yako.
              </p>
            </div>
          </div>
        </section>

        <div className="grid gap-4 xl:grid-cols-2">
          <form
            onSubmit={saveContact}
            className="rounded-2xl border border-cyan-100 bg-white p-4 shadow-[0_18px_45px_-40px_rgba(8,145,178,0.55)] md:p-5"
          >
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cyan-50 text-cyan-700">
                <Phone className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-foreground">Taarifa za mawasiliano</h2>
                <p className="text-xs text-muted-foreground">
                  Namba na barua pepe zinazotumika kwenye huduma zote za MUMSO.
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="account-phone" className="text-xs font-semibold">
                  Namba ya simu
                </Label>
                <Input
                  id="account-phone"
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Mf. 0712 345 678"
                  className="h-10 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="account-email" className="text-xs font-semibold">
                  Barua pepe
                </Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="account-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jina@example.com"
                    className="h-10 pl-9 text-sm"
                  />
                </div>
              </div>
              {emailChanged && (
                <div className="space-y-1.5">
                  <Label htmlFor="account-current-password" className="text-xs font-semibold">
                    Nenosiri la sasa (kwa mabadiliko ya barua pepe)
                  </Label>
                  <Input
                    id="account-current-password"
                    type="password"
                    value={contactPassword}
                    onChange={(e) => setContactPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-10 text-sm"
                  />
                </div>
              )}
            </div>

            {contactError && (
              <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {contactError}
              </p>
            )}
            {contactMessage && (
              <p role="status" className="mt-3 flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> {contactMessage}
              </p>
            )}

            <Button type="submit" disabled={contactSaving} size="sm" className="mt-4">
              {contactSaving ? (
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Hifadhi taarifa
            </Button>
          </form>

          <form
            onSubmit={savePassword}
            className="rounded-2xl border border-cyan-100 bg-white p-4 shadow-[0_18px_45px_-40px_rgba(8,145,178,0.55)] md:p-5"
          >
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cyan-50 text-cyan-700">
                <KeyRound className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-foreground">Badilisha nenosiri</h2>
                <p className="text-xs text-muted-foreground">
                  Tumia nenosiri imara lenye herufi na namba 6 au zaidi.
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="account-old-password" className="text-xs font-semibold">
                  Nenosiri la sasa
                </Label>
                <Input
                  id="account-old-password"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-10 text-sm"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="account-new-password" className="text-xs font-semibold">
                    Nenosiri jipya
                  </Label>
                  <Input
                    id="account-new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-10 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="account-confirm-password" className="text-xs font-semibold">
                    Thibitisha nenosiri
                  </Label>
                  <Input
                    id="account-confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-10 text-sm"
                  />
                </div>
              </div>
            </div>

            {passwordError && (
              <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {passwordError}
              </p>
            )}
            {passwordMessage && (
              <p role="status" className="mt-3 flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> {passwordMessage}
              </p>
            )}

            <Button type="submit" disabled={passwordSaving} size="sm" className="mt-4">
              {passwordSaving ? (
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="mr-2 h-4 w-4" />
              )}
              Badilisha nenosiri
            </Button>
          </form>
        </div>
      </div>
    </StudentAccountShell>
  );
}
