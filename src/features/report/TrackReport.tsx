import { useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import type { Language } from "../../i18n/translations";
import { translations } from "../../i18n/translations";
import type { TrackedReport } from "../../types/database";

type Props = { language: Language; initialCode?: string };

export default function TrackReport({ language, initialCode = "" }: Props) {
  const t = translations[language];
  const [code, setCode] = useState(initialCode);
  const [report, setReport] = useState<TrackedReport | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function findReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setReport(null);
    setError("");
    if (!supabase) {
      setError(t.backendMissing);
      return;
    }
    setLoading(true);
    const { data, error: lookupError } = await supabase.rpc("get_report_by_code", {
      p_code: code.trim(),
    });
    setLoading(false);
    if (lookupError) {
      setError(lookupError.message);
      return;
    }
    if (!data?.length) {
      setError(language === "en" ? "No report found for that code." : "Walay report nga nakit-an para niana nga code.");
      return;
    }
    setReport(data[0]);
  }

  const statusLabel = report
    ? report.status === "submitted"
      ? t.submitted
      : report.status === "in_progress"
        ? t.inProgress
        : t.cleaned
    : "";
  const statusIndex = report?.status === "submitted" ? 0 : report?.status === "in_progress" ? 1 : 2;

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{t.trackTitle}</h2>
        <p className="mt-1 text-sm text-slate-600">{t.trackHelp}</p>
      </div>
      <form className="flex gap-2" onSubmit={findReport}>
        <label className="sr-only" htmlFor="report-code">{t.code}</label>
        <input
          id="report-code"
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          maxLength={20}
          required
          autoCapitalize="characters"
          placeholder="CEB12345"
          className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-white px-4 py-3 font-bold uppercase outline-none focus:border-[#146c58]"
        />
        <button className="rounded-2xl bg-[#146c58] px-4 font-bold text-white disabled:opacity-60" disabled={loading}>
          {loading ? t.loading : t.findReport}
        </button>
      </form>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {report && (
        <article className="overflow-hidden rounded-3xl bg-white shadow-sm">
          <img src={report.photo_url} alt="" className="h-48 w-full object-cover" />
          <div className="space-y-4 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{t.code}</p>
                <p className="text-xl font-black">{report.code}</p>
              </div>
              <span className="rounded-full bg-[#e7f2eb] px-3 py-1 text-xs font-bold text-[#115440]">{statusLabel}</span>
            </div>
            <ol className="grid grid-cols-3 gap-2" aria-label="Report progress">
              {[t.submitted, t.inProgress, t.cleaned].map((step, index) => (
                <li key={step} className={`rounded-xl px-2 py-3 text-center text-xs font-bold ${index <= statusIndex ? "bg-[#146c58] text-white" : "bg-slate-100 text-slate-500"}`}>
                  <span className="mb-1 block">{index < statusIndex ? "✓" : index + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
            {report.note && <p className="text-sm text-slate-600">{report.note}</p>}
            {report.after_photo_url && (
              <div>
                <p className="mb-2 text-sm font-bold">{language === "en" ? "Cleanup proof" : "Pamatuod sa paglimpyo"}</p>
                <img src={report.after_photo_url} alt={language === "en" ? "After cleanup" : "Human sa paglimpyo"} className="h-40 w-full rounded-2xl object-cover" />
              </div>
            )}
          </div>
        </article>
      )}
    </section>
  );
}
