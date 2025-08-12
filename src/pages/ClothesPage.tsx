// src/pages/ClothesPage.tsx
import "../styles/clothes.css";
import React, { useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../lib/firebase";

// Images
import tshirtImg from "../assets/clothes/tshirt.jpg";
import shirtImg from "../assets/clothes/shirt.jpg";
import jeansImg from "../assets/clothes/jeans.jpg";
import trouserImg from "../assets/clothes/trouser.jpg";
import kurtaImg from "../assets/clothes/kurta.jpg";
import dressImg from "../assets/clothes/dress.jpg";
import jacketImg from "../assets/clothes/jacket.jpg";
import blazerImg from "../assets/clothes/blazer.jpg";
import sweatshirtImg from "../assets/clothes/sweatshirt.jpg";
import socksImg from "../assets/clothes/socks.jpg";
import shoesImg from "../assets/clothes/shoes.jpg";
import capImg from "../assets/clothes/cap.jpg";

type Item = { id: string; name: string; price: number; image: string };

const CLOTHES: Item[] = [
  { id: "tshirt", name: "T-Shirt", price: 399, image: tshirtImg },
  { id: "shirt", name: "Shirt", price: 699, image: shirtImg },
  { id: "jeans", name: "Jeans", price: 1299, image: jeansImg },
  { id: "trouser", name: "Trouser", price: 1099, image: trouserImg },
  { id: "kurta", name: "Kurta", price: 999, image: kurtaImg },
  { id: "dress", name: "Dress", price: 1499, image: dressImg },
  { id: "jacket", name: "Jacket", price: 1999, image: jacketImg },
  { id: "blazer", name: "Blazer", price: 2499, image: blazerImg },
  { id: "sweatshirt", name: "Sweatshirt", price: 1199, image: sweatshirtImg },
  { id: "socks", name: "Socks (pair)", price: 149, image: socksImg },
  { id: "shoes", name: "Shoes", price: 2499, image: shoesImg },
  { id: "cap", name: "Cap", price: 299, image: capImg },
];

export default function ClothesPage() {
  const navigate = useNavigate();
  const [qty, setQty] = useState<Record<string, number>>({});
  const [placing, setPlacing] = useState(false);

  // Stable callbacks so children don't re-render just because props functions changed
  const handleInc = useCallback((id: string) => {
    setQty((q) => ({ ...q, [id]: (q[id] || 0) + 1 }));
  }, []);

  const handleDec = useCallback((id: string) => {
    setQty((q) => {
      const next = Math.max(0, (q[id] || 0) - 1);
      if (!next) {
        // Optional: delete zero entries to keep object small
        const { [id]: _, ...rest } = q;
        return rest;
      }
      return { ...q, [id]: next };
    });
  }, []);

  const rupee = useMemo(
    () => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }),
    []
  );
  const fmt = useCallback((v: number) => rupee.format(v), [rupee]);

  const cart = useMemo(
    () =>
      CLOTHES.filter((i) => (qty[i.id] || 0) > 0).map((i) => ({
        id: i.id,
        name: i.name,
        price: i.price,
        qty: qty[i.id],
        lineTotal: (qty[i.id] || 0) * i.price,
      })),
    [qty]
  );

  const total = useMemo(() => cart.reduce((s, i) => s + i.lineTotal, 0), [cart]);

 async function placeOrder() {
  const user = auth.currentUser;
  if (!user) {
    alert("You must be logged in to place an order.");
    navigate("/login");
    return;
  }
  if (!cart.length) {
    alert("Add something first 🙂");
    return;
  }

  try {
    setPlacing(true);
    console.log("[order] items:", cart, "total:", total, "user:", user.uid);

    const ref = await addDoc(collection(db, "orders"), {
      type: "clothes",
      items: cart.map(({ id, name, price, qty }) => ({ id, name, price, qty })),
      total,
      status: "new",
      userId: user.uid,
      userEmail: user.email ?? "",
      createdAt: serverTimestamp(),
    });

    console.log("[order] created doc id:", ref.id);
    setQty({});
    alert("Shopping order placed!");
    navigate("/");
  } catch (e: any) {
    console.error("[order] failed:", e);
    alert(`Failed: ${e?.code || e?.name || "error"} — ${e?.message || e}`);
  } finally {
    setPlacing(false);
  }
}


  return (
    <div className="clothes-page">
      <header className="clothes-head">
        <button className="link-btn" onClick={() => navigate("/")}>← Back</button>
        <h1>Clothes</h1>
        <div />
      </header>

      <div className="clothes-grid">
        <section className="clothes-list">
          {CLOTHES.map((item) => (
            <ClothesCard
              key={item.id}
              item={item}
              q={qty[item.id] || 0}
              onInc={handleInc}
              onDec={handleDec}
              fmt={fmt}
            />
          ))}
        </section>

        <aside className="clothes-cart">
          <h3>My Cart</h3>
          {!cart.length && <div className="muted">Cart is empty.</div>}
          {!!cart.length && (
            <ul className="cart-list">
              {cart.map((row) => (
                <li key={row.id} className="cart-row">
                  <div>
                    <div className="cr-name">{row.name}</div>
                    <div className="cr-sub">{fmt(row.price)} × {row.qty}</div>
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

/* ---------- Child (memoized) ---------- */

type CardProps = {
  item: Item;
  q: number;
  onInc: (id: string) => void;
  onDec: (id: string) => void;
  fmt: (v: number) => string;
};

const ClothesCard = React.memo(function ClothesCard({ item, q, onInc, onDec, fmt }: CardProps) {
  return (
    <div className="clothes-item">
      <img
        src={item.image}
        alt={item.name}
        className="clothes-img"
        loading="lazy"
        decoding="async"
        width={400}
        height={300}
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).src =
            "data:image/svg+xml;charset=UTF-8," +
            encodeURIComponent(
              `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'>
                 <rect width='100%' height='100%' fill='#2b3443'/>
                 <text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='#9fb3c8' font-size='18'>
                   ${item.name}
                 </text>
               </svg>`
            );
        }}
      />
      <div className="ci-meta">
        <div className="ci-name">{item.name}</div>
        <div className="ci-price">{fmt(item.price)}</div>
      </div>
      <div className="ci-qty">
        <button onClick={() => onDec(item.id)} disabled={q === 0}>−</button>
        <span>{q}</span>
        <button onClick={() => onInc(item.id)}>+</button>
      </div>
    </div>
  );
});
