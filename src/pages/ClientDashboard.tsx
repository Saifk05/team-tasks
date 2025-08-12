import "../styles/client.css";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { signOut } from "firebase/auth";
import { auth } from "../lib/firebase";

type Props = { email?: string; role?: "admin" | "member" };
type Card = { name: string; desc: string; icon: string; route: string };

export default function ClientDashboard({ email = "", role = "member" }: Props) {
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const services: Card[] = [
    { name: "Food", desc: "Quick bites & mains", icon: "🍽️", route: "/service/food" },
    { name: "Laundry", desc: "Fresh & crisp", icon: "🧺", route: "/service/laundry" },
    { name: "Clothes", desc: "Shop apparel", icon: "👕", route: "/service/clothes" },
    { name: "Track Order", desc: "Live ETA & driver", icon: "📦", route: "/tracking" },
    { name: "Settings", desc: "Profile & preferences", icon: "⚙️", route: "/settings" },
  ];

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await signOut(auth); // just sign out — route guards will redirect to /login
    } catch (e) {
      console.error("Logout failed:", e);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="client-dashboard">
      <div className="dashboard-header">
        <h1>Welcome {email?.split("@")[0] || "there"} 👋</h1>
        <button className="logout-btn" onClick={handleLogout} disabled={loggingOut}>
          {loggingOut ? "Logging out…" : "🚪 Logout"}
        </button>
      </div>

      <p>Pick a service to start your order.</p>

      <div className="card-grid">
        {services.map((s) => (
          <button
            key={s.route}
            className="service-card"
            onClick={() => navigate(s.route)}
            aria-label={s.name}
          >
            <span className="icon">{s.icon}</span>
            <h3>{s.name}</h3>
            <p>{s.desc}</p>
          </button>
        ))}
      </div>

      <footer className="dashboard-footer">
        <p>© {new Date().getFullYear()} Saifali’s Project 🚀</p>
        <p>Built with ❤️ using React & Firebase</p>
      </footer>
    </div>
  );
}
