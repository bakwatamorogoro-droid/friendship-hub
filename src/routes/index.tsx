import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  MessageSquare,
  Wallet,
  HeartCrack,
  Megaphone,
  ArrowRight,
  Users,
  CheckCircle2,
  HandHeart,
  Link2 as LinkIcon,
  ExternalLink,
  CalendarDays,
  Briefcase,
} from "lucide-react";
import { resolveStorageUrl, useResolvedUrl } from "@/lib/storage-url";
import { useServiceEnabled, useSiteSettings, useOfficialLinks } from "@/lib/use-site-settings";
import { useI18n } from "@/lib/i18n";
import { announcementDate, loadAnnouncements, type Announcement } from "@/lib/announcements";
import { DailyVisitors } from "@/components/DailyVisitors";
import { LeadershipSection } from "@/components/LeadershipSection";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MUMSO — Huduma na Taarifa za Wanafunzi" },
      {
        name: "description",
        content: "Usajili, huduma za wanafunzi, mikopo na matangazo ya MUMSO.",
      },
      { property: "og:title", content: "MUMSO — Huduma na Taarifa za Wanafunzi" },
      {
        property: "og:description",
        content: "Ungana na viongozi wako na pata huduma na taarifa za MUMSO.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const services = [
  {
    to: "/huduma",
    icon: MessageSquare,
    titleKey: "home.service_1_title",
    descKey: "home.service_1_desc",
  },
  { to: "/mikopo", icon: Wallet, titleKey: "home.service_2_title", descKey: "home.service_2_desc" },
  {
    to: "/misiba",
    icon: HeartCrack,
    titleKey: "home.service_3_title",
    descKey: "home.service_3_desc",
  },
  {
    to: "/matangazo",
    icon: Megaphone,
    titleKey: "home.service_4_title",
    descKey: "home.service_4_desc",
  },
] as const;

const quickLinks = [
  { to: "/viongozi", icon: Users, titleKey: "home.quick_leaders" },
  { to: "/huduma", icon: MessageSquare, titleKey: "home.quick_services" },
  { to: "/matangazo", icon: Megaphone, titleKey: "home.quick_news" },
  { to: "/ubunifu", icon: Briefcase, titleKey: "home.quick_jobs" },
  { to: "/mahafa", icon: CalendarDays, titleKey: "home.quick_events" },
] as const;

const PHRASE_KEYS = [
  "home.typewriter_1",
  "home.typewriter_2",
  "home.typewriter_3",
  "home.typewriter_4",
] as const;

function Typewriter() {
  const { t } = useI18n();
  const [i, setI] = useState(0);
  const [text, setText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const full = t(PHRASE_KEYS[i]);
    const speed = deleting ? 35 : 70;
    const timer = setTimeout(() => {
      if (!deleting) {
        const next = full.slice(0, text.length + 1);
        setText(next);
        if (next === full) setTimeout(() => setDeleting(true), 1600);
      } else {
        const next = full.slice(0, text.length - 1);
        setText(next);
        if (next === "") {
          setDeleting(false);
          setI((p) => (p + 1) % PHRASE_KEYS.length);
        }
      }
    }, speed);
    return () => clearTimeout(timer);
  }, [text, deleting, i, t]);

  return (
    <span className="inline-block min-h-[1.2em]">
      {text}
      <span
        className="ml-1 inline-block h-[0.9em] w-[3px] -mb-1 animate-caret bg-accent"
        aria-hidden
      />
    </span>
  );
}

