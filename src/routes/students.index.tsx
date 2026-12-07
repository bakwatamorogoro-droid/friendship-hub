import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  BookOpenCheck,
  FileText,
  GraduationCap,
  Inbox,
  KeyRound,
  LogIn,
  MessageSquare,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/students/")({
  head: () => ({
    meta: [
      { title: "MUMSO Students — Akaunti ya Mwanafunzi" },
      {
        name: "description",
        content:
          "Ingia kwenye akaunti yako ya MUMSO Students kufuatilia maombi, kupokea majibu na kutuma maombi mapya.",
      },
      { property: "og:title", content: "MUMSO Students — Akaunti ya Mwanafunzi" },
      {
        property: "og:description",
        content: "Akaunti moja ya mwanafunzi kwa maombi, majibu na barua za MUMSO.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: StudentsPortalPage,
});

const FEATURES = [
  {
    icon: Inbox,
    title: "Fuatilia maombi yako",
    text: "Ona maombi yote uliyotuma na hatua aliyofikia kila moja kwa wakati.",
  },
  {
    icon: MessageSquare,
    title: "Pokea majibu na barua",
    text: "Majibu ya viongozi wa idara yako na barua rasmi zinapatikana moja kwa moja kwenye akaunti yako.",
  },
  {
    icon: FileText,
    title: "Tuma maombi mapya",
    text: "Anza ombi la huduma, mkopo, msiba au changamoto bila kuingiza taarifa zako kila mara.",
  },
];

function StudentsPortalPage() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (user?.user_metadata?.registration_number) {
        navigate({ to: "/students/dashboard", replace: true });
        return;
      }
      setChecking(false);
    });
  }, [navigate]);

  if (checking) {
    return (
      <div className="page-shell flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <img
            src="/mumso-logo.jpg"
            alt="MUMSO"
            className="mx-auto h-16 w-16 rounded-2xl border border-cyan-100 bg-white object-contain p-1 shadow-lg"
          />
          <p className="mt-4 text-sm font-medium text-muted-foreground">Subiri kidogo...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell py-10 md:py-14">
      <section className="relative overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,#031b2b_0%,#06384f_35%,#0a5a78_70%,#0e7490_100%)] px-6 py-10 text-cyan-50 shadow-[0_30px_80px_-30px_rgba(8,47,73,0.55)] md:px-12 md:py-14">
        <div className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-sky-300/20 blur-3xl" />
        <div className="relative grid items-center gap-8 lg:grid-cols-[1.25fr_0.75fr]">
          <div>
            <div className="flex items-center gap-3">
              <img
                src="/mumso-logo.jpg"
                alt="MUMSO"
                className="h-14 w-14 rounded-2xl border border-white/25 bg-white object-contain p-1 shadow-lg"
              />
              <span className="rounded-full bg-cyan-300/15 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-100 ring-1 ring-cyan-200/30">
                MUMSO Students
              </span>
            </div>
            <h1 className="mt-5 text-3xl font-black leading-tight md:text-5xl">
              Akaunti yako ya mwanafunzi,
              <span className="block text-cyan-200">maombi yako mahali pamoja.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-cyan-50/85 md:text-base">
              Ingia au jisajili ili kufuatilia maombi yako, kupokea majibu na barua kutoka kwa
              viongozi wa idara husika, na kutuma maombi mapya kwa haraka.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-cyan-300 font-bold text-cyan-950 hover:bg-cyan-200">
                <Link to="/students/login" resetScroll>
                  <LogIn className="mr-2 h-5 w-5" /> Ingia kwenye akaunti
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-cyan-200/40 bg-white/5 font-semibold text-cyan-50 hover:bg-white/10 hover:text-white"
              >
                <Link to="/jisajili" resetScroll>
                  <UserPlus className="mr-2 h-5 w-5" /> Jisajili
                </Link>
              </Button>
            </div>
          </div>
          <div className="rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur-xl">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-cyan-200">
              <ShieldCheck className="h-4 w-4" /> Akaunti salama
            </p>
            <ul className="mt-4 space-y-3 text-sm text-cyan-50/90">
              <li className="flex items-start gap-2">
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                Namba ya usajili (REG) na nenosiri lako mwenyewe.
              </li>
              <li className="flex items-start gap-2">
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                Viongozi wa idara yako pekee ndio wanaona ombi lako.
              </li>
              <li className="flex items-start gap-2">
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                Admin anaona taarifa zote kwa ajili ya menejimenti.
              </li>
              <li className="flex items-start gap-2">
                <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                Umesahau nenosiri? Tumia OTP kwenye barua pepe.
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-4 md:grid-cols-3">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <article
              key={feature.title}
              className="rounded-2xl border border-cyan-100 bg-white p-5 shadow-[0_18px_50px_-42px_rgba(8,145,178,0.5)]"
            >
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-cyan-50 text-cyan-700">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="mt-4 text-base font-bold text-foreground">{feature.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.text}</p>
            </article>
          );
        })}
      </section>

      <section className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-cyan-100 bg-gradient-to-br from-white via-cyan-50/60 to-white p-6">
          <div className="flex items-center gap-2 text-cyan-700">
            <LogIn className="h-5 w-5" />
            <h2 className="text-lg font-bold">Tayari una akaunti?</h2>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Ingia kwa namba ya usajili (REG) na nenosiri uliloweka wakati wa kujisajili.
          </p>
          <Button asChild className="mt-4 bg-cyan-600 hover:bg-cyan-700">
            <Link to="/students/login" resetScroll>
              Ingia MUMSO Students <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
        <div className="rounded-2xl border border-cyan-100 bg-white p-6">
          <div className="flex items-center gap-2 text-cyan-700">
            <GraduationCap className="h-5 w-5" />
            <h2 className="text-lg font-bold">Bado huna akaunti?</h2>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Jisajili kwa taarifa zako za mwanafunzi, barua pepe na nenosiri. Ni mara moja tu.
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link to="/jisajili" resetScroll>
              Jisajili sasa <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      <p className="mt-8 flex flex-wrap items-center justify-center gap-2 text-center text-sm text-muted-foreground">
        <BookOpenCheck className="h-4 w-4 text-cyan-600" />
        Wewe ni kiongozi au menejimenti?
        <Link to="/login" className="font-semibold text-cyan-700 underline-offset-4 hover:underline">
          Ingia kwenye ukurasa wa viongozi
        </Link>
      </p>
    </div>
  );
}
