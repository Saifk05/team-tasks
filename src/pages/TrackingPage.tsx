// src/pages/TrackingPage.tsx
import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Polyline } from "react-leaflet";
import L from "leaflet";
import { useNavigate } from "react-router-dom";
import "leaflet/dist/leaflet.css";
import "../styles/tracking.css";

/* ---------------- Data (lat, lng) ---------------- */

// Facilities
const FACILITIES: [number, number][] = [
  [12.9818309, 77.6565372],
  [12.9118132, 77.6383613],
];

// Polygons used ONLY to pick a random client point (NOT rendered)
const POLYGONS: [number, number][][] = [
  [
    [12.937827, 77.6018244], [12.9175825, 77.6004511], [12.9083798, 77.6006227],
    [12.9057027, 77.6021677], [12.9035274, 77.6270586], [12.8733228, 77.6386463],
    [12.8729048, 77.6457697], [12.8901409, 77.657271],  [12.8857902, 77.6742655],
    [12.903862, 77.6852518],  [12.9080452, 77.6960665], [12.9359867, 77.7080828],
    [12.9416749, 77.7080828], [12.9450209, 77.6934915], [12.9232712, 77.6588159],
    [12.9259482, 77.6467997], [12.9393327, 77.6327234], [12.950709, 77.6267153],
    [12.952382, 77.6196772],  [12.9427625, 77.6152137], [12.937827, 77.6018244],
  ],
  [
    [12.9976916, 77.6621763], [12.9920882, 77.6497308], [12.9889311, 77.6502673],
    [12.9815502, 77.6313631], [12.9822193, 77.6255266], [12.9793756, 77.621235],
    [12.9730191, 77.6208917], [12.9608073, 77.6354829], [12.9482604, 77.6411478],
    [12.94341, 77.6629488],   [12.9443299, 77.6793424], [12.9465874, 77.6909296],
    [12.9444126, 77.707924],  [12.9472566, 77.7221719], [12.9664951, 77.7199403],
    [12.9676661, 77.7098123], [12.9947645, 77.699341],  [12.9996151, 77.6900713],
    [13.0011205, 77.6785699], [12.99581, 77.6659957],   [12.9976916, 77.6621763],
  ],
  [
    [12.9166199, 77.599122],  [12.9172892, 77.5941438], [12.8863336, 77.5944872],
    [12.8789706, 77.6351709], [12.9023975, 77.6264162], [12.9065807, 77.5989504],
    [12.9166199, 77.599122],
  ],
  [
    [12.9829946, 77.6293558], [12.9891836, 77.6489252], [12.993198, 77.6485819],
    [13.0000558, 77.6636881], [12.9972124, 77.667293],  [13.0028993, 77.6770777],
    [12.998885, 77.6980203],  [12.9692778, 77.71038],   [12.9691105, 77.7172464],
    [13.0172832, 77.7057451], [13.0375196, 77.6926988], [13.0214644, 77.654075],
    [13.0010594, 77.6212877], [12.9829946, 77.6293558],
  ],
  [
    [12.8891017, 77.6576784], [12.8718655, 77.6470354], [12.8534566, 77.6576784],
    [12.8450885, 77.6436022], [12.8243343, 77.6518419], [12.8390632, 77.680681],
    [12.8628286, 77.7064302], [12.8850856, 77.6961306], [12.8839143, 77.6738146],
    [12.8891017, 77.6576784],
  ],
];

/* ---------------- Helpers ---------------- */

