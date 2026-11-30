import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { reverseGeocode, searchPlaces, type PlaceResult } from "../../lib/geocode";

type Props = {
  position: [number, number] | null;
  onChange: (position: [number, number]) => void;
};

const cebuCenter = { lat: 10.3157, lng: 123.8854 };

const pinIcon = L.divIcon({
  className: "sugbo-pin",
  html: `<svg viewBox="0 0 24 32" width="34" height="44"><path d="M12 0C5.4 0 0 5.3 0 11.9 0 20.8 12 32 12 32s12-11.2 12-20.1C24 5.3 18.6 0 12 0Z" fill="#23b37a" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="12" r="4.5" fill="#fff"/></svg>`,
  iconSize: [34, 44],
  iconAnchor: [17, 44],
});

export default function LocationPicker({ position, onChange }: Props) {
  const mapElementRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  const reverseAbortRef = useRef<AbortController | null>(null);
  const [query, setQuery] = useState("");
  const [selectedPlace, setSelectedPlace] = useState("");
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Look up a readable address for a point picked by tapping/dragging.
  function describePoint(lat: number, lng: number) {
    reverseAbortRef.current?.abort();
    const controller = new AbortController();
    reverseAbortRef.current = controller;
    setSelectedPlace("Finding address...");
    reverseGeocode(lat, lng, controller.signal)
      .then((label) => {
        if (!controller.signal.aborted) setSelectedPlace(label || `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
      })
      .catch(() => {
        if (!controller.signal.aborted) setSelectedPlace(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
      });
  }

  useEffect(() => {
    if (!mapElementRef.current) return;
    const initial = position ? { lat: position[0], lng: position[1] } : cebuCenter;
    const map = L.map(mapElementRef.current, { zoomControl: true, attributionControl: true }).setView(
      initial,
      position ? 17 : 12,
    );
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    const marker = L.marker(initial, { icon: pinIcon, draggable: true, title: "Report location" });
    if (position) marker.addTo(map);

    map.on("click", (event: L.LeafletMouseEvent) => {
      marker.setLatLng(event.latlng).addTo(map);
      onChangeRef.current([event.latlng.lat, event.latlng.lng]);
      describePoint(event.latlng.lat, event.latlng.lng);
    });
    marker.on("dragend", () => {
      const { lat, lng } = marker.getLatLng();
      onChangeRef.current([lat, lng]);
      describePoint(lat, lng);
    });

    mapRef.current = map;
    markerRef.current = marker;
    // Leaflet measures the container on init; re-measure after layout settles.
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 150);

    return () => {
      window.clearTimeout(resizeTimer);
      reverseAbortRef.current?.abort();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Initialize one map instance; position changes are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the map in sync when position changes from GPS, search, or the form.
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!position || !map || !marker) return;
    marker.setLatLng(position).addTo(map);
    map.flyTo(position, Math.max(map.getZoom(), 17), { duration: 0.6 });
  }, [position]);

  // Search as the user types (debounced).
  useEffect(() => {
    const text = query.trim();
    if (text.length < 3) {
      setResults([]);
      setIsSearching(false);
      return;
    }
    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      setIsSearching(true);
      setSearchError("");
      try {
        const near = position ? { lat: position[0], lng: position[1] } : cebuCenter;
        const found = await searchPlaces(text, near, controller.signal);
        setResults(found);
        setActiveIndex(found.length ? 0 : -1);
        if (!found.length) setSearchError("No places found. Try a nearby landmark, or tap the map.");
      } catch {
        if (!controller.signal.aborted) {
          setResults([]);
          setSearchError("Place search is unavailable right now. Tap the map to pin instead.");
        }
      } finally {
        if (!controller.signal.aborted) setIsSearching(false);
      }
    }, 300);
    return () => {
      controller.abort();
      window.clearTimeout(timeoutId);
    };
    // Bias by position only at search time; don't re-search when the pin moves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  function selectResult(result: PlaceResult) {
    reverseAbortRef.current?.abort();
    setResults([]);
    setQuery("");
    setSearchError("");
    setSelectedPlace([result.name, result.detail].filter(Boolean).join(", "));
    onChangeRef.current([result.lat, result.lng]);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" && results.length) {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % results.length);
    } else if (event.key === "ArrowUp" && results.length) {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      // Enter pins the highlighted (or first) result right away.
      event.preventDefault();
      const pick = results[activeIndex] ?? results[0];
      if (pick) selectResult(pick);
    } else if (event.key === "Escape") {
      setResults([]);
    }
  }

  return (
    <div className="location-picker">
      <div className="place-search-wrap">
        <label className="sr-only" htmlFor="report-place-search">Search for a landmark or address</label>
        <div className="place-search-box">
          <span className="place-search-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <circle cx="10.8" cy="10.8" r="6.4" />
              <path d="m15.5 15.5 4.2 4.2" />
            </svg>
          </span>
          <input
            id="report-place-search"
            type="search"
            autoComplete="off"
            placeholder="Type a landmark, e.g. SM City Cebu"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSearchError("");
            }}
            onKeyDown={handleKeyDown}
            aria-autocomplete="list"
            aria-expanded={results.length > 0}
            aria-controls="place-search-results"
          />
          {isSearching && <span className="place-search-spinner" aria-label="Searching" />}
        </div>
        {results.length > 0 && (
          <div id="place-search-results" className="place-predictions" role="listbox">
            {results.map((result, index) => (
              <button
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                className={index === activeIndex ? "is-active" : undefined}
                key={result.id}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => selectResult(result)}
              >
                <span className="place-result-pin" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
                    <circle cx="12" cy="10" r="2.2" />
                  </svg>
                </span>
                <span className="place-result-text">
                  <strong>{result.name}</strong>
                  {result.detail && <small>{result.detail}</small>}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="google-map-frame">
        <div ref={mapElementRef} className="google-map-canvas" aria-label="Choose the report location on the map" />
        <div className="map-pin-hint">Tap the map or drag the pin to adjust</div>
        {selectedPlace && <div className="selected-place-label" title={selectedPlace}>Pinned: {selectedPlace}</div>}
      </div>
      {searchError && <p className="place-search-error" role="alert">{searchError}</p>}
      {query.trim().length > 0 && query.trim().length < 3 && (
        <p className="place-search-hint">Type at least 3 characters to find a place.</p>
      )}
    </div>
  );
}
