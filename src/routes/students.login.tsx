import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  LoaderCircle,
  LogIn,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { studentLogin } from "@/lib/student-auth.functions";
import { rememberStudentReg } from "@/lib/student-registration";

export const Route = createFileRoute("/students/login")({
  head: () => ({
    meta: [
      { title: "Ingia — MUMSO Students" },
      {
        name: "description",
        content: "Ingia kwa namba ya usajili (REG) na nenosiri kufuatilia maombi na majibu.",
      },
      { property: "og:title", content: "Ingia — MUMSO Students" },
      { property: "og:description", content: "Akaunti ya mwanafunzi wa MUMSO." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: StudentLoginPage,
});

function StudentLoginPage() {
  const navigate = useNavigate();
  const login = useServerFn(studentLogin);
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Ingia — MUMSO Students";
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (user?.user_metadata?.registration_number) {
        navigate({ to: "/students/dashboard", replace: true });
      }
    });
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = await login({
      data: {
        registration_number: registrationNumber.trim().toUpperCase(),
        password,
      },
    });

    if (!result.ok) {
      setLoading(false);
      setError(result.error);
      return;
    }

    const { error: sessionError } = await supabase.auth.setSession({
      access_token: result.access_token,
      refresh_token: result.refresh_token,
    });

    if (sessionError) {
      setLoading(false);
      setError("Imeshindikana kuanzisha kikao. Jaribu tena.");
      return;
    }

    rememberStudentReg(result.registration_number);
    setLoading(false);
    navigate({ to: "/students/dashboard", replace: true });
  };

  return (
    <div className="page-shell py-10 md:py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border border-cyan-100 bg-white shadow-[0_35px_90px_-50px_rgba(8,47,73,0.55)] lg:grid-cols-[0.9fr_1.1fr]">
        <aside className="relative overflow-hidden bg-[linear-gradient(145deg,#031b2b_0%,#06384f_45%,#0e7490_100%)] p-8 text-cyan-50 md:p-10">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-cyan-400/20 blur-3xl" />
          <div className="relative">
            <Link to="/students" className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-100/85 hover:text-white">
              <ArrowLeft className="h-4 w-4" /> MUMSO Students
            </Link>
            <img
              src="/mumso-logo.jpg"
              alt="MUMSO"
              className="mt-8 h-16 w-16 rounded-2xl border border-white/25 bg-white object-contain p-1 shadow-lg"
            />
            <h1 className="mt-5 text-3xl font-black leading-tight md:text-4xl">
              Karibu tena,
              <span className="block text-cyan-200">mwanafunzi wa MUMSO.</span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-cyan-50/85">
              Ingia kuona maombi yako, majibu ya viongozi na barua zako zote mahali pamoja.
            </p>
            <ul className="mt-7 space-y-3 text-sm text-cyan-50/90">
              <li className="flex items-start gap-2">
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                Maombi yako yote na hatua zake.
              </li>
              <li className="flex items-start gap-2">
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                Majibu na barua kutoka kwa idara husika.
              </li>
              <li className="flex items-start gap-2">
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                Tuma ombi jipya bila kuingiza taarifa zako kila mara.
              </li>
            </ul>
          </div>
        </aside>

        <section className="p-6 md:p-10">
          <div className="flex items-center gap-2 text-cyan-700">
            <GraduationCap className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-[0.18em]">MUMSO Students</span>
          </div>
          <h2 className="mt-2 text-2xl font-black text-foreground">Ingia kwenye akaunti yako</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tumia namba yako ya usajili (REG) na nenosiri uliloweka wakati wa kujisajili.
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="student-reg" className="flex items-center gap-1.5">
                <BadgeCheck className="h-4 w-4 text-cyan-600" /> Namba ya Usajili (REG)
              </Label>
              <Input
                id="student-reg"
                type="text"
                autoComplete="username"
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                placeholder="MFANO: BCS/2024/12345"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="student-password" className="flex items-center gap-1.5">
                <KeyRound className="h-4 w-4 text-cyan-600" /> Nenosiri
              </Label>
              <div className="relative">
                <Input
                  id="student-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 grid w-10 place-items-center text-muted-foreground hover:text-cyan-700"
                  aria-label={showPassword ? "Ficha nenosiri" : "Onyesha nenosiri"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                {error}{" "}
                <Link to="/login" className="font-semibold underline">
                  Ukurasa wa viongozi
                </Link>
              </div>
            )}

            <Button type="submit" disabled={loading} className="w-full bg-cyan-600 font-bold hover:bg-cyan-700">
              {loading ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <LogIn className="mr-2 h-4 w-4" />}
              Ingia
            </Button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
            <Link to="/students/forgot" className="font-semibold text-cyan-700 underline-offset-4 hover:underline">
              Nimesahau nenosiri
            </Link>
            <Link to="/jisajili" className="inline-flex items-center gap-1 font-semibold text-cyan-700 underline-offset-4 hover:underline">
              Jisajili <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <p className="mt-6 flex items-start gap-2 rounded-xl bg-cyan-50/70 p-3 text-xs leading-relaxed text-cyan-900">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            Akaunti hii ni ya mwanafunzi. Viongozi na admin wanatumia ukurasa tofauti wa kuingia.
          </p>
        </section>
      </div>
    </div>
  );
}