function Index() {
  const enabled = useServiceEnabled();
  const settings = useSiteSettings();
  const logo = useResolvedUrl(settings?.logo_url);
  const mumLogo = useResolvedUrl(settings?.mum_logo_url);
  const { t } = useI18n();

  return (
    <div>
      <section className="home-hero relative overflow-hidden text-white">
        <div className="pointer-events-none absolute -left-24 -top-32 h-80 w-80 rounded-full bg-emerald-300/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-16 top-10 h-96 w-96 rounded-full bg-cyan-300/15 blur-3xl" />
        <div className="page-shell relative z-10 grid items-center gap-8 pt-8 pb-36 md:gap-10 md:pt-20 md:pb-44 lg:grid-cols-[1.05fr_.95fr]">
          <div className="order-2 lg:order-1">
            <span className="home-eyebrow">
              <span className="home-eyebrow-mark" />
              {t("home.welcome")}
            </span>
            <h1 className="home-hero-title">
              {t("home.hero_1")} <br />
              <span className="text-cyan-200">MUMSO</span>
            </h1>
            <div className="home-hero-type">
              <Typewriter />
            </div>
            <p className="home-hero-copy">{t("home.intro")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/huduma">
                <Button
                  size="lg"
                  className="bg-cyan-300 font-semibold text-emerald-950 shadow-lg shadow-emerald-950/30 hover:bg-cyan-200"
                >
                  {t("home.cta_service")} <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link to="/mikopo">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-white/60 bg-transparent font-semibold text-white hover:bg-white hover:text-emerald-950"
                >
                  {t("home.cta_loan")}
                </Button>
              </Link>
            </div>
          </div>
          <div className="relative order-1 lg:order-2">
            <div className="home-hero-photo">
              <img src="/mumso-admin-block-login.jpg" alt="Jengo la Utawala la MUMSO" />
              <div className="home-live-badge">
                <span className="avatar-ring h-2 w-2 rounded-full bg-cyan-300" />
                MUMSO LIVE
              </div>
              <div className="absolute bottom-4 right-4 flex items-center gap-2">
                {logo && (
                  <img
                    src={logo}
                    alt="MUMSO"
                    className="h-11 w-11 rounded-xl border-2 border-white/70 bg-white/95 object-contain p-0.5 shadow-lg"
                  />
                )}
                {mumLogo && (
                  <img
                    src={mumLogo}
                    alt="MUM"
                    className="h-11 w-11 rounded-xl border-2 border-white/70 bg-white/95 object-contain p-0.5 shadow-lg"
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="page-shell relative z-20 -mt-20 pb-8 md:-mt-36">
          <div className="home-quickbar">
            {quickLinks.map((item) => (
              <Link key={item.to} to={item.to} className="home-quickbar-link">
                <span className="home-quickbar-icon">
                  <item.icon className="h-5 w-5" />
                </span>
                <span className="home-quickbar-label">{t(item.titleKey)}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-0 left-0 right-0 leading-none">
          <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className="h-16 w-full md:h-24">
            <path
              d="M0,64 C240,120 480,0 720,48 C960,96 1200,24 1440,64 L1440,120 L0,120 Z"
              fill="#eaf6fb"
              opacity="0.35"
            />
            <path
              d="M0,88 C240,40 480,120 720,80 C960,40 1200,104 1440,72 L1440,120 L0,120 Z"
              fill="#eaf6fb"
            />
          </svg>
        </div>
      </section>

      <LoanQuickLink />

      <PresidentBanner />

      <LeadershipSection />

      <section className="page-shell section-y">
        <div className="section-head">
          <h2 className="section-title">{t("home.services")}</h2>
          <p className="section-sub">{t("home.services_sub")}</p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {services
            .filter((s) => {
              const key = s.to.replace("/", "");
              return enabled[key] !== false;
            })
            .map((s) => (
              <Link
                key={s.to}
                to={s.to}
                className="surface surface-pad surface-hover group flex flex-col"
              >
                <span className="icon-badge">
                  <s.icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-lg font-semibold text-foreground">{t(s.titleKey)}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{t(s.descKey)}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                  {t("home.read")}{" "}
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
        </div>
      </section>

      <NewsSection />

      <LinksSection />

      <DailyVisitors />
    </div>
  );
}

function LoanQuickLink() {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const path = "/mikopo";
  const copy = async () => {
    const full = typeof window !== "undefined" ? window.location.origin + path : path;
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };
  return (
    <section className="page-shell pt-12">
      <div className="surface surface-pad flex flex-col gap-5 border-cyan-100/80 shadow-[0_24px_70px_-40px_rgba(8,145,178,0.45)] md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-4">
          <span className="icon-badge">
            <Wallet className="h-6 w-6" />
          </span>
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-foreground">
              {t("home.loan_form_title")}
            </h2>
            <p className="mt-1 text-sm md:text-base text-muted-foreground">
              {t("home.loan_form_sub")}
            </p>
            <code className="mt-2 inline-block rounded-md bg-secondary px-2 py-1 text-xs text-foreground/80">
              {path}
            </code>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/mikopo">
            <Button size="lg" className="font-semibold">
              {t("home.loan_open")} <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
          <Button size="lg" variant="outline" onClick={copy} className="font-semibold">
            <LinkIcon className="mr-2 h-4 w-4" />{" "}
            {copied ? t("common.copied") : t("common.copy_link")}
          </Button>
        </div>
      </div>
    </section>
  );
}

function PresidentBanner() {
  const s = useSiteSettings();
  const photo = useResolvedUrl(s?.president_photo_url);
  const { t } = useI18n();
  if (!s?.president_name && !s?.president_message) return null;

  return (
    <section className="page-shell pt-14">
      <div className="relative overflow-hidden rounded-[2rem] border border-cyan-200/60 bg-[linear-gradient(135deg,#062c3e_0%,#0b4f6c_45%,#0e7490_100%)] text-white shadow-[0_30px_80px_-30px_rgba(8,47,73,0.55)]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(34,211,238,0.25),transparent_45%)]" />
        <div className="relative grid items-center gap-8 p-7 md:grid-cols-[220px_1fr] md:p-10">
          <div className="mx-auto md:mx-0">
            {photo ? (
              <img
                src={photo}
                alt={s?.president_name ?? "Rais wa MUMSO"}
                className="avatar-ring h-44 w-44 rounded-[1.75rem] border-4 border-cyan-200/30 object-cover shadow-2xl ring-1 ring-cyan-200/20"
              />
            ) : (
              <div className="grid h-44 w-44 place-items-center rounded-[1.75rem] border-4 border-cyan-200/30 bg-white/10">
                <Users className="h-14 w-14 opacity-80" />
              </div>
            )}
          </div>
          <div>
            <span className="inline-block rounded-full bg-cyan-300 px-3 py-1 text-xs font-bold uppercase tracking-wider text-cyan-950">
              {t("home.president_word")}
            </span>
            <h2 className="mt-4 text-2xl font-black leading-tight md:text-4xl">
              {s?.president_name}
            </h2>
            <p className="mt-1 font-medium text-cyan-100/85">
              {s?.president_title ?? t("home.president")}
            </p>
            {s?.president_message && (
              <blockquote className="mt-5 border-l-4 border-cyan-300 pl-4 text-base leading-relaxed text-cyan-50/95 whitespace-pre-wrap md:text-lg">
                “{s.president_message}”
              </blockquote>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function NewsSection() {
  const { t, locale } = useI18n();
  const [items, setItems] = useState<Announcement[]>([]);
  useEffect(() => {
    loadAnnouncements({ publishedOnly: true, limit: 6 }).then(async (rows) => {
      const withImgs = await Promise.all(
        rows.map(async (r) => ({ ...r, image_url: await resolveStorageUrl(r.image_url) })),
      );
      setItems(withImgs);
    });
  }, []);

  return (
    <section className="border-y border-cyan-100/70 bg-white/60 section-y">
      <div className="page-shell">
        <div className="section-head section-head-row">
          <div>
            <span className="news-badge">
              <Megaphone className="h-3.5 w-3.5" /> {t("news.badge")}
            </span>
            <h2 className="section-title mt-3 flex items-center gap-3">
              <Megaphone className="h-7 w-7 shrink-0 text-primary md:h-8 md:w-8" /> {t("home.news")}
            </h2>
            <p className="section-sub mt-2">{t("home.news_sub")}</p>
          </div>
          <Link to="/matangazo">
            <Button variant="outline" className="font-semibold btn-3d">
              {t("home.news_all")} <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
        {items.length === 0 ? (
          <p className="empty-state">{t("home.news_empty")}</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((a, i) => (
              <Link
                key={a.id}
                to="/matangazo/$id"
                params={{ id: a.id }}
                className="news-card group"
                aria-label={a.title}
              >
                <div className="news-card-media">
                  {a.image_url ? (
                    <img src={a.image_url} alt={a.title} loading="lazy" />
                  ) : (
                    <div className="grid h-full w-full place-items-center">
                      <Megaphone className="h-12 w-12 text-primary-foreground/80" />
                    </div>
                  )}
                  {i === 0 && (
                    <span className="news-badge absolute left-3 top-3">{t("home.news_new")}</span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 p-3">
                    <span className="news-card-date">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {announcementDate(a).toLocaleDateString(locale, { dateStyle: "long" })}
                    </span>
                  </div>
                </div>
                <div className="news-card-body">
                  <h3 className="news-card-title">{a.title}</h3>
                  <p className="news-card-excerpt">{a.excerpt || a.content}</p>
                  <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-bold text-primary">
                    {t("home.read")}{" "}
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function LinkCard({ l }: { l: any }) {
  const img = useResolvedUrl(l.image_url);
  return (
    <a
      href={l.url}
      target="_blank"
      rel="noreferrer noopener"
      className="group flex items-center gap-4 rounded-2xl border border-cyan-100/80 bg-white p-4 shadow-[0_18px_50px_-40px_rgba(8,145,178,0.45)] transition hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-[0_22px_60px_-40px_rgba(8,145,178,0.6)]"
    >
      <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-cyan-100 bg-cyan-50/50 p-1.5">
        {img ? (
          <img src={img} alt={l.label} loading="lazy" className="h-full w-full object-contain" />
        ) : (
          <LinkIcon className="h-6 w-6 text-cyan-700" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-foreground transition group-hover:text-cyan-700">
          {l.label}
        </p>
        {l.description && (
          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{l.description}</p>
        )}
      </div>
      <ExternalLink className="h-4 w-4 shrink-0 text-cyan-600 transition group-hover:translate-x-0.5" />
    </a>
  );
}

function LinksSection() {
  const links = useOfficialLinks();
  const { t } = useI18n();
  if (links.length === 0) return null;
  return (
    <section className="page-shell section-y">
      <div className="section-head">
        <h2 className="section-title">{t("home.links")}</h2>
        <p className="section-sub">{t("home.links_sub")}</p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((l: any) => (
          <LinkCard key={l.id} l={l} />
        ))}
      </div>
    </section>
  );
}
