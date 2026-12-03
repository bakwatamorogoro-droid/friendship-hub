import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, UserRound, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sortFeaturedLeaders } from "@/lib/featured-leaders";
import { useI18n } from "@/lib/i18n";
import { useResolvedUrl } from "@/lib/storage-url";
import { useLeaders, type Leader } from "@/lib/use-leaders";

function LeaderCard({ leader }: { leader: Leader }) {
  const photo = useResolvedUrl(leader.photo_url);
  const { t } = useI18n();

  return (
    <article className="group flex h-full flex-col rounded-3xl border border-cyan-100/80 bg-white p-4 shadow-[0_18px_50px_-42px_rgba(8,145,178,0.55)] transition duration-300 hover:-translate-y-1 hover:border-cyan-200 hover:shadow-[0_24px_60px_-38px_rgba(8,145,178,0.55)]">
      <div className="flex items-start gap-4">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-secondary ring-1 ring-cyan-100 sm:h-28 sm:w-28">
          {photo ? (
            <img
              src={photo}
              alt={`${leader.full_name} — ${leader.position}`}
              loading="lazy"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="grid h-full w-full place-items-center bg-gradient-to-br from-primary/15 to-accent/25 text-primary">
              <UserRound className="h-10 w-10" />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <span className="inline-flex rounded-full bg-cyan-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-800 ring-1 ring-cyan-100">
            {leader.position}
          </span>
          <h3 className="mt-2 line-clamp-2 text-lg font-bold leading-tight text-foreground transition group-hover:text-primary">
            {leader.full_name}
          </h3>
          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {leader.short_message ?? t("leaders.profile_soon")}
          </p>
        </div>
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-cyan-50 pt-4">
        <Link
          to="/viongozi/$slug"
          params={{ slug: leader.slug }}
          className="inline-flex items-center gap-1 text-sm font-semibold text-primary transition hover:text-primary/80"
        >
          {t("home.read")} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </Link>
        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          MUMSO
        </span>
      </div>
    </article>
  );
}

export function LeadershipSection() {
  const { leaders, loading } = useLeaders();
  const featured = useMemo(() => sortFeaturedLeaders(leaders).slice(0, 3), [leaders]);
  const { t } = useI18n();

  if (loading || featured.length === 0) return null;

  return (
    <section className="relative overflow-hidden border-y border-cyan-100/60 bg-[linear-gradient(180deg,#f0fbff_0%,#ffffff_60%,#ffffff_100%)] py-16">
      <div className="pointer-events-none absolute -left-24 top-8 h-64 w-64 rounded-full bg-cyan-200/25 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-64 w-64 rounded-full bg-emerald-200/25 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4">
        <div className="mb-10 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary shadow-sm ring-1 ring-cyan-100">
            <Users className="h-3.5 w-3.5" /> {t("home.leaders_badge")}
          </span>
          <h2 className="mt-4 text-3xl font-black tracking-tight text-foreground md:text-4xl">
            {t("home.leaders")}
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-base text-muted-foreground md:text-lg">
            {t("home.leaders_sub")}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-5">
          {featured.map((l) => (
            <div key={l.id} className="w-full max-w-sm">
              <LeaderCard leader={l} />
            </div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link to="/viongozi">
            <Button size="lg" className="font-semibold">
              {t("home.leaders_all")} <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

export { LeaderCard };
