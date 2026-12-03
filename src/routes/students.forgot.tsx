import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  LoaderCircle,
  Mail,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/students/forgot")({
  head: () => ({
    meta: [
      { title: "Nimesahau Nenosiri — MUMSO Students" },
      {
        name: "description",
        content:
          "Weka barua pepe yako upokee OTP au kiungo cha kubadilisha nenosiri la akaunti ya MUMSO Students.",
      },
      { property: "og:title", content: "Nimesahau Nenosiri — MUMSO Students" },
      { property: "og:description", content: "Rudisha nenosiri la akaunti yako kwa OTP ya barua pepe." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: StudentForgotPage,
});

function StudentForgotPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const sendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError("");
    setMessage("");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Weka barua pepe sahihi.");
      return;
    }
    setLoading(true);
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${window.location.origin}/students/reset`,
      },
    });
    setLoading(false);
    if (otpError) {
      const raw = otpError.message.toLowerCase();
      setError(
        raw.includes("invalid") && raw.includes("email")
          ? "Barua pepe hii haikubaliwi. Tumia barua pepe halisi (mf. Gmail, Yahoo au barua pepe ya chuo)."
          : raw.includes("signups not allowed") || raw.includes("not allowed for otp")
            ? "Barua pepe hii haijasajiliwa kwenye MUMSO Students. Jisajili kwanza au tumia barua pepe uliyotumia kujisajili."
            : otpError.message,
      );
      return;
    }
    setStep("otp");
    setMessage(
      "Tumekutumia OTP/kiungo kwenye barua pepe yako. Bofya kiungo au ingiza namba ya OTP hapa chini.",
    );
    setCooldown(30);
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (otp.trim().length < 6) {
      setError("Weka namba ya OTP iliyo kwenye barua pepe.");
      return;
    }
    setLoading(true);
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: otp.trim(),
      type: "email",
    });
    setLoading(false);
    if (verifyError) {
      setError(
        "OTP si sahihi au imeisha muda. Bofya kiungo kwenye barua pepe au tuma OTP tena.",
      );
      return;
    }
    navigate({ to: "/students/reset", replace: true });
  };

  return (
    <div className="page-shell py-10 md:py-16">
      <div className="mx-auto max-w-xl overflow-hidden rounded-[2rem] border border-cyan-100 bg-white shadow-[0_35px_90px_-50px_rgba(8,47,73,0.55)]">
        <div className="relative overflow-hidden bg-[linear-gradient(135deg,#031b2b_0%,#06384f_50%,#0e7490_100%)] px-7 py-8 text-cyan-50">
          <div className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-cyan-400/20 blur-3xl" />
          <Link
            to="/students/login"
            className="relative inline-flex items-center gap-2 text-sm font-semibold text-cyan-100/85 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Rudi kuingia
          </Link>
          <img
            src="/mumso-logo.jpg"
            alt="MUMSO"
            className="relative mt-5 h-14 w-14 rounded-2xl border border-white/25 bg-white object-contain p-1 shadow-lg"
          />
          <h1 className="relative mt-4 text-2xl font-black md:text-3xl">Nimesahau nenosiri</h1>
          <p className="relative mt-2 text-sm text-cyan-50/85">
            Tutakutumia OTP au kiungo cha usalama kwenye barua pepe yako. Hakuna SMS.
          </p>
        </div>

        <div className="p-6 md:p-8">
          {step === "email" ? (
            <form onSubmit={sendOtp} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="forgot-email" className="flex items-center gap-1.5">
                  <Mail className="h-4 w-4 text-cyan-600" /> Barua pepe ya akaunti
                </Label>
                <Input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jina@mfano.com"
                  required
                />
              </div>
              {error && (
                <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={loading} className="w-full bg-cyan-600 font-bold hover:bg-cyan-700">
                {loading ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <KeyRound className="mr-2 h-4 w-4" />}
                Tuma OTP kwa barua pepe
              </Button>
              <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600" />
                Kama barua pepe haipo kwenye mfumo, hutapokea OTP. Tumia barua pepe uliyotumia
                kujisajili MUMSO Students.
              </p>
            </form>
          ) : (
            <form onSubmit={verifyOtp} className="space-y-4">
              {message && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{message}</span>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="forgot-otp" className="flex items-center gap-1.5">
                  <KeyRound className="h-4 w-4 text-cyan-600" /> Namba ya OTP
                </Label>
                <Input
                  id="forgot-otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\s/g, ""))}
                  maxLength={8}
                  placeholder="123456"
                  className="text-center text-lg font-bold tracking-[0.35em]"
                  required
                />
              </div>
              {error && (
                <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={loading} className="w-full bg-cyan-600 font-bold hover:bg-cyan-700">
                {loading ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
                Thibitisha OTP
              </Button>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setOtp("");
                    setError("");
                  }}
                  className="font-semibold text-cyan-700 underline-offset-4 hover:underline"
                >
                  Badilisha barua pepe
                </button>
                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={() => void sendOtp()}
                  className="inline-flex items-center gap-1 font-semibold text-cyan-700 underline-offset-4 hover:underline disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {cooldown > 0 ? `Tuma tena baada ya ${cooldown}s` : "Tuma OTP tena"}
                </button>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Kama barua pepe ina kiungo cha kubadilisha nenosiri, unaweza kukibofya badala ya
                kuweka OTP. Kiungo hicho hukuletea ukurasa wa kuweka nenosiri jipya.
              </p>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Bado huna akaunti?{" "}
            <Link to="/jisajili" className="font-semibold text-cyan-700 underline-offset-4 hover:underline">
              Jisajili hapa
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
