import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../../lib/supabase";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Language } from "../../i18n/translations";
import { translations } from "../../i18n/translations";
import type { PublicReport } from "../../types/database";
import { clusterReports } from "./hotspots";

type Props = { language: Language };

const cebuCenter = { lat: 10.3157, lng: 123.8854 };
const statusColors = {
  submitted: "#e06b43",
  in_progress: "#d19a27",
  cleaned: "#23835b",
} as const;

function reportLabel(type: PublicReport["type"], language: Language) {
  const t = translations[language];
  if (type === "garbage_pile") return t.garbage;
  if (type === "clogged_drain") return t.drain;
  return t.creek;
}

function statusLabel(status: PublicReport["status"], language: Language) {
  const t = translations[language];
  return t[status === "in_progress" ? "inProgress" : status];
}

export default function PublicReportMap({ language }: Props) {
  const t = translations[language];
  const mapElementRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const [reports, setReports] = useState<PublicReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mapReady, setMapReady] = useState(false);

  async function loadReports() {
    if (!supabase) {
      setError(t.backendMissing);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    const { data, error: loadError } = await supabase.rpc("get_public_reports");
    if (loadError) {
      setError(loadError.message);
    } else {
      setReports(data ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    void loadReports();
  }, []);

  useEffect(() => {
    if (!mapElementRef.current) return;
    const map = L.map(mapElementRef.current).setView(cebuCenter, 11);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    setMapReady(true);
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 150);
    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  const hotspots = useMemo(() => clusterReports(reports), [reports]);

  useEffect(() => {
    const layer = layerRef.current;
    if (!mapReady || !layer) return;
    layer.clearLayers();

    hotspots.forEach((hotspot) => {
      const content = document.createElement("div");
      content.className = "map-info-content";
      content.textContent = `${hotspot.count} ${language === "en" ? "reports nearby" : "ka report duol"}`;
      L.circle(hotspot.position, {
        radius: Math.min(50 + hotspot.count * 18, 130),
        color: "#de6544",
        weight: 1,
        fillColor: "#e68b5c",
        fillOpacity: 0.18 + Math.min(hotspot.count * 0.04, 0.2),
      })
        .bindPopup(content)
        .addTo(layer);
    });

    reports.forEach((report) => {
      const content = document.createElement("div");
      content.className = "map-info-content";
      const type = document.createElement("strong");
      type.textContent = reportLabel(report.type, language);
      const status = document.createElement("span");
      status.textContent = statusLabel(report.status, language);
      const date = document.createElement("small");
      date.textContent = new Date(report.created_at).toLocaleDateString();
      content.append(type, status, date);
      L.circleMarker([report.lat, report.lng], {
        radius: 7,
        color: "#ffffff",
        weight: 2,
        fillColor: statusColors[report.status],
        fillOpacity: 1,
      })
        .bindTooltip(`${reportLabel(report.type, language)} · ${statusLabel(report.status, language)}`)
        .bindPopup(content)
        .addTo(layer);
    });
  }, [hotspots, language, mapReady, reports]);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-2xl font-black">{language === "en" ? "Public cleanup map" : "Mapa sa paglimpyo"}</h2>
        <p className="mt-1 text-sm text-slate-600">
          {language === "en" ? "Reports within 100 m are grouped as repeat hotspots." : "Ang mga report sulod sa 100 m ipakita isip hotspot."}
        </p>
      </div>
      {loading && <p role="status" className="text-sm text-slate-600">{t.loading}</p>}
      {error && (
        <div role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">
          <p>{error}</p>
          <button type="button" className="mt-2 font-bold underline" onClick={() => void loadReports()}>
            {language === "en" ? "Try again" : "Sulayi pag-usab"}
          </button>
        </div>
      )}
      {!error && (
        <>
          <div className="report-map-frame">
            <div ref={mapElementRef} className="google-map-canvas report-map-canvas" aria-label="Public community reports map" />
{!mapReady && <div className="google-map-loading" role="status">Loading map...</div>}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-slate-600">
            {(["submitted", "in_progress", "cleaned"] as const).map((status) => (
              <span key={status} className="inline-flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: statusColors[status] }} />
                {statusLabel(status, language)}
              </span>
            ))}
            {hotspots.length > 0 && <span className="text-[#a4492b]">{hotspots.length} {language === "en" ? "repeat hotspots" : "ka hotspot"}</span>}
          </div>
          {!loading && reports.length === 0 && !error && (
            <p className="rounded-2xl bg-white p-4 text-sm text-slate-600">
              {language === "en" ? "No reports yet. Your first report will appear here." : "Wala pay report. Dinhi makita ang unang report."}
            </p>
          )}
        </>
      )}
    </section>
  );
}
