import { Navigate, Route, Routes } from "react-router-dom";
import LoginPage from "@/features/auth/pages/LoginPage.jsx";
import RegisterPage from "@/features/auth/pages/RegisterPage.jsx";
import ForgotPasswordPage from "@/features/auth/pages/ForgotPasswordPage.jsx";
import ChatPage from "@/features/chat/pages/ChatPage.jsx";
import TechniquePage from "@/features/learn/pages/TechniquePage.jsx";

export default function AppRoutes({ user, onAuth, onLogout }) {
  return (
    <Routes>
      <Route
        path="/"
        element={user ? <Navigate to="/chat" replace /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/login"
        element={user ? <Navigate to="/chat" replace /> : <LoginPage onAuth={onAuth} />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to="/chat" replace /> : <RegisterPage onAuth={onAuth} />}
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
            <Navigate to="/login" replace />
          )
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
