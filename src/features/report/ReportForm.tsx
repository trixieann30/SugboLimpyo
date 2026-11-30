import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import type { BarangayRow, ReportType } from "../../types/database";
import type { Language } from "../../i18n/translations";
import { translations } from "../../i18n/translations";
import Icon from "../../components/Icon";

const LocationPicker = lazy(() => import("../map/LocationPicker"));

type Props = {
  language: Language;
  onSubmitted: (code: string) => void;
};

const reportTypes: { value: ReportType; label: "garbage" | "drain" | "creek"; icon: "garbage" | "drain" | "creek" }[] = [
  { value: "garbage_pile", label: "garbage", icon: "garbage" },
  { value: "clogged_drain", label: "drain", icon: "drain" },
  { value: "blocked_creek", label: "creek", icon: "creek" },
];

export default function ReportForm({ language, onSubmitted }: Props) {
  const t = translations[language];
  const [photo, setPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [type, setType] = useState<ReportType>("garbage_pile");
  const [note, setNote] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [barangays, setBarangays] = useState<Pick<BarangayRow, "id" | "name">[]>([]);
  const [barangayId, setBarangayId] = useState("");
  const [isPinOpen, setIsPinOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [error, setError] = useState("");
  const locationRequested = useRef(false);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let active = true;
    async function loadBarangays() {
      const { data, error: loadError } = await client
        .from("barangays")
        .select("id, name")
        .order("name");
      if (!active) return;
      if (loadError) {
        setError(loadError.message);
        return;
      }
      const options = data ?? [];
      setBarangays(options);
      if (options.length === 1) setBarangayId(options[0].id);
      if (options.length === 0) setError(language === "en" ? "No barangays are configured yet." : "Wala pay barangay nga na-configure.");
    }
    void loadBarangays();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function choosePhoto(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError(language === "en" ? "Choose an image file." : "Pagpili og hulagway nga file.");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPhoto(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError("");
  }

  function getLocation() {
    setError("");
    setIsLocating(true);
    if (!navigator.geolocation) {
      setIsLocating(false);
      setError(t.gpsError);
      setIsPinOpen(true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosition([coords.latitude, coords.longitude]);
        setIsLocating(false);
      },
      () => {
        setIsLocating(false);
        setError(t.gpsError);
        setIsPinOpen(true);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }

  useEffect(() => {
    if (locationRequested.current) return;
    locationRequested.current = true;
    getLocation();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!photo) {
      setError(t.photoRequired);
      return;
    }
    if (!position) {
      setError(t.locationRequired);
      setIsPinOpen(true);
      return;
    }
    if (!barangayId) {
      setError(language === "en" ? "Choose a barangay for this report." : "Pilia ang barangay para niini nga report.");
      return;
    }
    if (!supabase) {
      setError(t.backendMissing);
      return;
    }

    setIsSubmitting(true);
    let uploadedPath: string | null = null;
    try {
      setIsCompressing(true);
      const { default: imageCompression } = await import("browser-image-compression");
      const compressed = await imageCompression(photo, {
        maxSizeMB: 1,
        maxWidthOrHeight: 1600,
        useWebWorker: true,
        fileType: "image/jpeg",
      });
      setIsCompressing(false);
      const reportId = crypto.randomUUID();
      uploadedPath = `${reportId}/before.jpg`;
      const upload = await supabase.storage
        .from("report-photos")
        .upload(uploadedPath, compressed, { contentType: "image/jpeg", upsert: false });
      if (upload.error) throw upload.error;

      const photoUrl = supabase.storage.from("report-photos").getPublicUrl(uploadedPath).data.publicUrl;
      const { data: code, error: submitError } = await supabase.rpc("submit_report", {
        p_id: reportId,
        p_type: type,
        p_note: note.trim() || null,
        p_reporter_name: name.trim() || null,
        p_reporter_contact: contact.trim() || null,
        p_lat: position[0],
        p_lng: position[1],
        p_photo_url: photoUrl,
        p_barangay_id: barangayId,
      });
      if (submitError) throw submitError;
      if (!code) throw new Error("Supabase did not return a report code.");
      onSubmitted(code);
    } catch (caught) {
      setIsCompressing(false);
      const message = caught instanceof Error ? caught.message : t.errorGeneric;
      setError(uploadedPath
        ? `${message}${language === "en" ? " The uploaded photo may remain unattached." : " Ang na-upload nga hulagway basin wala ma-link sa report."}`
        : message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="report-form rounded-3xl border border-slate-200 bg-white p-5 shadow-sm" onSubmit={submit}>
      <section>
        <p className="mb-1 text-xs font-bold uppercase tracking-[0.12em] text-[#146c58]">{language === "en" ? "Community cleanup" : "Paglimpyo sa komunidad"}</p>
        <h2 className="text-2xl font-bold tracking-tight">{t.reportTitle}</h2>
        <p className="mt-1 text-sm text-slate-600">{t.reportIntro}</p>
      </section>

      <label className="photo-picker block cursor-pointer overflow-hidden rounded-2xl border border-dashed border-[#9cb8ad] text-center">
        {previewUrl ? (
          <img src={previewUrl} alt="Selected report" className="h-52 w-full object-cover" />
        ) : (
          <span className="photo-picker-empty flex h-36 flex-col items-center justify-center gap-2 px-4">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-[#146c58] shadow-sm">
              <Icon name="camera" className="h-5 w-5" />
            </span>
            <span className="text-sm font-semibold">{t.choosePhoto}</span>
            <span className="text-xs text-slate-500">{language === "en" ? "JPG, PNG or WebP" : "JPG, PNG o WebP"}</span>
          </span>
        )}
        {photo && <span className="block px-3 py-2 text-sm font-semibold text-[#146c58]">{t.changePhoto}</span>}
        <input
          className="sr-only"
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(event) => choosePhoto(event.target.files?.[0])}
        />
      </label>

      <fieldset>
        <legend className="section-label mb-2 text-sm font-semibold">{t.reportType}</legend>
        <div className="grid grid-cols-3 gap-2">
          {reportTypes.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setType(option.value)}
              aria-pressed={type === option.value}
              className="type-option flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border p-2 text-center text-xs font-semibold"
            >
              <Icon name={option.icon} className="h-5 w-5" />
              {t[option.label]}
            </button>
          ))}
        </div>
      </fieldset>

      {barangays.length === 1 && (
        <p className="rounded-xl bg-white px-4 py-3 text-sm text-slate-600">
          <span className="font-bold text-[#19332c]">{t.pilotBarangay}: </span>
          {barangays[0].name}
        </p>
      )}
      {barangays.length > 1 && (
        <label className="block text-sm font-bold">
          <span className="field-label mb-1 block text-sm font-semibold">{t.barangay}</span>
          <select
            required
            value={barangayId}
            onChange={(event) => setBarangayId(event.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-white p-3"
          >
            <option value="">{t.chooseBarangay}</option>
            {barangays.map((barangay) => <option key={barangay.id} value={barangay.id}>{barangay.name}</option>)}
          </select>
        </label>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="section-label text-sm font-semibold">{t.location}</h3>
          <button type="button" onClick={getLocation} disabled={isLocating} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#115440] disabled:opacity-60">
            <Icon name="location" className="h-4 w-4" />
            {t.gps}
          </button>
        </div>
        {isLocating && <p role="status" className="text-sm text-slate-500">{t.locating}</p>}
        {position && (
          <p className="text-xs text-slate-500">
            {position[0].toFixed(5)}, {position[1].toFixed(5)}
          </p>
        )}
        <button
          type="button"
          aria-expanded={isPinOpen}
          onClick={() => setIsPinOpen((open) => !open)}
          className="text-sm font-bold text-[#146c58] underline underline-offset-2"
        >
          {t.pin}
        </button>
        {isPinOpen && (
          <div className="space-y-2">
            <p className="text-sm text-slate-600">{t.pinHelp}</p>
            <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-slate-200" />}>
              <LocationPicker position={position} onChange={setPosition} />
            </Suspense>
          </div>
        )}
      </section>

      <label className="block">
      <span className="field-label mb-1 block text-sm font-semibold">{t.note}</span>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={500}
          rows={3}
          className="w-full rounded-2xl border border-slate-200 bg-white p-3 outline-none focus:border-[#146c58] focus:ring-2 focus:ring-[#146c58]/20"
        />
      </label>

      <details className="rounded-2xl bg-white px-4 py-3">
        <summary className="cursor-pointer text-sm font-bold text-[#146c58]">
          {language === "en" ? "Add contact details (optional)" : "Idugang ang kontak (opsyonal)"}
        </summary>
        <div className="mt-3 space-y-3">
          <label className="block text-sm">
            <span className="field-label mb-1 block font-semibold">{t.name}</span>
            <input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} className="w-full rounded-xl border border-slate-200 p-3" autoComplete="name" />
          </label>
          <label className="block text-sm">
            <span className="field-label mb-1 block font-semibold">{t.contact}</span>
            <input value={contact} onChange={(event) => setContact(event.target.value)} maxLength={100} className="w-full rounded-xl border border-slate-200 p-3" autoComplete="tel" />
          </label>
          <p className="text-xs leading-5 text-slate-500">
            {language === "en" ? "Only your barangay admin can see these details." : "Ang admin ra sa imong barangay ang makakita niini."}
          </p>
        </div>
      </details>

      {isCompressing && <p role="status" className="text-sm text-slate-600">{t.photoCompressing}</p>}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {!supabase && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{t.backendMissing}</p>}
      <button
        type="submit"
        disabled={isSubmitting || !supabase}
        className="min-h-14 w-full rounded-2xl bg-[#146c58] px-5 text-lg font-black text-white shadow-sm transition hover:bg-[#105746] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? t.sending : t.sendReport}
      </button>
    </form>
  );
}
