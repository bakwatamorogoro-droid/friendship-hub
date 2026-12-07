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
    <div className="relative min-h-screen overflow-hidden bg-[linear-gradient(145deg,#021826_0%,#06384f_45%,#0b5f7d_70%,#0e7490_100%)] text-cyan-50">
      <img
        src="/mumso-logo.jpg"
        alt=""
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 h-[72vh] w-[72vh] -translate-x-1/2 -translate-y-1/2 object-contain opacity-[0.06]"
      />
      <div className="pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full bg-cyan-300/15 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-sky-300/15 blur-3xl" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-5 md:px-6">
        <header className="flex items-center justify-between gap-3">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-100/80 transition hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Tovuti
          </Link>
          <Link to="/students" className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-100/60 transition hover:text-cyan-100">
            MUMSO Students
          </Link>
        </header>

        <main className="flex flex-1 flex-col items-center justify-center py-7">
          <div className="text-center">
            <img
              src="/mumso-logo.jpg"
              alt="MUMSO"
              className="mx-auto h-24 w-24 rounded-[1.75rem] border border-white/25 bg-white object-contain p-1.5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.7)] md:h-32 md:w-32"
            />
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-100 ring-1 ring-white/15">
              <GraduationCap className="h-3.5 w-3.5" /> MUMSO Students
            </span>
            <h1 className="mt-3 text-2xl font-black leading-tight md:text-3xl">
              Karibu tena, mwanafunzi.
            </h1>
            <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-cyan-50/75 md:text-sm">
              Ingia kuona maombi yako, majibu ya viongozi na barua zako zote mahali pamoja.
            </p>
          </div>

          <section className="mt-6 w-full max-w-md rounded-[1.75rem] border border-white/15 bg-white p-5 text-foreground shadow-[0_35px_90px_-40px_rgba(0,0,0,0.75)] md:p-6">
            <div className="flex items-center gap-2 text-cyan-700">
              <ShieldCheck className="h-4 w-4" />
              <span className="text-[10px] font-bold uppercase tracking-[0.16em]">Akaunti ya mwanafunzi</span>
            </div>
            <h2 className="mt-1.5 text-lg font-black">Ingia kwenye akaunti yako</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Tumia namba yako ya usajili (REG) na nenosiri uliloweka wakati wa kujisajili.
            </p>

            <form onSubmit={submit} className="mt-4 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="student-reg" className="flex items-center gap-1.5 text-xs font-semibold">
                  <BadgeCheck className="h-3.5 w-3.5 text-cyan-600" /> Namba ya Usajili (REG)
                </Label>
                <Input
                  id="student-reg"
                  type="text"
                  autoComplete="username"
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  placeholder="MFANO: BCS/2024/12345"
                  required
                  className="h-10 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="student-password" className="flex items-center gap-1.5 text-xs font-semibold">
                  <KeyRound className="h-3.5 w-3.5 text-cyan-600" /> Nenosiri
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
                    className="h-10 pr-11 text-sm"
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
                <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-2.5 text-xs text-destructive">
                  {error}{" "}
                  <Link to="/login" className="font-semibold underline">
                    Ukurasa wa viongozi
                  </Link>
                </div>
              )}

              <Button type="submit" disabled={loading} className="h-10 w-full bg-cyan-600 text-sm font-bold hover:bg-cyan-700">
                {loading ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <LogIn className="mr-2 h-4 w-4" />}
                Ingia
              </Button>
            </form>

            <div className="mt-3 flex items-center justify-between gap-2 text-xs">
              <Link to="/students/forgot" className="font-semibold text-cyan-700 underline-offset-4 hover:underline">
                Nimesahau nenosiri
              </Link>
              <Link to="/students" className="font-semibold text-muted-foreground hover:text-cyan-700">
                MUMSO Students
              </Link>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-cyan-50 px-3 py-2.5 text-xs">
              <span className="text-cyan-900/75">Huna akaunti bado?</span>
              <Link to="/jisajili" className="inline-flex items-center gap-1 font-bold text-cyan-800 hover:text-cyan-950">
                Jisajili sasa <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>
        </main>

        <footer className="pb-1 text-center text-[10px] text-cyan-100/50">
          © MUMSO · Muslim University of Morogoro Students Organization
        </footer>
      </div>
    </div>
  );
}
