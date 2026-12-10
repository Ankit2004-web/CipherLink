import { useEffect } from "react";
import { MemoryRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import LoginPage from "@/features/auth/pages/LoginPage.jsx";
import RegisterPage from "@/features/auth/pages/RegisterPage.jsx";
import ForgotPasswordPage from "@/features/auth/pages/ForgotPasswordPage.jsx";
import TechniquePage from "@/features/learn/pages/TechniquePage.jsx";
import { usePreviewSandbox } from "./PreviewSandbox.jsx";

const PATH_FOR_PAGE = {
  login: "/login",
  register: "/register",
  forgot: "/forgot-password",
  learn: "/learn/aes-256-gcm",
};

function pageFromPath(pathname) {
  if (pathname.startsWith("/register")) return "register";
  if (pathname.startsWith("/forgot-password")) return "forgot";
  if (pathname.startsWith("/learn")) return "learn";
  if (pathname.startsWith("/chat")) return "chat";
  return "login";
}

function PreviewAuthRoutes() {
  const location = useLocation();
  const sandbox = usePreviewSandbox();

  useEffect(() => {
    const next = pageFromPath(location.pathname);
    if (next && next !== sandbox?.page) sandbox?.onNavigate?.(next);
  }, [location.pathname, sandbox]);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage onAuth={() => {}} />} />
      <Route path="/register" element={<RegisterPage onAuth={() => {}} />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/learn/:slug" element={<TechniquePage />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function PreviewAuthApp({ page = "login" }) {
  const path = PATH_FOR_PAGE[page] || "/login";
  return (
    <MemoryRouter key={path} initialEntries={[path]}>
      <PreviewAuthRoutes />
    </MemoryRouter>
  );
}
