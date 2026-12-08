import { Link } from "@tanstack/react-router";
import {
  Mail,
  Phone,
  MapPin,
  Facebook,
  Twitter,
  Instagram,
  Youtube,
  ExternalLink,
  ChevronRight,
  ArrowUpRight,
  Clock,
  GraduationCap,
} from "lucide-react";
import { useSiteSettings, useOfficialLinks } from "@/lib/use-site-settings";
import { useResolvedUrl } from "@/lib/storage-url";
import { useI18n } from "@/lib/i18n";

export function Footer() {
  const s = useSiteSettings();
  const links = useOfficialLinks();
  const logo = useResolvedUrl(s?.logo_url);
  const { t } = useI18n();

  return (
    <footer className="site-footer mt-16">
      <div className="footer-building" aria-hidden />
      <div className="page-shell relative z-10">
        <div className="footer-brand-row">
          <Link to="/" className="footer-brand">
            <span className="footer-logo">
              {logo ? <img src={logo} alt="MUMSO" /> : <GraduationCap className="h-6 w-6" />}
            </span>
            <span className="footer-brand-text">
              <strong>MUMSO</strong>
              <small>{t("site.org_short")}</small>
            </span>
          </Link>
          <p className="footer-tagline">{t("site.tagline")}</p>
        </div>

        <div className="footer-grid">
          <div>
            <h3 className="footer-about-title">
              {t("site.about")}
              <span className="footer-rule" />
            </h3>
            <p className="footer-about-text">{t("site.about_text")}</p>
            <div className="footer-socials">
              <a href="#" aria-label="Facebook"><Facebook className="h-4 w-4" /></a>
              <a href="#" aria-label="Twitter"><Twitter className="h-4 w-4" /></a>
              <a href="#" aria-label="Instagram"><Instagram className="h-4 w-4" /></a>
              <a href="#" aria-label="YouTube"><Youtube className="h-4 w-4" /></a>
            </div>
          </div>

          <div>
            <h4 className="footer-heading mb-4">{t("site.important_links")}</h4>
            <ul className="footer-list">
              {links.length === 0 && <li className="opacity-70">{t("site.no_links")}</li>}
              {links.map((l) => (
                <li key={l.id}>
                  <a href={l.url} target="_blank" rel="noreferrer noopener" className="footer-link">
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>{l.label}</span>
                    <ArrowUpRight className="footer-link-arrow h-3 w-3" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="footer-heading mb-4">{t("site.services")}</h4>
            <ul className="footer-list">
              <li><Link to="/huduma" className="footer-link"><ChevronRight className="h-3.5 w-3.5" />{t("nav.services")}</Link></li>
              <li><Link to="/changamoto" className="footer-link"><ChevronRight className="h-3.5 w-3.5" />{t("chal.title")}</Link></li>
              <li><Link to="/mikopo" className="footer-link"><ChevronRight className="h-3.5 w-3.5" />{t("home.loan_form_title")}</Link></li>
              <li><Link to="/mahafa" className="footer-link"><ChevronRight className="h-3.5 w-3.5" />{t("nav.grad")}</Link></li>
              <li><Link to="/matangazo" className="footer-link footer-link-gold"><span className="footer-gold-dot" />{t("nav.news")}</Link></li>
              <li><Link to="/ubunifu" className="footer-link footer-link-gold"><span className="footer-gold-dot" />{t("nav.innovation")}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="footer-heading mb-4">{t("site.contact")}</h4>
            <ul className="footer-list">
              <li className="footer-contact"><Mail className="h-4 w-4 shrink-0" /><span className="break-all">{s?.email ?? "mumso@chuo.ac.tz"}</span></li>
              <li className="footer-contact"><Phone className="h-4 w-4 shrink-0" /><span>{s?.phone ?? "+255 700 000 000"}</span></li>
              <li className="footer-contact"><MapPin className="h-4 w-4 shrink-0" /><span>{s?.address ?? "Ofisi ya MUMSO, Chuo cha MUM, Morogoro"}</span></li>
            </ul>
            <p className="footer-hours"><Clock className="h-3.5 w-3.5" />{t("site.open_hours")}</p>
          </div>
        </div>

        <div className="footer-bottom">
          <div>© {new Date().getFullYear()} Muslim University of Morogoro Students Organization (MUMSO). {t("site.rights")}</div>
          <div className="footer-credit">
            {t("site.designed_by")} <span className="font-semibold text-emerald-200">Viwango</span>
            <Link
              to="/login"
              aria-label={t("site.system")}
              title={t("site.system")}
              className="ml-2 select-none text-white/20 transition hover:text-white/70"
            >
              ·
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
