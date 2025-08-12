// src/pages/FoodPage.tsx
import "../styles/food.css";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../lib/firebase";

type Item = { id: string; name: string; price: number; image: string };

// 👇 Put images in /src/assets/food/ with these names or change paths below.
const IMG = {
  chicken65: new URL("../assets/food/chicken65.jpg", import.meta.url).href,
  biryani: new URL("../assets/food/biryani.jpg", import.meta.url).href,
  butterchicken: new URL("../assets/food/butter-chicken.jpg", import.meta.url).href,
  dosa: new URL("../assets/food/dosa.jpg", import.meta.url).href,
  chickenroll: new URL("../assets/food/chicken-roll.jpg", import.meta.url).href,
  tikka: new URL("../assets/food/chicken-tikka.jpg", import.meta.url).href,
};

const FOOD: Item[] = [
  { id: "chicken65",     name: "Chicken 65",     price: 180, image: IMG.chicken65 },
  { id: "biryani",       name: "Biryani",        price: 220, image: IMG.biryani },
  { id: "butterchicken", name: "Butter Chicken", price: 260, image: IMG.butterchicken },
  { id: "dosa",          name: "Dosa",           price: 120, image: IMG.dosa },
  { id: "chickenroll",   name: "Chicken Roll",   price: 150, image: IMG.chickenroll },
  { id: "tikka",         name: "Chicken Tikka",  price: 240, image: IMG.tikka },
];

export default function FoodPage() {
  const navigate = useNavigate();
  const [qty, setQty] = useState<Record<string, number>>({});
  const [placing, setPlacing] = useState(false);

  const inc = (id: string) => setQty((q) => ({ ...q, [id]: (q[id] || 0) + 1 }));
  const dec = (id: string) => setQty((q) => ({ ...q, [id]: Math.max(0, (q[id] || 0) - 1) }));

  const cart = useMemo(
    () =>
      FOOD.filter((i) => (qty[i.id] || 0) > 0).map((i) => ({
        ...i,
        qty: qty[i.id],
        lineTotal: (qty[i.id] || 0) * i.price,
      })),
    [qty]
  );

  const total = useMemo(() => cart.reduce((s, i) => s + i.lineTotal, 0), [cart]);

  const fmt = (v: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(v);

  async function placeOrder() {
    const user = auth.currentUser;
    if (!user) return navigate("/login");
    if (!cart.length) return alert("Add something first 🙂");

    try {
      setPlacing(true);
      await addDoc(collection(db, "orders"), {
        type: "food",
        items: cart.map(({ id, name, price, qty }) => ({ id, name, price, qty })),
        total,
        status: "new",
        userId: user.uid,
        userEmail: user.email ?? "",
        createdAt: serverTimestamp(),
      });
      setQty({});
      alert("Order placed!");
      navigate("/");
    } catch (e) {
      console.error("Failed to place order:", e);
      alert("Sorry, something went wrong placing your order.");
    } finally {
      setPlacing(false);
    }
  }

  return (
    <div className="food-page">
      <header className="food-head">
        <button className="link-btn" onClick={() => navigate("/")}>← Back</button>
        <h1>Food</h1>
        <div />
      </header>

      <div className="food-grid">
        {/* Left: Menu grid */}
        <section className="menu-grid">
          {FOOD.map((item) => {
            const q = qty[item.id] || 0;
            return (
              <article className="menu-card" key={item.id}>
                <div className="menu-imgwrap">
                  <img
                    src={item.image}
                    alt={item.name}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src =
                        "data:image/svg+xml;charset=UTF-8," +
                        encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'>
                          <rect width='100%' height='100%' fill='#2b3443'/>
                          <text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='#9fb3c8' font-size='20'>
                            ${item.name}
                          </text>
                        </svg>`);
                    }}
                  />
                  <div className="menu-badge">{fmt(item.price)}</div>
                </div>

                <div className="menu-body">
                  <h3 className="menu-title">{item.name}</h3>
                  <p className="menu-sub">Freshly prepared • Best seller</p>

                  <div className="menu-actions">
                    <div className="qty">
                      <button onClick={() => dec(item.id)} disabled={q === 0} aria-label="decrease">−</button>
                      <span>{q}</span>
                      <button onClick={() => inc(item.id)} aria-label="increase">+</button>
                    </div>
                    <button className="add-btn" onClick={() => inc(item.id)}>Add</button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {/* Right: Cart */}
        <aside className="food-cart">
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
