import { lazy, Suspense } from "react";
import { MemoryRouter } from "react-router-dom";
import { PREVIEW_USER } from "./previewFixtures.js";

const ChatPage = lazy(() => import("@/features/chat/pages/ChatPage.jsx"));

export default function PreviewChatApp({ page = "chat" }) {
  return (
    <MemoryRouter initialEntries={["/chat"]}>
      <Suspense fallback={<div className="cl-chat" />}>
        <ChatPage key={page} user={PREVIEW_USER} onLogout={() => {}} />
      </Suspense>
    </MemoryRouter>
  );
}
