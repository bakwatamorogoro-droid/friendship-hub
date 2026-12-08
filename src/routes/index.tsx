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
  GraduationCap,
  Bell,
  RefreshCw,
  Archive,
  Quote,
  Star,
  Award,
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

      <PresidentBanner />

      <LeadershipSection />

      <section className="services-showcase section-y">
        <div className="services-showcase-bg" aria-hidden />
        <div className="page-shell relative z-10">
          <div className="services-showcase-head">
            <h2 className="services-showcase-title">{t("home.services")}</h2>
            <p className="services-showcase-sub">{t("home.services_sub")}</p>
            <div className="services-showcase-divider" aria-hidden>
              <span />
              <GraduationCap className="h-5 w-5" />
              <span />
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {services
              .filter((s) => {
                const key = s.to.replace("/", "");
                return enabled[key] !== false;
              })
              .map((s) => (
                <Link key={s.to} to={s.to} className="service-showcase-card group">
                  <span className="service-showcase-icon">
                    <s.icon className="h-7 w-7" />
                  </span>
                  <h3 className="service-showcase-name">{t(s.titleKey)}</h3>
                  <span className="service-showcase-rule" aria-hidden />
                  <p className="service-showcase-desc">{t(s.descKey)}</p>
                  <span className="service-showcase-btn">
                    {t("home.read")}
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                  </span>
                  <svg
                    className="service-showcase-wave"
                    viewBox="0 0 400 48"
                    preserveAspectRatio="none"
                    aria-hidden
                  >
                    <path d="M0,18 C100,36 300,2 400,16 L400,48 L0,48 Z" fill="#fbbf24" />
                    <path d="M0,30 C100,46 300,12 400,28 L400,48 L0,48 Z" fill="#047857" />
                  </svg>
                </Link>
              ))}
          </div>
        </div>
      </section>

      <NewsSection />

      <LinksSection />

      <DailyVisitors />
    </div>
  );
}

