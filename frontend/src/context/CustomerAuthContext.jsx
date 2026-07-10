import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../api/client.js";

const CustomerAuthContext = createContext(null);
const TOKEN_KEY = "customer_token";

export function CustomerAuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setCustomer(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api("/customer/me", { customerAuth: true });
      setCustomer(data.customer);
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      setCustomer(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (email, password) => {
    const data = await api("/customer/login", {
      method: "POST",
      body: { email, password },
    });
    localStorage.setItem(TOKEN_KEY, data.token);
    setCustomer(data.customer);
    return data.customer;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await api("/customer/register", { method: "POST", body: payload });
    localStorage.setItem(TOKEN_KEY, data.token);
    setCustomer(data.customer);
    return data.customer;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setCustomer(null);
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const data = await api("/customer/me", {
      method: "PUT",
      body: payload,
      customerAuth: true,
    });
    setCustomer(data.customer);
    return data.customer;
  }, []);

  return (
    <CustomerAuthContext.Provider
      value={{ customer, loading, login, register, logout, updateProfile, refresh }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) throw new Error("useCustomerAuth must be used inside CustomerAuthProvider");
  return ctx;
}
