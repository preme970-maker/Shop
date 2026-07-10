import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function ProtectedRoute({ children }) {
  const { admin, ready } = useAuth();
  const location = useLocation();
  if (!ready) {
    return <div className="p-8 text-center text-sm text-neutral-500">Loading…</div>;
  }
  if (!admin) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}
