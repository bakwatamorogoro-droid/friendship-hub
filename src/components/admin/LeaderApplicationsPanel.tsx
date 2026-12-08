import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Clock, RefreshCw, ShieldCheck, UserCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  approveLeaderApplication,
  listLeaderApplications,
  rejectLeaderApplication,
} from "@/lib/leader.functions";

type Application = {
  id: string;
  full_name: string;
  registration_number: string;
  course: string | null;
  year_of_study: string | null;
  position: string;
  phone: string | null;
  department_id: string | null;
  status: string;
  created_at: string;
};

type Department = { id: string; name: string; slug: string };

/**
 * Management Mkuu (Wizara ya Habari na Mawasiliano) hupitisha maombi ya
 * viongozi wapya na kuwaweka kwenye wizara walizochagua.
 */
export function LeaderApplicationsPanel() {
  const list = useServerFn(listLeaderApplications);
  const approve = useServerFn(approveLeaderApplication);
  const reject = useServerFn(rejectLeaderApplication);
  const [rows, setRows] = useState<Application[]>([]);
  const [depts, setDepts] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await list();
      setRows((res.rows ?? []) as Application[]);
      setDepts((res.departments ?? []) as Department[]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Imeshindikana kupata maombi.");
    } finally {
      setLoading(false);
    }
  }, [list]);

  useEffect(() => {
    void load();
  }, [load]);

  const deptName = useMemo(() => {
    const map = new Map(depts.map((d) => [d.id, d.name]));
    return (id: string | null) => (id ? (map.get(id) ?? "Wizara") : "—");
  }, [depts]);

  const pending = rows.filter((r) => r.status === "pending");
  const decided = rows.filter((r) => r.status !== "pending").slice(0, 12);

  const decide = async (row: Application, action: "approve" | "reject") => {
    if (action === "reject" && !confirm(`Kataa ombi la ${row.full_name}?`)) return;
    setBusy(row.id);
    try {
      if (action === "approve") {
        await approve({ data: { applicationId: row.id } });
        toast.success(`${row.full_name} ameidhinishwa kama kiongozi.`);
      } else {
        await reject({ data: { applicationId: row.id } });
        toast.success("Ombi limekataliwa.");
      }
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Imeshindikana.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mw-panel">
      <div className="mw-panel-head">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <UserCheck className="h-5 w-5 text-primary" />
          Maombi ya Viongozi
          <span className="mw-count">{pending.length}</span>
        </h2>
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Sasisha
        </Button>
      </div>

      <div className="mb-5 flex items-start gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm text-foreground/85">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <p>
          Wewe ni <strong>Management Mkuu</strong>. Pitisha au kataa maombi ya viongozi wapya;
          kiongozi anayeidhinishwa hupata paneli ya wizara yake na kuweza kutuma matangazo kwa
          Wizara ya Habari.
        </p>
      </div>

      {loading ? (
        <p className="mw-empty">Inapakia maombi…</p>
      ) : pending.length === 0 ? (
        <div className="mw-empty-state">
          <span className="mw-empty-icon">
            <Clock className="h-5 w-5" />
          </span>
          <p className="mw-empty-title">Hakuna ombi jipya la kiongozi.</p>
          <p className="mw-empty">Maombi mapya yataonekana hapa mara yanapowasilishwa.</p>
        </div>
      ) : (
        <ul className="mw-list">
          {pending.map((row) => (
            <li key={row.id} className="mw-approval">
              <div className="mw-approval-top">
                <div className="min-w-0">
                  <p className="mw-approval-title">{row.full_name}</p>
                  <p className="mw-approval-meta">
                    {row.position} · {deptName(row.department_id)}
                  </p>
                  <p className="mw-approval-meta">
                    {row.registration_number}
                    {row.course ? ` · ${row.course}` : ""}
                    {row.phone ? ` · ${row.phone}` : ""}
                  </p>
                  <p className="mw-approval-meta">
                    {new Date(row.created_at).toLocaleString("sw-TZ")}
                  </p>
                </div>
                <span className="mw-badge mw-badge-pending">Inasubiri</span>
              </div>
              <div className="mw-approval-actions">
                <Button
                  size="sm"
                  disabled={busy === row.id}
                  onClick={() => void decide(row, "approve")}
                >
                  <CheckCircle2 className="mr-1.5 h-4 w-4" /> Idhinisha
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy === row.id}
                  onClick={() => void decide(row, "reject")}
                >
                  <XCircle className="mr-1.5 h-4 w-4" /> Kataa
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {decided.length > 0 && (
        <div className="mt-8">
          <h3 className="mw-subhead">
            <CheckCircle2 className="h-4 w-4" /> Maamuzi ya hivi karibuni
          </h3>
          <ul className="mw-list">
            {decided.map((row) => (
              <li key={row.id} className="mw-message">
                <div className="mw-message-top">
                  <strong>{row.full_name}</strong>
                  <span
                    className={`mw-badge ${
                      row.status === "approved" ? "mw-badge-approved" : "mw-badge-rejected"
                    }`}
                  >
                    {row.status === "approved" ? "Ameidhinishwa" : "Amekataliwa"}
                  </span>
                </div>
                <p className="mw-message-dept">
                  {row.position} · {deptName(row.department_id)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
