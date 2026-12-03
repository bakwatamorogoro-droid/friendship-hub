import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/students/reset")({
  head: () => ({
    meta: [
      { title: "Weka Nenosiri Jipya — MUMSO Students" },
      {
        name: "description",
        content: "Weka nenosiri jipya la akaunti yako ya MUMSO Students.",
      },
      { property: "og:title", content: "Weka Nenosiri Jipya — MUMSO Students" },
      { property: "og:description", content: "Badilisha nenosiri la akaunti yako ya MUMSO Students." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: StudentResetPage,
});

function StudentResetPage() {
  const [checking, setChecking] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    let alive = true;
    const check = async () => {
      const { data } = await supabase.auth.getSession();
      if (alive) {
        setHasSession(Boolean(data.session));
        setChecking(false);
      }
    };
    void check();
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      setHasSession(Boolean(session));
      setChecking(false);
    });
    const timer = window.setTimeout(() => {
      if (alive) setChecking(false);
    }, 1500);
    return () => {
      alive = false;
      subscription.subscription.unsubscribe();
      window.clearTimeout(timer);
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Nenosiri liwe na herufi 8 au zaidi.");
      return;
    }
    if (password !== confirm) {
      setError("Nenosiri hazifanani.");
      return;
    }
    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    await supabase.auth.signOut();
    setDone(true);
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
          <h1 className="relative mt-4 text-2xl font-black md:text-3xl">Weka nenosiri jipya</h1>
          <p className="relative mt-2 text-sm text-cyan-50/85">
            Chagua nenosiri jipya kwa akaunti yako ya MUMSO Students.
          </p>
        </div>

        <div className="p-6 md:p-8">
          {checking ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <LoaderCircle className="h-4 w-4 animate-spin" /> Inathibitisha kiungo…
            </div>
          ) : done ? (
            <div className="py-4 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <h2 className="mt-3 text-xl font-bold text-foreground">Nenosiri limebadilishwa</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Sasa unaweza kuingia kwenye akaunti yako kwa nenosiri jipya.
              </p>
              <Button asChild className="mt-5 bg-cyan-600 hover:bg-cyan-700">
                <Link to="/students/login">Ingia kwa nenosiri jipya</Link>
              </Button>
            </div>
          ) : !hasSession ? (
            <div className="py-4 text-center">
              <ShieldCheck className="mx-auto h-12 w-12 text-amber-500" />
              <h2 className="mt-3 text-xl font-bold text-foreground">Kiungo hakijathibitishwa</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Kiungo hiki si sahihi au kimeisha muda. Tafadhali tuma OTP au kiungo kipya kwenye
                barua pepe yako.
              </p>
              <Button asChild className="mt-5 bg-cyan-600 hover:bg-cyan-700">
                <Link to="/students/forgot">Tuma OTP tena</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-password" className="flex items-center gap-1.5">
                  <KeyRound className="h-4 w-4 text-cyan-600" /> Nenosiri jipya
                </Label>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Rudia nenosiri jipya</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  minLength={8}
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
                Hifadhi nenosiri jipya
              </Button>
              <p className="text-xs text-muted-foreground">
                Nenosiri liwe na herufi 8 au zaidi. Usilitumie nenosiri la akaunti nyingine.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
