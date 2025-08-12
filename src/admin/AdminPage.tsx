import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import type { LayerGroup, Map } from "leaflet";
import "leaflet/dist/leaflet.css";
import "./admin.css";

import { db, auth } from "../lib/firebase"; // ✅ import auth
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { signOut } from "firebase/auth"; // ✅ import signOut
import { useNavigate } from "react-router-dom"; // ✅ navigation after logout

// ---------- Types ----------
type Driver = {
  id?: string;
  name: string;
  email?: string;
  active?: boolean;
  lastKnownLocation?: { lat: number; lng: number };
};

type Order = {
  id?: string;
  title: string;
  address?: string;
  location: { lat: number; lng: number };
  status: "new" | "assigned" | "done";
  assignedDriverId?: string | null;
};

type Zone = {
  id?: string;
  name: string;
  color?: string;
  geojson: any;
};

// ---------- Component ----------
export default function AdminPage() {
  const navigate = useNavigate(); // ✅ navigation hook

  // Data
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);

  // UI state
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // Map refs
  const mapRef = useRef<Map | null>(null);
  const zonesLayerRef = useRef<LayerGroup | null>(null);
  const driversLayerRef = useRef<LayerGroup | null>(null);
  const ordersLayerRef = useRef<LayerGroup | null>(null);

  // ---------- Logout ----------
  async function handleLogout() {
    await signOut(auth);
    navigate("/login", { replace: true });
  }

  // ---------- Firestore live data ----------
  useEffect(() => {
    const unsubDrivers = onSnapshot(collection(db, "drivers"), (snap) => {
      const rows: Driver[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
      setDrivers(rows);
    });
    const unsubOrders = onSnapshot(collection(db, "orders"), (snap) => {
      const rows: Order[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
      setOrders(rows);
    });
    const unsubZones = onSnapshot(collection(db, "zones"), (snap) => {
      const rows: Zone[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
      setZones(rows);
    });
    return () => {
      unsubDrivers();
      unsubOrders();
      unsubZones();
    };
  }, []);

  // ---------- Initialize map once ----------
  useEffect(() => {
    if (mapRef.current) return;

    const map = L.map("admin-map", {
      center: [12.9716, 77.5946],
      zoom: 12,
      preferCanvas: true,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        "&copy; <a href='https://www.openstreetmap.org/copyright'>OpenStreetMap</a> contributors",
      maxZoom: 19,
    }).addTo(map);

    zonesLayerRef.current = L.layerGroup().addTo(map);
    ordersLayerRef.current = L.layerGroup().addTo(map);
    driversLayerRef.current = L.layerGroup().addTo(map);

    mapRef.current = map;
  }, []);

  // ---------- Render zones ----------
  useEffect(() => {
    if (!mapRef.current || !zonesLayerRef.current) return;
    const layer = zonesLayerRef.current;
    layer.clearLayers();

    zones.forEach((z) => {
      if (!z.geojson) return;
      const gj = L.geoJSON(z.geojson as any, {
        style: () => ({
          color: z.color || "#558b2f",
          weight: 1.2,
          fillColor: z.color || "#558b2f",
          fillOpacity: 0.3,
        }),
      }).addTo(layer);

      gj.bindPopup(`<b>${z.name}</b>`);
    });
  }, [zones]);

  // ---------- Render orders ----------
  useEffect(() => {
    if (!mapRef.current || !ordersLayerRef.current) return;
    const layer = ordersLayerRef.current;
    layer.clearLayers();

    orders.forEach((o) => {
      if (!o.location) return;
      const m = L.marker([o.location.lat, o.location.lng], { title: o.title }).addTo(layer);

      const assignedStr = o.assignedDriverId
        ? `<div class="pill pill-green">Assigned</div>`
        : `<div class="pill pill-yellow">Unassigned</div>`;

      m.bindPopup(
        `
        <div style="min-width:220px">
          <b>Order:</b> ${escapeHtml(o.title)}<br/>
          ${o.address ? `<b>Address:</b> ${escapeHtml(o.address)}<br/>` : ""}
          <b>Status:</b> ${o.status} ${assignedStr}<br/>
          ${
            o.assignedDriverId
              ? `<b>Driver:</b> ${escapeHtml(
                  drivers.find((d) => d.id === o.assignedDriverId)?.name || "—"
                )}`
              : ""
          }
          <div style="margin-top:8px">
            <button id="assign-${o.id}" class="btn btn-small">Assign to selected driver</button>
          </div>
        </div>
        `
      );

      m.on("popupopen", () => {
        const btn = document.getElementById(`assign-${o.id!}`);
        if (btn) {
          btn.addEventListener("click", async () => {
            if (!selectedDriverId) {
              alert("Select a driver (left panel) first.");
              return;
            }
            await assignOrder(o.id!, selectedDriverId);
            m.closePopup();
          });
        }
      });

      m.on("click", () => setSelectedOrderId(o.id!));
    });
  }, [orders, drivers, selectedDriverId]);

  // ---------- Render drivers ----------
  useEffect(() => {
    if (!mapRef.current || !driversLayerRef.current) return;
    const layer = driversLayerRef.current;
    layer.clearLayers();

    drivers.forEach((d) => {
      const pos = d.lastKnownLocation;
      if (!pos) return;
      const m = L.marker([pos.lat, pos.lng], {
        title: d.name,
        icon: L.divIcon({
          className: "driver-marker",
          html: `<div class="driver-dot"></div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        }),
      }).addTo(layer);

      m.bindPopup(`<b>${escapeHtml(d.name)}</b>${d.email ? `<br/>${escapeHtml(d.email)}` : ""}`);
      m.on("click", () => setSelectedDriverId(d.id!));
    });
  }, [drivers]);

  // ---------- Actions ----------
  async function assignOrder(orderId: string, driverId: string) {
    await updateDoc(doc(db, "orders", orderId), {
      assignedDriverId: driverId,
      status: "assigned",
      assignedAt: serverTimestamp(),
    });
  }

  async function createDriverQuick() {
    const name = prompt("Driver name?");
    if (!name) return;
    await addDoc(collection(db, "drivers"), {
      name,
      active: true,
      lastKnownLocation: { lat: 12.9716, lng: 77.5946 },
      createdAt: serverTimestamp(),
    });
  }

  async function createOrderQuick() {
    const title = prompt("Order title?");
    if (!title) return;
    await addDoc(collection(db, "orders"), {
      title,
      location: { lat: 12.981831, lng: 77.656537 },
      status: "new",
      createdAt: serverTimestamp(),
    });
  }

  async function addZoneFromClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      const parsed = JSON.parse(text);
      const name = prompt("Zone name?", "New Zone");
      await addDoc(collection(db, "zones"), {
        name: name || "Zone",
        color: "#558b2f",
        geojson: parsed,
        createdAt: serverTimestamp(),
      });
      alert("Zone added.");
    } catch (e) {
      alert("Failed to parse clipboard JSON. Copy raw GeoJSON and try again.");
    }
  }

  // Selected details
  const selectedDriver = useMemo(
    () => drivers.find((d) => d.id === selectedDriverId) || null,
    [drivers, selectedDriverId]
  );
  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <h3>Admin Panel</h3>
        {/* ✅ Logout button */}
        <button className="btn btn-small btn-red" onClick={handleLogout}>
          Logout
        </button>

        <div className="section">
          <div className="section-head">
            <h4>Drivers</h4>
            <button className="btn btn-small" onClick={createDriverQuick}>
              + New
            </button>
          </div>
          <ul className="list">
            {drivers.map((d) => (
              <li
                key={d.id}
                className={`list-item ${selectedDriverId === d.id ? "selected" : ""}`}
                onClick={() => setSelectedDriverId(d.id!)}
              >
                <div className="title">{d.name}</div>
                <div className="sub">{d.email || "—"}</div>
              </li>
            ))}
            {!drivers.length && <li className="muted">No drivers</li>}
          </ul>
        </div>

        <div className="section">
          <div className="section-head">
            <h4>Orders</h4>
            <button className="btn btn-small" onClick={createOrderQuick}>
              + New
            </button>
          </div>
          <ul className="list">
            {orders.map((o) => (
              <li
                key={o.id}
                className={`list-item ${selectedOrderId === o.id ? "selected" : ""}`}
                onClick={() => setSelectedOrderId(o.id!)}
              >
                <div className="title">{o.title}</div>
                <div className="sub">
                  {o.status}
                  {o.assignedDriverId
                    ? ` • ${drivers.find((d) => d.id === o.assignedDriverId)?.name || "driver"}`
                    : " • unassigned"}
                </div>
              </li>
            ))}
            {!orders.length && <li className="muted">No orders</li>}
          </ul>

          <div className="assign-box">
            <button
              className="btn"
              disabled={!selectedDriverId || !selectedOrderId}
              onClick={() => assignOrder(selectedOrderId!, selectedDriverId!)}
            >
              Assign selected order → driver
            </button>
          </div>
        </div>

        <div className="section">
          <div className="section-head">
            <h4>Zones</h4>
            <button
              className="btn btn-small"
              onClick={addZoneFromClipboard}
              title="Copy raw GeoJSON then click"
            >
              Paste GeoJSON
            </button>
          </div>
          <p className="muted">
            Copy a raw GeoJSON Feature/FeatureCollection to your clipboard, then click “Paste
            GeoJSON”.
          </p>
        </div>
      </aside>

      <main className="admin-map-wrap">
        <div id="admin-map" className="admin-map" />
        <div className="hud">
          <div>
            Driver: <b>{selectedDriver?.name || "—"}</b>
          </div>
          <div>
            Order: <b>{selectedOrder?.title || "—"}</b>
          </div>
        </div>
      </main>
    </div>
  );
}

// ---------- helpers ----------
function escapeHtml(s: string) {
  return s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]!)
  );
}
