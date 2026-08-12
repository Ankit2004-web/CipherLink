import { useEffect, useState } from "react";
import { api } from "@/shared/api/client";
import { ThemeProvider } from "@/app/providers/ThemeProvider.jsx";
import AppRoutes from "@/app/routes/AppRoutes.jsx";

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .me()
      .then((data) => setUser({ username: data.username }))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="boot">
        <div className="boot-card">Loading CipherLink…</div>
      </div>
    );
  }

  return (
    <ThemeProvider>
      <AppRoutes
        user={user}
        onAuth={setUser}
        onLogout={() => setUser(null)}
      />
    </ThemeProvider>
  );
}
