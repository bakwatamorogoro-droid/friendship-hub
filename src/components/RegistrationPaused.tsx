import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Clock3,
  Laptop,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type Audience = "student" | "leader";

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: "Uangalizi wa kiufundi",
    text: "Tunahakikisha usalama na uadilifu wa taarifa za wanafunzi.",
  },
  {
    icon: Laptop,
    title: "Timu ya ICT MUM",
    text: "Maboresho yanafanywa na wataalamu wa ICT wa chuo.",
  },
  {
    icon: Sparkles,
    title: "Uzoefu wa kisasa",
    text: "Tunaboresha mfumo ili uwe rahisi, wa haraka na wa kuaminika.",
  },
];

export function RegistrationPaused({ audience }: { audience: Audience }) {
  const isStudent = audience === "student";

  return (
    <div className="page-shell page-shell-narrow section-y-sm">
      <section className="relative overflow-hidden rounded-[2rem] border border-primary/15 bg-gradient-to-br from-primary/10 via-background to-accent/10 p-6 shadow-xl shadow-primary/5 sm:p-10">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-primary/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-accent/15 blur-3xl"
        />

        <div className="relative z-10 max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-background/75 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            Usajili umesitishwa kwa muda
          </span>

          <h1 className="mt-5 text-3xl font-black tracking-tight text-foreground sm:text-4xl">
            Mfumo upo kwenye uangalizi
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Timu ya <strong className="text-foreground">ICT MUM</strong> inafanya maboresho
            ya mfumo ili kuhakikisha usajili na huduma za {isStudent ? "wanafunzi" : "viongozi"}{" "}
            zinakuwa salama na za kisasa zaidi. Usajili mpya utafunguliwa hivi karibuni.
          </p>

          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="rounded-2xl border border-border/70 bg-background/75 p-4 backdrop-blur-sm"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="mt-3 text-sm font-bold text-foreground">{title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>

          <div className="mt-7 flex flex-col gap-4 rounded-2xl border border-border/70 bg-background/80 p-4 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="flex items-center gap-2 font-bold text-foreground">
                <UserRound className="h-4 w-4 text-primary" />
                Una akaunti tayari?
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Akaunti zilizopo zinaendelea kufanya kazi. Ingia kwa{" "}
                {isStudent ? "REG namba yako" : "barua pepe na nenosiri lako"}.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {isStudent ? (
                <Button asChild>
                  <Link to="/students/login" resetScroll>
                    Ingia kama mwanafunzi <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Link>
                </Button>
              ) : (
                <Button asChild>
                  <Link to="/login" resetScroll>
                    Ingia kama kiongozi <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Link>
                </Button>
              )}
              <Button asChild variant="outline">
                <Link to="/">Rudi nyumbani</Link>
              </Button>
            </div>
          </div>

          <p className="mt-5 flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Clock3 className="h-3.5 w-3.5" />
            Tafadhali subiri kidogo. Asante kwa uvumilivu wako.
          </p>
        </div>
      </section>
    </div>
  );
}
