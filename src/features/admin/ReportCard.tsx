import { useState, type ChangeEvent } from "react";
import { supabase } from "../../lib/supabase";
import type { Language } from "../../i18n/translations";
import type { ReportRow } from "../../types/database";

type Props = {
  language: Language;
  report: ReportRow;
  onUpdated: () => void;
};

const typeLabels = {
  garbage_pile: { en: "Garbage pile", ceb: "Tapok sa basura" },
  clogged_drain: { en: "Clogged drain", ceb: "Baradong kanal" },
  blocked_creek: { en: "Blocked creek", ceb: "Baradong sapa" },
};

export default function ReportCard({ language, report, onUpdated }: Props) {
  const [afterPhoto, setAfterPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isEnglish = language === "en";
  const status = report.status === "submitted"
    ? isEnglish ? "Submitted" : "Nadawat"
    : report.status === "in_progress"
      ? isEnglish ? "In progress" : "Gilihok na"
      : isEnglish ? "Cleaned" : "Nahawan na";

  function chooseAfterPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError(isEnglish ? "Choose an image file." : "Pagpili og hulagway nga file.");
      return;
    }
    setAfterPhoto(file);
    setError("");
  }

  async function updateStatus(nextStatus: "in_progress" | "cleaned") {
    setError("");
    if (!supabase) return;
    if (nextStatus === "cleaned" && !afterPhoto) {
      setError(isEnglish ? "Choose an after-photo before marking this report cleaned." : "Pagpili og hulagway human sa paglimpyo.");
      return;
    }
    setBusy(true);
    try {
      let afterPhotoUrl: string | undefined;
      if (nextStatus === "cleaned" && afterPhoto) {
        const { default: imageCompression } = await import("browser-image-compression");
        const compressed = await imageCompression(afterPhoto, {
          maxSizeMB: 1,
          maxWidthOrHeight: 1600,
          useWebWorker: true,
          fileType: "image/jpeg",
        });
        const path = `${report.id}/after.jpg`;
        const upload = await supabase.storage
          .from("report-photos")
          .upload(path, compressed, { contentType: "image/jpeg", upsert: true });
        if (upload.error) throw upload.error;
        afterPhotoUrl = supabase.storage.from("report-photos").getPublicUrl(path).data.publicUrl;
      }

      const { error: updateError } = await supabase
        .from("reports")
        .update({
          status: nextStatus,
          ...(afterPhotoUrl ? { after_photo_url: afterPhotoUrl } : {}),
        })
        .eq("id", report.id)
        .select("id")
        .single();
      if (updateError) throw updateError;
      onUpdated();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : isEnglish ? "Could not update this report." : "Wala na-update ang report.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="overflow-hidden rounded-3xl bg-white shadow-sm">
      <img src={report.photo_url} alt="" className="h-40 w-full object-cover" loading="lazy" />
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-black">{report.code}</p>
            <p className="text-sm text-slate-600">{typeLabels[report.type][language]}</p>
          </div>
          <span className="rounded-full bg-[#e7f2eb] px-3 py-1 text-xs font-bold text-[#115440]">{status}</span>
        </div>
        <p className="text-xs text-slate-500">
          {new Date(report.created_at).toLocaleString(language === "en" ? "en" : "ceb")}
          <br />
          {report.lat.toFixed(5)}, {report.lng.toFixed(5)}
        </p>
        {report.note && <p className="text-sm">{report.note}</p>}
        {(report.reporter_name || report.reporter_contact) && (
          <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            {report.reporter_name && <p>{report.reporter_name}</p>}
            {report.reporter_contact && <p>{report.reporter_contact}</p>}
          </div>
        )}
        {report.status === "submitted" && (
          <button type="button" disabled={busy} onClick={() => void updateStatus("in_progress")} className="min-h-11 w-full rounded-xl bg-[#e7f2eb] px-3 font-bold text-[#115440] disabled:opacity-60">
            {isEnglish ? "Mark in progress" : "Sugdi ang paglihok"}
          </button>
        )}
        {report.status === "in_progress" && (
          <div className="space-y-2 border-t border-slate-100 pt-3">
            <label className="block text-sm font-bold">
              {isEnglish ? "After-photo (required)" : "Hulagway human sa paglimpyo (kinahanglan)"}
              <input className="mt-2 block w-full text-sm font-normal" type="file" accept="image/*" capture="environment" onChange={chooseAfterPhoto} />
            </label>
            {afterPhoto && <p className="text-xs text-slate-500">{afterPhoto.name}</p>}
            <button type="button" disabled={busy} onClick={() => void updateStatus("cleaned")} className="min-h-11 w-full rounded-xl bg-[#146c58] px-3 font-bold text-white disabled:opacity-60">
              {busy ? (isEnglish ? "Saving..." : "Ginatipigan...") : (isEnglish ? "Mark cleaned" : "Markahi nga nahawan")}
            </button>
          </div>
        )}
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      </div>
    </article>
  );
}
