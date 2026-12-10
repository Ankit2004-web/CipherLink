import { useEffect, useMemo, useRef, useState } from "react";
import {
  PREVIEW_PAGES,
  TOKEN_BY_ID,
  TOKEN_SELECTORS,
  findTokenFromTarget,
} from "@/shared/theme/themeCatalog.js";
import { createPreviewSandbox } from "./previewFixtures.js";
import { PreviewSandboxProvider } from "./PreviewSandbox.jsx";
import PreviewFrame from "./PreviewFrame.jsx";
import PreviewAuthApp from "./PreviewAuthApp.jsx";
import PreviewChatApp from "./PreviewChatApp.jsx";

const AUTH_PAGES = new Set(["login", "register", "forgot", "learn"]);

function PreviewScreen({ page }) {
  if (AUTH_PAGES.has(page)) {
    return <PreviewAuthApp page={page} />;
  }
  return <PreviewChatApp key={page} page={page} />;
}

export default function AppLivePreview({
  page,
  onPageChange,
  tokens,
  device,
  previewMode,
  scheme,
  selectMode,
  selectedToken,
  onSelectToken,
}) {
  const stageRef = useRef(null);
  const [tip, setTip] = useState(null);
  const sandbox = useMemo(() => createPreviewSandbox(page, onPageChange), [page, onPageChange]);

  useEffect(() => {
    const root = stageRef.current;
    if (!root) return undefined;
    const prev = root.querySelectorAll(".cl-ai-token-selected");
    prev.forEach((node) => node.classList.remove("cl-ai-token-selected"));
    const match = TOKEN_SELECTORS.find((item) => item.id === selectedToken);
    if (!match) {
      setTip(null);
      return undefined;
    }
    let nodes = [];
    try {
      nodes = [...root.querySelectorAll(match.selector)];
    } catch {
      nodes = [];
    }
    nodes.forEach((node) => node.classList.add("cl-ai-token-selected"));
    const first = nodes[0];
    if (first) {
      const stageBox = root.getBoundingClientRect();
      const box = first.getBoundingClientRect();
      setTip({
        label: TOKEN_BY_ID[selectedToken]?.label || selectedToken,
        top: Math.max(8, box.top - stageBox.top - 22 + root.scrollTop),
        left: Math.max(8, box.left - stageBox.left + root.scrollLeft),
      });
    } else {
      setTip(null);
    }
    return () => {
      nodes.forEach((node) => node.classList.remove("cl-ai-token-selected"));
    };
  }, [selectedToken, page, device, scheme, tokens]);

  return (
    <div className="cl-ai-preview-stack">
      <div className="cl-ai-page-tabs" role="tablist" aria-label="Preview page">
        {PREVIEW_PAGES.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={page === item.id}
            className={`cl-ai-page-tab${page === item.id ? " on" : ""}`}
            onClick={() => onPageChange(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="cl-ai-preview-frame" data-device={device} data-preview-mode={previewMode}>
        <PreviewFrame device={device} scheme={scheme} tokens={tokens}>
          <PreviewSandboxProvider value={sandbox}>
            <div
              ref={stageRef}
              className={`cl-ai-app-preview${selectMode ? " is-selecting" : ""}`}
              data-ai-theme="on"
              data-theme={scheme}
              data-preview-page={page}
              data-selected-token={selectedToken || ""}
              onClickCapture={(e) => {
                if (!selectMode) return;
                const tokenId = findTokenFromTarget(e.target, page);
                e.preventDefault();
                e.stopPropagation();
                if (tokenId) onSelectToken?.(tokenId);
              }}
            >
              <PreviewScreen page={page} />
              {tip ? (
                <span className="cl-ai-preview-tip cl-ai-hotspot-tip" style={{ top: tip.top, left: tip.left }}>
                  {tip.label}
                </span>
              ) : null}
            </div>
          </PreviewSandboxProvider>
        </PreviewFrame>
      </div>
    </div>
  );
}
