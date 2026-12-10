import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import LoginPage from "@/features/auth/pages/LoginPage.jsx";
import RegisterPage from "@/features/auth/pages/RegisterPage.jsx";
import ForgotPasswordPage from "@/features/auth/pages/ForgotPasswordPage.jsx";
import ChatPage from "@/features/chat/pages/ChatPage.jsx";
import TechniquePage from "@/features/learn/pages/TechniquePage.jsx";
import { chatPathWithContact, loginPathWithContact } from "@/shared/lib/contactLink";

export default function AppRoutes({ user, onAuth, onLogout }) {
  const { search } = useLocation();
  const chatTo = chatPathWithContact(search);
  const loginTo = loginPathWithContact(search);

  return (
    <Routes>
      <Route
        path="/"
        element={user ? <Navigate to={chatTo} replace /> : <Navigate to={loginTo} replace />}
      />
      <Route
        path="/login"
        element={user ? <Navigate to={chatTo} replace /> : <LoginPage onAuth={onAuth} />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to={chatTo} replace /> : <RegisterPage onAuth={onAuth} />}
      />
      <Route
        path="/forgot-password"
        element={user ? <Navigate to="/chat" replace /> : <ForgotPasswordPage />}
      />
      <Route path="/learn/:slug" element={<TechniquePage />} />
      <Route
        path="/chat"
        element={
          user ? (
            <ChatPage user={user} onLogout={onLogout} />
          ) : (
            <Navigate to={loginTo} replace />
          )
        }
      />
      <Route path="*" element={<Navigate to={{ pathname: "/", search }} replace />} />
    </Routes>
  );
}
