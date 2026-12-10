import { Component, useEffect, useState } from "react";
import { api } from "@/shared/api/client";
import { ThemeProvider } from "@/app/providers/ThemeProvider.jsx";
import AppRoutes from "@/app/routes/AppRoutes.jsx";

class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("CipherLink display error", error, info);
    try {
      sessionStorage.setItem(
        "cl-last-error",
        `${error?.message || error}\n${error?.stack || ""}\n${info?.componentStack || ""}`
      );
    } catch {
      /* ignore */
    }
  }

  render() {
    if (this.state.error) {
      const detail = this.state.error?.message || String(this.state.error);
      return (
        <div className="boot">
          <div className="boot-card boot-error">
            <p>CipherLink hit a display error.</p>
            <p className="boot-error-detail">{detail}</p>
            <button type="button" className="btn primary" onClick={() => window.location.reload()}>
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 12000);
    api
      .me({ signal: ac.signal })
      .then((data) => setUser({ username: String(data.username || "") }))
      .catch(() => setUser(null))
      .finally(() => {
        clearTimeout(timer);
        setLoading(false);
      });
    return () => {
      clearTimeout(timer);
      ac.abort();
    };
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
      <RouteErrorBoundary>
        <AppRoutes
          user={user}
          onAuth={setUser}
          onLogout={() => setUser(null)}
        />
      </RouteErrorBoundary>
    </ThemeProvider>
  );
}
