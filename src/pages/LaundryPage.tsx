// src/pages/LaundryPage.tsx
import "../styles/laundry.css";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../lib/firebase";

type Unit = "kg" | "piece";

type Item =
  | {
      id: string;
      name: string;
      unit: "kg";
      perKg: number;   // ₹ per kg
      minKg: number;   // minimum billed kg
      icon: string;
    }
  | {
      id: string;
      name: string;
      unit: "piece";
      price: number;   // ₹ per piece
      icon: string;
    };

// ✅ Updated catalog with per-kg rules + icons
const LAUNDRY: Item[] = [
  { id: "washfold",    name: "Wash & Fold",  unit: "kg",    perKg: 65,  minKg: 3, icon: "🧺" },
  { id: "washiron",    name: "Wash & Iron",  unit: "kg",    perKg: 80,  minKg: 3, icon: "🧼" },
  { id: "heavywash",   name: "Heavy Wash",   unit: "kg",    perKg: 100, minKg: 4, icon: "💧" },

  { id: "shoecleaning", name: "Shoe Cleaning", unit: "piece", price: 300, icon: "👟" },
  { id: "kurta",        name: "Kurta",         unit: "piece", price: 150, icon: "👘" },
  { id: "tshirtshirt",  name: "T-shirt / Shirt",unit: "piece", price: 120, icon: "👕" },
  { id: "pant",         name: "Pant",          unit: "piece", price: 180, icon: "👖" },
  { id: "jacket",       name: "Jacket",        unit: "piece", price: 400, icon: "🧥" },
  { id: "trouser",      name: "Trouser",       unit: "piece", price: 200, icon: "👔" },
  { id: "blazer",       name: "Blazer",        unit: "piece", price: 450, icon: "🧥" },
  { id: "sweatshirt",   name: "Sweatshirt",    unit: "piece", price: 220, icon: "🧶" },
];

export default function LaundryPage() {
  const navigate = useNavigate();

  // qty map: for kg items we store kilograms (can be decimal); for piece items we store count
  const [qty, setQty] = useState<Record<string, number>>({});
  const [placing, setPlacing] = useState(false);

  // step is 0.5 kg for per-kg items, and 1 for per-piece
  const stepOf = (it: Item) => (it.unit === "kg" ? 0.5 : 1);

  const inc = (id: string, it: Item) =>
    setQty((q) => ({ ...q, [id]: +( (q[id] ?? 0) + stepOf(it) ).toFixed(1) }));

  const dec = (id: string, it: Item) =>
    setQty((q) => ({ ...q, [id]: Math.max(0, +((q[id] ?? 0) - stepOf(it)).toFixed(1)) }));

  // Build cart rows with billed quantities (apply minimum kg where needed)
  const cart = useMemo(() => {
    return LAUNDRY
      .filter((it) => (qty[it.id] ?? 0) > 0)
      .map((it) => {
        const rawQty = qty[it.id] ?? 0;
        if (it.unit === "kg") {
          const billedKg = Math.max(it.minKg, rawQty);
          const lineTotal = billedKg * it.perKg;
          return {
            id: it.id,
            name: it.name,
            unit: it.unit as Unit,
            icon: it.icon,
            qty: rawQty,           // what user chose
            billedQty: billedKg,   // what we bill
            perKg: it.perKg,
            minKg: it.minKg,
            price: it.perKg,       // for uniformity
            lineTotal,
          };
        } else {
          const lineTotal = rawQty * it.price;
          return {
            id: it.id,
            name: it.name,
            unit: it.unit as Unit,
            icon: it.icon,
            qty: rawQty,
            billedQty: rawQty,
            price: it.price,
            lineTotal,
          };
        }
      });
  }, [qty]);

  const total = useMemo(() => cart.reduce((s, r) => s + r.lineTotal, 0), [cart]);

  const fmt = (v: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(v);

  async function placeOrder() {
    const user = auth.currentUser;
    if (!user) return navigate("/login");
    if (!cart.length) return alert("Add something first 🙂");

    try {
      setPlacing(true);
      await addDoc(collection(db, "orders"), {
        type: "laundry",
        items: cart.map((r) => ({
          id: r.id,
          name: r.name,
          unit: r.unit,
          qty: r.qty,
          billedQty: r.billedQty,
          price: r.price,
          perKg: r.unit === "kg" ? r.perKg : undefined,
          minKg: r.unit === "kg" ? r.minKg : undefined,
          lineTotal: r.lineTotal,
        })),
        total,
        status: "new",
        userId: user.uid,
        userEmail: user.email ?? "",
        createdAt: serverTimestamp(),
      });
      setQty({});
      alert("Laundry order placed!");
      navigate("/");
    } catch (e) {
      console.error(e);
      alert("Something went wrong placing your laundry order.");
    } finally {
      setPlacing(false);
    }
  }

  return (
    <div className="food-page">
      <header className="food-head">
        <button className="link-btn" onClick={() => navigate("/")}>← Back</button>
        <h1>Laundry</h1>
        <div />
      </header>

      <div className="food-grid">
        <section className="food-list">
          {LAUNDRY.map((it) => {
            const q = qty[it.id] ?? 0;
            const isKg = it.unit === "kg";
            return (
              <div className="food-item" key={it.id}>
                <div className="fi-meta">
                  <div className="fi-name">
                    <span className="fi-icon" aria-hidden>{it.icon}</span> {it.name}
                  </div>

                  {isKg ? (
                    <div className="fi-price">
                      {fmt(it.perKg)}/kg • <b>min {it.minKg} kg billed</b>
                    </div>
                  ) : (
                    <div className="fi-price">{it.price ? fmt(it.price) + " / piece" : "Custom Price"}</div>
                  )}
                </div>

                <div className="fi-qty">
                  <button onClick={() => dec(it.id, it)} disabled={q <= 0}>−</button>
                  <span>
                    {isKg ? `${q.toFixed(1)} kg` : q}
                  </span>
                  <button onClick={() => inc(it.id, it)}>+</button>
                </div>
              </div>
            );
          })}
        </section>

        <aside className="food-cart">
          <h3>My Cart</h3>
          {!cart.length && <div className="muted">Cart is empty.</div>}
          {!!cart.length && (
            <ul className="cart-list">
              {cart.map((row) => (
                <li key={row.id} className="cart-row">
                  <div>
                    <div className="cr-name">
                      <span style={{marginRight: 6}}>{row.icon}</span>
                      {row.name}
                    </div>

                    {row.unit === "kg" ? (
                      <div className="cr-sub">
                        {fmt(row.perKg!)} / kg × {row.qty.toFixed(1)} kg
                        {row.billedQty > row.qty ? (
                          <em> (billed {row.billedQty.toFixed(1)} kg min)</em>
                        ) : null}
                      </div>
                    ) : (
                      <div className="cr-sub">
                        {fmt(row.price)} × {row.qty}
                      </div>
                    )}
                  </div>
                  <div className="cr-total">{fmt(row.lineTotal)}</div>
                </li>
              ))}
            </ul>
          )}

          <div className="cart-foot">
            <div className="cf-line">
              <span>Total</span>
              <b>{fmt(total)}</b>
            </div>
            <button className="btn-primary" onClick={placeOrder} disabled={!cart.length || placing}>
              {placing ? "Placing..." : "Place Order"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
