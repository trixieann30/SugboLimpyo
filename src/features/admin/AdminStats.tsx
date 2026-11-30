import { clusterReports } from "../map/hotspots";
import type { Language } from "../../i18n/translations";
import type { ReportRow } from "../../types/database";

type Props = { language: Language; reports: ReportRow[] };

function weekStart(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

function durationLabel(milliseconds: number, language: Language) {
  const hours = milliseconds / 3_600_000;
  if (hours < 48) return `${hours.toFixed(1)} ${language === "en" ? "hours" : "oras"}`;
  return `${(hours / 24).toFixed(1)} ${language === "en" ? "days" : "adlaw"}`;
}

export default function AdminStats({ language, reports }: Props) {
  const cleaned = reports.filter((report) => report.cleaned_at);
  const average = cleaned.length
    ? cleaned.reduce(
        (sum, report) => sum + new Date(report.cleaned_at!).getTime() - new Date(report.created_at).getTime(),
        0,
      ) / cleaned.length
    : null;
  const hotspots = clusterReports(reports).sort((left, right) => right.count - left.count).slice(0, 5);
  const currentWeek = weekStart(new Date());
  const weeks = Array.from({ length: 8 }, (_, index) => {
    const start = new Date(currentWeek);
    start.setDate(start.getDate() - (7 - index) * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return {
      start,
      label: start.toLocaleDateString(language === "en" ? "en" : "ceb", { month: "short", day: "numeric" }),
      count: reports.filter((report) => {
        const created = new Date(report.created_at);
        return created >= start && created < end;
      }).length,
    };
  });
  const maxCount = Math.max(1, ...weeks.map((week) => week.count));
  const copy =
    language === "en"
      ? { total: "Total reports", average: "Avg. time to clean", hotspots: "Top repeat hotspots", weekly: "Reports per week", noCleaned: "No cleaned reports yet", noHotspots: "No repeat hotspots yet" }
      : { total: "Kinatibuk-ang report", average: "Kasagarang oras sa paglimpyo", hotspots: "Labing balik-balik nga hotspot", weekly: "Mga report kada semana", noCleaned: "Wala pay nahawan nga report", noHotspots: "Wala pay balik-balik nga hotspot" };

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <article className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs font-bold uppercase text-slate-500">{copy.total}</p>
          <p className="mt-2 text-3xl font-black">{reports.length}</p>
        </article>
        <article className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs font-bold uppercase text-slate-500">{copy.average}</p>
          <p className="mt-2 text-2xl font-black">{average === null ? "—" : durationLabel(average, language)}</p>
        </article>
      </div>
      <article className="rounded-2xl bg-white p-4 shadow-sm">
        <h3 className="font-black">{copy.weekly}</h3>
        <div className="mt-4 flex h-36 items-end gap-2">
          {weeks.map((week) => (
            <div key={week.start.toISOString()} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[10px] font-bold text-slate-600">{week.count || ""}</span>
              <div
                title={`${week.label}: ${week.count}`}
                className="w-full rounded-t-md bg-[#56a17d]"
                style={{ height: `${Math.max(week.count ? 8 : 2, (week.count / maxCount) * 100)}%` }}
              />
              <span className="w-full truncate text-center text-[9px] text-slate-500">{week.label}</span>
            </div>
          ))}
        </div>
      </article>
      <article className="rounded-2xl bg-white p-4 shadow-sm">
        <h3 className="font-black">{copy.hotspots}</h3>
        {hotspots.length ? (
          <ol className="mt-3 space-y-3">
            {hotspots.map((spot, index) => (
              <li key={`${spot.position[0]}-${spot.position[1]}`} className="flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0">
                  <span className="mr-2 font-black text-[#146c58]">#{index + 1}</span>
                  {spot.position[0].toFixed(4)}, {spot.position[1].toFixed(4)}
                </span>
                <span className="shrink-0 rounded-full bg-[#f7e9dc] px-3 py-1 font-bold text-[#9c4c2b]">{spot.count}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-sm text-slate-500">{copy.noHotspots}</p>
        )}
      </article>
    </section>
  );
}
