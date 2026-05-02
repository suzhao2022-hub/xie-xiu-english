import { useState, useEffect } from "react";
import { AdminLogin } from "./AdminLogin";
import { AdminLayout } from "./AdminLayout";
import { api } from "@/src/lib/api";

export function AdminApp() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("admin_token"));
  const [valid, setValid] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!token) { setChecking(false); return; }
    api.getMe()
      .then(() => setValid(true))
      .catch(() => {
        localStorage.removeItem("admin_token");
        setToken(null);
      })
      .finally(() => setChecking(false));
  }, [token]);

  if (checking) {
    return <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground">验证中...</div>;
  }

  if (!token || !valid) {
    return <AdminLogin onLogin={(t) => { setToken(t); setValid(true); }} />;
  }

  return <AdminLayout onLogout={() => { localStorage.removeItem("admin_token"); setToken(null); setValid(false); }} />;
}
