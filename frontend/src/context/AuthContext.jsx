import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../api/client.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("admin_token"));
  const [admin, setAdmin] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function check() {
      if (!token) {
        setAdmin(null);
        setReady(true);
        return;
      }
      try {
        const data = await api("/auth/me", { auth: true });
        if (!cancelled) {
          setAdmin({
            id: data.admin.id,
            username: data.admin.username,
            role: data.admin.adminRole || data.admin.role || "staff",
          });
        }
      } catch {
        if (!cancelled) {
          localStorage.removeItem("admin_token");
          setToken(null);
          setAdmin(null);
        }
      } finally {
        if (!cancelled) setReady(true);
      }
    }
    check();
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function login(username, password) {
    const data = await api("/auth/login", { method: "POST", body: { username, password } });
    localStorage.setItem("admin_token", data.token);
    setToken(data.token);
    setAdmin(data.admin);
  }

  function logout() {
    localStorage.removeItem("admin_token");
    setToken(null);
    setAdmin(null);
  }

  return (
    <AuthContext.Provider value={{ token, admin, ready, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
