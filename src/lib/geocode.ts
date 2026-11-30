// Free geocoding via Photon (OpenStreetMap data). No API key required.
// https://photon.komoot.io

export type PlaceResult = {
  id: string;
  name: string;
  detail: string;
  lat: number;
  lng: number;
};

const PHOTON_URL = "https://photon.komoot.io";
// Philippines bounding box: minLon, minLat, maxLon, maxLat
const PH_BBOX = "116.9,4.5,126.7,21.2";

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_id?: number;
    osm_type?: string;
    name?: string;
    housenumber?: string;
    street?: string;
    district?: string;
    locality?: string;
    city?: string;
    county?: string;
    state?: string;
  };
};

function toResult(feature: PhotonFeature, index: number): PlaceResult {
  const p = feature.properties;
  const [lng, lat] = feature.geometry.coordinates;
  const street = [p.housenumber, p.street].filter(Boolean).join(" ");
  const name = p.name || street || p.district || p.city || "Pinned location";
  const detailParts = [street !== name ? street : "", p.district || p.locality, p.city || p.county, p.state]
    .filter((part): part is string => Boolean(part) && part !== name);
  return {
    id: `${p.osm_type ?? "x"}${p.osm_id ?? index}-${index}`,
    name,
    detail: [...new Set(detailParts)].join(", "),
    lat,
    lng,
  };
}

export async function searchPlaces(
  query: string,
  near: { lat: number; lng: number },
  signal?: AbortSignal,
): Promise<PlaceResult[]> {
  const params = new URLSearchParams({
    q: query,
    lat: String(near.lat),
    lon: String(near.lng),
    limit: "6",
    bbox: PH_BBOX,
    lang: "en",
  });
  const response = await fetch(`${PHOTON_URL}/api/?${params}`, { signal });
  if (!response.ok) throw new Error("Place search failed.");
  const data = (await response.json()) as { features?: PhotonFeature[] };
  return (data.features ?? []).map(toResult);
}

export async function reverseGeocode(lat: number, lng: number, signal?: AbortSignal): Promise<string> {
  const params = new URLSearchParams({ lat: String(lat), lon: String(lng), lang: "en" });
  const response = await fetch(`${PHOTON_URL}/reverse?${params}`, { signal });
  if (!response.ok) throw new Error("Reverse geocoding failed.");
  const data = (await response.json()) as { features?: PhotonFeature[] };
  const feature = data.features?.[0];
  if (!feature) return "";
  const result = toResult(feature, 0);
  return [result.name, result.detail].filter(Boolean).join(", ");
}