function haversine(a: [number, number], b: [number, number]) {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function pointInPoly(point: [number, number], poly: [number, number][]) {
  const [y, x] = point;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i];
    const [yj, xj] = poly[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function randomPointInPolygon(poly: [number, number][]) {
  const lats = poly.map((p) => p[0]);
  const lngs = poly.map((p) => p[1]);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  for (let tries = 0; tries < 5000; tries++) {
    const lat = minLat + Math.random() * (maxLat - minLat);
    const lng = minLng + Math.random() * (maxLng - minLng);
    const candidate: [number, number] = [lat, lng];
    if (pointInPoly(candidate, poly)) return candidate;
  }
  // fallback center-ish
  const lat = lats.reduce((a, b) => a + b, 0) / lats.length;
  const lng = lngs.reduce((a, b) => a + b, 0) / lngs.length;
  return [lat, lng] as [number, number];
}

function randomPointInPolygons(polys: [number, number][][]) {
  const poly = polys[Math.floor(Math.random() * polys.length)];
  return randomPointInPolygon(poly);
}

// simple linear interpolation
function lerp(a: [number, number], b: [number, number], t: number): [number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/* ---------------- Page ---------------- */

export default function TrackingPage() {
  const navigate = useNavigate();

  // random client location (hidden from UI)
  const destination = useMemo<[number, number]>(() => randomPointInPolygons(POLYGONS), []);

  // pick nearest facility (hidden from UI)
  const start = useMemo<[number, number]>(() => {
    let best = FACILITIES[0];
    let bestD = haversine(FACILITIES[0], destination);
    for (let i = 1; i < FACILITIES.length; i++) {
      const d = haversine(FACILITIES[i], destination);
      if (d < bestD) { bestD = d; best = FACILITIES[i]; }
    }
    return best;
  }, [destination]);

  // simulation params
  const SPEED_KMH = 30;
  const TICK_MS = 1000;

  // state
  const [pos, setPos] = useState<[number, number]>(start);
  const [progress, setProgress] = useState(0); // 0..1
  const [etaMin, setEtaMin] = useState<number | null>(null);

  // precompute distance + initial ETA
  const totalKm = useMemo(() => haversine(start, destination), [start, destination]);
  const totalMinutes = useMemo(() => (totalKm / SPEED_KMH) * 60, [totalKm]);

  // leaflet marker icon
  const markerIcon = useMemo(
    () =>
      new L.Icon({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
      }),
    []
  );

  // simulate movement
  const timerRef = useRef<number | null>(null);
  useEffect(() => {
    setEtaMin(Math.ceil(totalMinutes));
    const startTs = performance.now();
    const durationMs = totalMinutes * 60 * 1000;

    function tick() {
      const now = performance.now();
      const t = Math.min(1, (now - startTs) / durationMs);
      setProgress(t);
      setPos(lerp(start, destination, t));

      const remainingKm = (1 - t) * totalKm;
      const remainingMin = (remainingKm / SPEED_KMH) * 60;
      setEtaMin(t >= 1 ? 0 : Math.ceil(remainingMin));

      if (t < 1) timerRef.current = window.setTimeout(tick, TICK_MS);
    }
    tick();

    return () => { if (timerRef.current) window.clearTimeout(timerRef.current); };
  }, [start, destination, totalKm, totalMinutes]);

  // map center between start & destination
  const center = useMemo<[number, number]>(() => ([
    (start[0] + destination[0]) / 2,
    (start[1] + destination[1]) / 2,
  ]), [start, destination]);

  return (
    <div className="settings-page" style={{ gap: "0.75rem" }}>
      <header className="settings-head">
        <button className="link-btn" onClick={() => navigate("/")}>← Back</button>
        <h1>Track Order 📦</h1>
        <div />
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: "1rem" }}>
        {/* Map (no polygons) */}
        <div style={{ background: "#ffffff10", borderRadius: 8, padding: 8 }}>
          <MapContainer
            center={center}
            zoom={13}
            style={{ height: "480px", width: "100%", borderRadius: 8 }}
            scrollWheelZoom
          >
            <TileLayer
              attribution="&copy; OpenStreetMap"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {/* Route + markers */}
            <Polyline positions={[start, destination]} color="#4a90e2" />
            <Marker position={start} icon={markerIcon} />
            <Marker position={destination} icon={markerIcon} />
            <Marker position={pos} icon={markerIcon} />
          </MapContainer>
        </div>

        {/* Sidebar (no raw coords) */}
        <aside className="settings-section">
          <h3>Status</h3>

          {progress >= 1 ? (
            <h2 style={{ color: "limegreen", margin: "8px 0" }}>✅ Delivered</h2>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              <li>Status: <b>On the way</b></li>
              <li>Total distance: <b>{totalKm.toFixed(2)} km</b></li>
              <li>Progress: <b>{Math.round(progress * 100)}%</b></li>
              <li>ETA: <b>{etaMin ?? "—"} min</b></li>
              <li>Speed: <b>{SPEED_KMH} km/h</b></li>
            </ul>
          )}

          <p style={{ marginTop: 12, color: "#9fb3c8" }}>
            Live demo tracking. In production, the driver app would push location & ETA.
          </p>
        </aside>
      </div>
    </div>
  );
}