function PresidentBanner() {
  const s = useSiteSettings();
  const photo = useResolvedUrl(s?.president_photo_url);
  const { t } = useI18n();
  if (!s?.president_name && !s?.president_message) return null;

  return (
    <section className="page-shell pt-14">
      <div className="president-banner">
        <div className="president-campus" aria-hidden />
        <div className="president-content">
          <div className="president-photo-col">
            <div className="president-photo-wrap">
              {photo ? (
                <img src={photo} alt={s?.president_name ?? "Rais wa MUMSO"} />
              ) : (
                <div className="president-photo-empty">
                  <Users className="h-14 w-14 opacity-70" />
                </div>
              )}
              <span className="president-portrait-badge">
                <Award className="h-3 w-3" /> {t("home.president_official")}
              </span>
            </div>
          </div>

          <div className="president-main">
            <div className="president-topline">
              <span className="president-pill">
                <Star className="h-3.5 w-3.5" /> {t("home.president_word")}
              </span>
              <span className="president-logo" aria-label="MUMSO">
                <img src="/mumso-logo.jpg" alt="MUMSO" />
              </span>
            </div>

            <h2 className="president-name">{s?.president_name}</h2>
            <p className="president-role">{s?.president_title ?? t("home.president")}</p>
            <p className="president-org">{t("home.president_org")}</p>

            {s?.president_message && (
              <blockquote className="president-quote">
                <Quote className="president-quote-mark president-quote-mark-open" aria-hidden />
                <p>{s.president_message}</p>
                <Quote className="president-quote-mark president-quote-mark-close" aria-hidden />
              </blockquote>
            )}

            <div className="president-actions">
              <Link to="/viongozi" className="president-btn">
                {t("home.president_full")} <ArrowRight className="h-4 w-4" />
              </Link>
              <span className="president-meta">
                <CalendarDays className="h-3.5 w-3.5" /> {t("home.president_year")}
              </span>
              <span className="president-meta">
                <Users className="h-3.5 w-3.5" /> {t("home.president_leadership")}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function NewsSection() {
  const { t, locale } = useI18n();
  const [items, setItems] = useState<Announcement[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [notify, setNotify] = useState(false);

  const load = async () => {
    const rows = await loadAnnouncements({ publishedOnly: true, limit: 6 });
    const withImgs = await Promise.all(
      rows.map(async (r) => ({ ...r, image_url: await resolveStorageUrl(r.image_url) })),
    );
    setItems(withImgs);
  };

  useEffect(() => {
    void load();
    setNotify(localStorage.getItem("mumso_news_notify") === "1");
  }, []);

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const toggleNotify = async () => {
    const next = !notify;
    setNotify(next);
    localStorage.setItem("mumso_news_notify", next ? "1" : "0");
    if (next && "Notification" in window && Notification.permission === "default") {
      await Notification.requestPermission();
    }
  };

  return (
    <section className="border-y border-emerald-100/70 bg-white/60 section-y">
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
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="news-bell-btn"
              aria-label={t("home.news_notify")}
              onClick={toggleNotify}
            >
              <Bell className="h-4 w-4" />
            </button>
            <Link to="/matangazo">
              <Button variant="outline" className="font-semibold btn-3d">
                {t("home.news_all")} <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
        {items.length === 0 ? (
          <div className="news-empty">
            <svg
              className="news-empty-art"
              viewBox="0 0 190 140"
              role="img"
              aria-label={t("home.news_empty_title")}
            >
              <ellipse cx="96" cy="126" rx="58" ry="8" fill="#d1fae5" />
              <g transform="rotate(-10 88 66)">
                <rect x="58" y="22" width="58" height="72" rx="9" fill="#fff" stroke="#a7f3d0" />
                <rect x="70" y="38" width="34" height="5" rx="2.5" fill="#bbf7d0" />
                <rect x="70" y="50" width="26" height="5" rx="2.5" fill="#d1fae5" />
                <rect x="70" y="62" width="31" height="5" rx="2.5" fill="#d1fae5" />
                <circle cx="101" cy="82" r="8" fill="#fbbf24" />
              </g>
              <g>
                <path d="M38 79 L96 56 L96 105 L38 84 Z" fill="#10b981" />
                <rect x="90" y="70" width="22" height="26" rx="7" fill="#047857" />
                <path d="M110 72 L132 63 L132 99 L110 92 Z" fill="#fbbf24" />
                <circle cx="38" cy="82" r="9" fill="#059669" />
              </g>
              <g fill="#34d399">
                <circle cx="143" cy="42" r="5" />
                <circle cx="158" cy="58" r="3" />
              </g>
              <path d="M148 20 L151 28 L159 31 L151 34 L148 42 L145 34 L137 31 L145 28 Z" fill="#fbbf24" />
              <path d="M31 38 L33 43 L38 45 L33 47 L31 52 L29 47 L24 45 L29 43 Z" fill="#fbbf24" />
            </svg>
            <h3 className="news-empty-title">{t("home.news_empty_title")}</h3>
            <p className="news-empty-text">{t("home.news_empty")}</p>
            <div className="news-empty-actions">
              <Button onClick={refresh} disabled={refreshing} className="font-semibold">
                <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                {t("home.news_refresh")}
              </Button>
              <Link to="/matangazo">
                <Button variant="outline" className="font-semibold">
                  <Archive className="mr-2 h-4 w-4" /> {t("home.news_archive")}
                </Button>
              </Link>
            </div>
            <button
              type="button"
              className="news-notify"
              onClick={toggleNotify}
              aria-pressed={notify}
            >
              <Bell className="h-4 w-4" />
              <span>{t("home.news_notify")}</span>
              <span className="news-switch" data-on={notify} aria-hidden>
                <span />
              </span>
            </button>
          </div>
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

function linkCategory(label: string, url: string) {
  const hay = `${label} ${url}`.toLowerCase();
  if (/heslb|loan|mikopo|fedha/.test(hay)) return "home.links_cat_loan";
  if (/admission|udahili|sarisi/.test(hay)) return "home.links_cat_admission";
  if (/tcu|commission|tume/.test(hay)) return "home.links_cat_commission";
  if (/website|portal|tovuti/.test(hay)) return "home.links_cat_portal";
  return "home.links_cat_default";
}

function LinkCard({ l }: { l: any }) {
  const img = useResolvedUrl(l.image_url);
  const { t } = useI18n();
  const category = linkCategory(l.label ?? "", l.url ?? "");
  return (
    <a
      href={l.url}
      target="_blank"
      rel="noreferrer noopener"
      className="links-portal-card group"
      data-cat={category.replace("home.links_cat_", "")}
    >
      <span className="links-portal-logo">
        {img ? (
          <img src={img} alt={l.label} loading="lazy" />
        ) : (
          <LinkIcon className="h-8 w-8 text-emerald-700" />
        )}
      </span>
      <span className="links-portal-copy">
        <span className="links-portal-title">{l.label}</span>
        {l.description && <span className="links-portal-desc">{l.description}</span>}
        <span className="links-portal-tag">{t(category)}</span>
      </span>
      <span className="links-portal-go" aria-hidden>
        <ExternalLink className="h-4 w-4" />
      </span>
    </a>
  );
}

function LinksSection() {
  const links = useOfficialLinks();
  const { t } = useI18n();
  if (links.length === 0) return null;
  return (
    <section className="links-showcase section-y">
      <div className="links-showcase-bg" aria-hidden />
      <div className="page-shell relative z-10">
        <div className="links-showcase-head">
          <span className="links-showcase-pill">
            <LinkIcon className="h-3.5 w-3.5" /> {t("home.links_pill")}
          </span>
          <h2 className="links-showcase-title">{t("home.links")}</h2>
          <p className="links-showcase-sub">{t("home.links_sub")}</p>
        </div>
        <div className="links-showcase-grid">
          {links.map((l: any) => (
            <LinkCard key={l.id} l={l} />
          ))}
        </div>
      </div>
    </section>
  );
}
