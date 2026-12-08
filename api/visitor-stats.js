import { createClient } from "@supabase/supabase-js";

const TZ = "Africa/Dar_es_Salaam";
const dayFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const dayKey = (date = new Date()) => dayFmt.format(date);
const addDays = (key, days) => {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

export default async function handler(_req, res) {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    res.status(500).json({ error: "Supabase environment is not configured." });
    return;
  }

  const today = dayKey();
  const yearStart = `${today.slice(0, 4)}-01-01`;
  const previousStart = addDays(today, -13);
  const fetchFrom = yearStart < previousStart ? yearStart : previousStart;

  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await supabase
    .from("daily_visitor_events")
    .select("visit_day")
    .gte("visit_day", fetchFrom)
    .lte("visit_day", today);

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  const counts = new Map();
  for (const row of data ?? []) {
    const key = String(row.visit_day).slice(0, 10);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const rangeSum = (from, to) => {
    let total = 0;
    for (let d = from; d <= to; d = addDays(d, 1)) total += counts.get(d) ?? 0;
    return total;
  };
  const prefixSum = (prefix) => {
    let total = 0;
    for (const [day, value] of counts) if (day.startsWith(prefix)) total += value;
    return total;
  };

  const mondayOffset = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const weekStart = addDays(today, -mondayOffset);
  const last7Start = addDays(today, -6);
  const previous7Start = addDays(today, -13);
  const previous7End = addDays(today, -7);

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(last7Start, i);
    return { day, visitors: counts.get(day) ?? 0 };
  });
  const last7Total = last7.reduce((sum, d) => sum + d.visitors, 0);
  const previous7Total = rangeSum(previous7Start, previous7End);
  const growth = previous7Total > 0 ? ((last7Total - previous7Total) / previous7Total) * 100 : null;

  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  res.status(200).json({
    days: last7,
    totals: {
      today: counts.get(today) ?? 0,
      week: rangeSum(weekStart, today),
      month: prefixSum(today.slice(0, 7)),
      year: prefixSum(today.slice(0, 4)),
    },
    growth,
  });
}
