import { createFileRoute } from "@tanstack/react-router";
import { Users, Target, Eye } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "Kuhusu MUMSO" },
      { name: "description", content: "MUMSO ni shirika la wanafunzi linaloratibu huduma na uongozi wa chuo." },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  const { t } = useI18n();
  const cards = [
    { icon: Target, title: t("about.goal"), desc: t("about.goal_desc") },
    { icon: Eye, title: t("about.vision"), desc: t("about.vision_desc") },
    { icon: Users, title: t("about.duty"), desc: t("about.duty_desc") },
  ];
  return (
    <div className="page-shell page-shell-narrow pb-8 md:pb-10">
      <section className="digital-page-hero digital-page-hero--bleed">
        <span className="relative z-10 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur">
          MUMSO
        </span>
        <h1 className="relative z-10 mt-4 text-3xl font-black leading-tight md:text-5xl">
          {t("about.title")}
        </h1>
        <p className="relative z-10 mt-3 max-w-2xl text-sm leading-relaxed text-white/85 md:text-base">
          {t("about.lead")}
        </p>
      </section>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {cards.map((c) => (
          <div key={c.title} className="surface surface-pad surface-hover">
            <span className="icon-badge">
              <c.icon className="h-6 w-6" />
            </span>
            <h3 className="mt-4 font-semibold">{c.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{c.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
