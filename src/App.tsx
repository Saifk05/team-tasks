import { useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { Routes, Route, Navigate } from "react-router-dom";

import { auth } from "./lib/firebase";
import { fetchUserRole } from "./lib/userRole";

import Login from "./pages/Login";
import ClientDashboard from "./pages/ClientDashboard";
import AdminPage from "./admin/AdminPage";

// Service pages
import FoodPage from "./pages/FoodPage";
import LaundryPage from "./pages/LaundryPage";
import ClothesPage from "./pages/ClothesPage";
import SettingsPage from "./pages/SettingsPage";
import TrackingPage from "./pages/TrackingPage";

type Role = "admin" | "member";

/** Isolated gate so TS doesn't union-infer on Route.element ternaries */
function LoginGate({ user, role }: { user: User | null; role: Role }) {
  return user ? <Navigate to={role === "admin" ? "/admin" : "/"} replace /> : <Login />;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role>("member");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const r = await fetchUserRole(u.uid);
          setRole(r);
        } catch {
          setRole("member");
        }
      } else {
        setRole("member");
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  function AdminRoute({ children }: { children: ReactNode }) {
    if (!user) return <Navigate to="/login" replace />;
    if (role !== "admin") return <Navigate to="/" replace />;
    return <>{children}</>;
  }

  function AuthedRoute({ children }: { children: ReactNode }) {
    if (!user) return <Navigate to="/login" replace />;
    if (role === "admin") return <Navigate to="/admin" replace />;
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="center-screen">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <Routes>
      {/* Auth */}
      <Route path="/login" element={<LoginGate user={user} role={role} />} />

      {/* Admin */}
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminPage />
          </AdminRoute>
        }
      />

      {/* Member dashboard */}
      <Route
        path="/"
        element={
          <AuthedRoute>
            <ClientDashboard email={user?.email ?? ""} role={role} />
          </AuthedRoute>
        }
      />

      {/* Services */}
      <Route
        path="/service/food"
        element={
          <AuthedRoute>
            <FoodPage />
          </AuthedRoute>
        }
      />
      <Route
        path="/service/laundry"
        element={
          <AuthedRoute>
            <LaundryPage />
          </AuthedRoute>
        }
      />
      <Route
        path="/service/clothes"
        element={
          <AuthedRoute>
            <ClothesPage />
          </AuthedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <AuthedRoute>
            <SettingsPage />
          </AuthedRoute>
        }
      />

      {/* Tracking */}
      <Route
        path="/tracking"
        element={
          <AuthedRoute>
            <TrackingPage />
          </AuthedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to={user ? "/" : "/login"} replace />} />
    </Routes>
  );
}
