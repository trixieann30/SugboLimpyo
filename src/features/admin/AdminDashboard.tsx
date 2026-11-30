import { useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../../lib/supabase";
import type { Language } from "../../i18n/translations";
import { translations } from "../../i18n/translations";
import type { BarangayRow, ReportRow, ReportStatus, ReportType } from "../../types/database";
import AdminStats from "./AdminStats";
import LoginForm from "./LoginForm";
import ReportCard from "./ReportCard";
import { exportReportsCsv } from "./exportCsv";

type Props = { language: Language };
type DateFilter = { from: string; to: string };

export default function AdminDashboard({ language }: Props) {
  const t = translations[language];
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [assignment, setAssignment] = useState<{ barangayId: string; barangay: BarangayRow | null } | null>(null);
  const [assignmentLoading, setAssignmentLoading] = useState(false);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reloadVersion, setReloadVersion] = useState(0);
  const [statusFilter, setStatusFilter] = useState<ReportStatus | "all">("all");
  const [typeFilter, setTypeFilter] = useState<ReportType | "all">("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>({ from: "", to: "" });
  const [error, setError] = useState("");
  const isEnglish = language === "en";
  const copy = isEnglish
    ? {
        title: "Barangay dashboard",
        noAssignment: "This account does not have a barangay admin assignment.",
        reports: "Reports",
        stats: "Pilot stats",
        status: "Status",
        type: "Report type",
        all: "All",
        from: "From date",
        to: "To date",
        export: "Export filtered CSV",
        signOut: "Sign out",
        noReports: "No reports match these filters.",
        loading: "Loading reports...",
        retry: "Try again",
      }
    : {
        title: "Dashboard sa barangay",
        noAssignment: "Walay admin assignment sa barangay kining account.",
        reports: "Mga report",
        stats: "Stats sa pilot",
        status: "Status",
        type: "Klase sa report",
        all: "Tanan",
        from: "Gikan sa petsa",
        to: "Kutob sa petsa",
        export: "I-export ang CSV",
        signOut: "Gawas",
        noReports: "Walay report nga motakdo sa filter.",
        loading: "Gikarga ang mga report...",
        retry: "Sulayi pag-usab",
      };

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }
    const client = supabase;
    client.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) setError(sessionError.message);
      setSession(data.session);
      setAuthLoading(false);
    });
    const { data: authListener } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAssignment(null);
      setReports([]);
      setError("");
    });
    return () => authListener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !session) {
      setAssignment(null);
      return;
    }
    const client = supabase;
    const activeSession = session;
    let active = true;
    setAssignmentLoading(true);
    async function loadAssignment() {
      const { data: admin, error: adminError } = await client
        .from("admins")
        .select("barangay_id")
        .eq("id", activeSession.user.id)
        .maybeSingle();
      if (!active) return;
      if (adminError) {
        setError(adminError.message);
        setAssignmentLoading(false);
        return;
      }
      if (!admin) {
        setAssignment(null);
        setAssignmentLoading(false);
        return;
      }
      const { data: barangay, error: barangayError } = await client
        .from("barangays")
        .select("*")
        .eq("id", admin.barangay_id)
        .maybeSingle();
      if (!active) return;
      if (barangayError) setError(barangayError.message);
      setAssignment({ barangayId: admin.barangay_id, barangay: barangay ?? null });
      setAssignmentLoading(false);
    }
    void loadAssignment();
    return () => {
      active = false;
    };
  }, [session]);

  useEffect(() => {
    if (!supabase || !assignment) {
      setReports([]);
      return;
    }
    const client = supabase;
    const activeAssignment = assignment;
    let active = true;
    setReportsLoading(true);
    async function loadReports() {
      const { data, error: reportError } = await client
        .from("reports")
        .select("*")
        .eq("barangay_id", activeAssignment.barangayId)
        .order("created_at", { ascending: false });
      if (!active) return;
      if (reportError) setError(reportError.message);
      else setReports(data ?? []);
      setReportsLoading(false);
    }
    void loadReports();
    return () => {
      active = false;
    };
  }, [assignment, reloadVersion]);

  const filteredReports = useMemo(() => {
    const from = dateFilter.from ? new Date(`${dateFilter.from}T00:00:00`) : null;
    const to = dateFilter.to ? new Date(`${dateFilter.to}T23:59:59.999`) : null;
    return reports.filter((report) => {
      const created = new Date(report.created_at);
      return (
        (statusFilter === "all" || report.status === statusFilter) &&
        (typeFilter === "all" || report.type === typeFilter) &&
        (!from || created >= from) &&
        (!to || created <= to)
      );
    });
  }, [reports, statusFilter, typeFilter, dateFilter]);

  if (authLoading) return <p role="status" className="p-5 text-sm text-slate-600">{t.loading}</p>;
  if (!supabase) return <LoginForm language={language} />;
  if (!session) {
    return (
      <div className="space-y-3">
        <LoginForm language={language} />
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      </div>
    );
  }
  const client = supabase;
  if (assignmentLoading) return <p role="status" className="p-5 text-sm text-slate-600">{t.loading}</p>;
  if (!assignment) {
    return (
      <section className="space-y-4 rounded-3xl bg-white p-5">
        <h2 className="text-2xl font-black">{copy.title}</h2>
        <p role="alert" className="text-sm text-slate-600">{error || copy.noAssignment}</p>
        <button type="button" onClick={() => void client.auth.signOut()} className="rounded-xl bg-slate-100 px-4 py-2 font-bold">{copy.signOut}</button>
      </section>
    );
  }

  const typeNames: Record<ReportType, string> = isEnglish
    ? { garbage_pile: "Garbage pile", clogged_drain: "Clogged drain", blocked_creek: "Blocked creek" }
    : { garbage_pile: "Tapok sa basura", clogged_drain: "Baradong kanal", blocked_creek: "Baradong sapa" };
  const statusNames: Record<ReportStatus, string> = isEnglish
    ? { submitted: "Submitted", in_progress: "In progress", cleaned: "Cleaned" }
    : { submitted: "Nadawat", in_progress: "Gilihok na", cleaned: "Nahawan na" };

  return (
    <section className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black">{copy.title}</h2>
          <p className="mt-1 text-sm text-slate-600">{assignment.barangay?.name ?? "Barangay"}</p>
        </div>
        <button type="button" onClick={() => void client.auth.signOut()} className="rounded-full bg-white px-3 py-2 text-sm font-bold shadow-sm">{copy.signOut}</button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
          <p>{error}</p>
          <button type="button" onClick={() => { setError(""); setReloadVersion((value) => value + 1); }} className="mt-1 font-bold underline">{copy.retry}</button>
        </div>
      )}

      <details className="rounded-2xl bg-white p-4 shadow-sm">
        <summary className="cursor-pointer font-black">{copy.stats}</summary>
        <div className="mt-4"><AdminStats language={language} reports={reports} /></div>
      </details>

      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xl font-black">{copy.reports} ({filteredReports.length})</h3>
        <button type="button" onClick={() => exportReportsCsv(filteredReports)} disabled={!filteredReports.length} className="rounded-xl bg-[#146c58] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
          {copy.export}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white p-3 shadow-sm">
        <label className="text-xs font-bold">
          <span className="mb-1 block">{copy.status}</span>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as ReportStatus | "all")} className="w-full rounded-xl border border-slate-200 bg-white p-2 text-sm">
            <option value="all">{copy.all}</option>
            {(["submitted", "in_progress", "cleaned"] as const).map((status) => <option key={status} value={status}>{statusNames[status]}</option>)}
          </select>
        </label>
        <label className="text-xs font-bold">
          <span className="mb-1 block">{copy.type}</span>
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as ReportType | "all")} className="w-full rounded-xl border border-slate-200 bg-white p-2 text-sm">
            <option value="all">{copy.all}</option>
            {(["garbage_pile", "clogged_drain", "blocked_creek"] as const).map((type) => <option key={type} value={type}>{typeNames[type]}</option>)}
          </select>
        </label>
        <label className="text-xs font-bold">
          <span className="mb-1 block">{copy.from}</span>
          <input type="date" value={dateFilter.from} onChange={(event) => setDateFilter((current) => ({ ...current, from: event.target.value }))} className="w-full rounded-xl border border-slate-200 p-2 text-sm" />
        </label>
        <label className="text-xs font-bold">
          <span className="mb-1 block">{copy.to}</span>
          <input type="date" value={dateFilter.to} onChange={(event) => setDateFilter((current) => ({ ...current, to: event.target.value }))} className="w-full rounded-xl border border-slate-200 p-2 text-sm" />
        </label>
      </div>

      {reportsLoading && <p role="status" className="text-sm text-slate-600">{copy.loading}</p>}
      {!reportsLoading && filteredReports.length === 0 && <p className="rounded-2xl bg-white p-4 text-sm text-slate-600">{copy.noReports}</p>}
      <div className="space-y-4">
        {filteredReports.map((report) => (
          <ReportCard key={report.id} report={report} language={language} onUpdated={() => setReloadVersion((value) => value + 1)} />
        ))}
      </div>
    </section>
  );
}
