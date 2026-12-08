import { useEffect, useState } from "react";
import { Users, Activity, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

export function VisitorTracker() {
  useEffect(() => {
    const record = async () => {
      try {
        let id = localStorage.getItem("mumso.visitor.id");
        if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
          id = crypto.randomUUID();
          localStorage.setItem("mumso.visitor.id", id);
        }
        const { error } = await supabase.rpc("record_daily_visit", { _visitor: id });
        if (!error) window.dispatchEvent(new Event("mumso:visit-recorded"));
      } catch { /* Do not invent visits if storage or connection is unavailable. */ }
    };
    void record();
    const interval = window.setInterval(() => { if (document.visibilityState === "visible") void record(); }, 60000);
    return () => window.clearInterval(interval);
  }, []);
  return null;
}

const shortDay = (day: string, locale: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return "";
  const index = new Date(`${day}T12:00:00Z`).getUTCDay();
  const sw = ["Jpl", "Jtt", "Jnn", "Jtn", "Alh", "Ijm", "Jms"];
  const en = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return (locale.startsWith("sw") ? sw : en)[index];
};

type VisitorRow = { day: string; visitors: number };
type Totals = { today: number; week: number; month: number; year: number };
type RangeKey = keyof Totals;

function AnimatedNumber({ value }: { value: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const from = 0;
    const animate = (now: number) => {
      const progress = Math.min((now - start) / 950, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setShown(Math.round(from + (value - from) * eased));
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span className="tabular-nums">{shown.toLocaleString("en-GB")}</span>;
}

export function DailyVisitors() {
  const { t, locale } = useI18n();
  const [rows, setRows] = useState<VisitorRow[] | null>(null);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [growth, setGrowth] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [range, setRange] = useState<RangeKey>("today");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch("/api/visitor-stats", { cache: "no-store" });
        if (response.ok) {
          const data = await response.json();
          if (active && Array.isArray(data?.days) && data?.totals) {
            setRows(data.days);
            setTotals(data.totals);
            setGrowth(typeof data.growth === "number" ? data.growth : null);
            setError(false);
            return;
          }
        }
      } catch { /* Fall back to the public seven-day RPC below. */ }

      try {
        const { data, error: failure } = await supabase.rpc("daily_visitor_stats");
        if (!active) return;
        setError(Boolean(failure));
        if (!failure && data) {
          const list = data.map((row) => ({ day: row.day, visitors: Number(row.visitors) }));
          const today = list.at(-1)?.visitors ?? 0;
          const week = list.reduce((sum, row) => sum + row.visitors, 0);
          setRows(list);
          setTotals({ today, week, month: week, year: week });
          setGrowth(null);
        }
      } catch {
        if (active) setError(true);
      }
    };
    void load();
    const onVisit = () => void load();
    window.addEventListener("mumso:visit-recorded", onVisit);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("mumso:visit-recorded", onVisit);
    };
  }, []);

  const max = Math.max(1, ...(rows ?? []).map((row) => row.visitors));
  const count = rows?.length ?? 7;
  const points = (rows ?? [])
    .map((row, i) => `${((i + 0.5) / count) * 100},${100 - (row.visitors / max) * 88}`)
    .join(" ");
  const activeValue = totals?.[range] ?? 0;
  const labels: Record<RangeKey, string> = {
    today: t("visitors.today"),
    week: t("visitors.week_label"),
    month: t("visitors.month_label"),
    year: t("visitors.year_label"),
  };
  const filters: { key: RangeKey; label: string }[] = [
    { key: "today", label: t("visitors.filter_today") },
    { key: "week", label: t("visitors.filter_week") },
    { key: "month", label: t("visitors.filter_month") },
    { key: "year", label: t("visitors.filter_year") },
  ];

  return (
    <section aria-label={t("visitors.aria")} className="visitor-showcase section-y-sm">
      <div className="page-shell">
        <div className="visitor-panel">
          <div className="visitor-summary">
            <div className="visitor-title">
              <span className="visitor-title-icon"><Users className="h-4 w-4" /></span>
              <h2>{t("visitors.title")}</h2>
            </div>
            <div className="visitor-big">
              <p data-testid="daily-visitors" className="visitor-big-number">
                {error ? "—" : rows ? <AnimatedNumber value={activeValue} /> : "…"}
              </p>
              <p className="visitor-big-label">{labels[range]}</p>
            </div>
            <p className="visitor-note">
              <Activity className="h-3.5 w-3.5" />
              {error ? t("visitors.unavailable") : `${t("visitors.eat")} · ${t("visitors.one_per_day")}`}
            </p>
            <div className="visitor-filters" role="group" aria-label={t("visitors.aria")}>
              {filters.map((filter) => (
                <button
                  key={filter.key}
                  type="button"
                  className={`visitor-filter ${range === filter.key ? "is-active" : ""}`}
                  aria-pressed={range === filter.key}
                  onClick={() => setRange(filter.key)}
                >
                  {filter.label}
                </button>
              ))}
            </div>
            <div className="visitor-totals">
              {filters.map((filter, i) => (
                <span className="visitor-total" key={filter.key}>
                  <span className={`visitor-dot visitor-dot-${i}`} />
                  {filter.label}: <strong>{totals ? <AnimatedNumber value={totals[filter.key]} /> : "…"}</strong>
                </span>
              ))}
            </div>
          </div>

          <div className="visitor-chart">
            <div className="visitor-chart-head">
              <h3>{t("visitors.last7")}</h3>
              <span className="visitor-growth">
                <TrendingUp className="h-3.5 w-3.5" />
                {growth === null ? t("visitors.new") : `${growth > 0 ? "+" : ""}${growth.toFixed(1)}%`}
              </span>
            </div>
            <div className="visitor-chart-bars">
              {rows && (
                <svg className="visitor-chart-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  <polyline points={points} fill="none" stroke="#0f766e" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
                  {rows.map((row, i) => (
                    <circle
                      key={row.day}
                      cx={((i + 0.5) / count) * 100}
                      cy={100 - (row.visitors / max) * 88}
                      r="2.3"
                      fill="#fff"
                      stroke="#0f766e"
                      strokeWidth="1.2"
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                </svg>
              )}
              {(rows ?? Array.from({ length: 7 }, (_, i) => ({ day: `placeholder-${i}`, visitors: 0 }))).map((row, i) => (
                <div className="visitor-bar-col" key={row.day}>
                  <span className="visitor-bar-value">{row.visitors}</span>
                  <div className="visitor-bar-track">
                    <span
                      className={`visitor-bar-fill ${i >= count - 2 ? "is-hot" : ""}`}
                      style={{ height: `${Math.max(row.visitors > 0 ? 8 : 3, (row.visitors / max) * 100)}%` }}
                    />
                  </div>
                  <span className="visitor-bar-day">
                    {shortDay(row.day, locale)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
