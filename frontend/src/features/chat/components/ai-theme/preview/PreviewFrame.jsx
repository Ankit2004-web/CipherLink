import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "@/app/providers/ThemeProvider.jsx";

/** CSS-pixel viewports so production media queries run as they do in a real browser. */
export const PREVIEW_VIEWPORTS = {
  desktop: { width: 1280, height: 800 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 390, height: 844 },
};

function copyStyles(fromDoc, toDoc) {
  fromDoc.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
    toDoc.head.appendChild(node.cloneNode(true));
  });
  let base = toDoc.querySelector("base");
  if (!base) {
    base = toDoc.createElement("base");
    toDoc.head.appendChild(base);
  }
  const assetBase = import.meta.env.BASE_URL || "/static/react/";
  base.href = assetBase.startsWith("http")
    ? assetBase
    : `${window.location.origin}${assetBase.startsWith("/") ? assetBase : `/${assetBase}`}`;
}

function ensureViewport(doc) {
  if (doc.querySelector('meta[name="viewport"]')) return;
  const meta = doc.createElement("meta");
  meta.setAttribute("name", "viewport");
  meta.setAttribute("content", "width=device-width, initial-scale=1");
  doc.head.appendChild(meta);
}

export default function PreviewFrame({ device = "desktop", scheme = "dark", tokens, children }) {
  const hostRef = useRef(null);
  const iframeRef = useRef(null);
  const reactRootRef = useRef(null);
  const [mount, setMount] = useState(null);
  const [scale, setScale] = useState(1);
  const spec = PREVIEW_VIEWPORTS[device] || PREVIEW_VIEWPORTS.desktop;

  const boot = useCallback(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    ensureViewport(doc);
    doc.documentElement.lang = "en";
    doc.documentElement.style.height = "100%";
    doc.documentElement.style.overflow = "hidden";
    if (doc.body) {
      doc.body.style.margin = "0";
      doc.body.style.height = "100%";
      doc.body.style.overflow = "hidden";
    }
    let node = doc.getElementById("cl-ai-preview-root");
    if (!node && doc.body) {
      copyStyles(document, doc);
      node = doc.createElement("div");
      node.id = "cl-ai-preview-root";
      node.style.minHeight = "100%";
      node.style.height = "100%";
      node.style.overflow = "hidden";
      doc.body.appendChild(node);
      reactRootRef.current?.unmount();
      reactRootRef.current = createRoot(node);
      setMount(node);
    }
  }, []);

  useEffect(() => {
    boot();
  }, [boot, device]);

  useEffect(() => {
    if (!reactRootRef.current || !mount) return undefined;
    reactRootRef.current.render(
      <ThemeProvider isolated forcedScheme={scheme === "light" ? "light" : "dark"}>
        {children}
      </ThemeProvider>
    );
    return undefined;
  }, [children, mount, scheme]);

  useEffect(() => {
    return () => {
      reactRootRef.current?.unmount();
      reactRootRef.current = null;
    };
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    function measure() {
      const available = host.clientWidth || spec.width;
      const next = Math.min(1, available / spec.width);
      setScale(Number.isFinite(next) && next > 0 ? next : 1);
    }
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    return () => ro.disconnect();
  }, [spec.width, device]);

  useEffect(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    const root = doc.documentElement;
    const mountNode = doc.getElementById("cl-ai-preview-root");
    root.setAttribute("data-ai-theme", "on");
    root.setAttribute("data-theme", scheme === "light" ? "light" : "dark");
    root.setAttribute("data-theme-preference", "ai");
    root.style.colorScheme = scheme === "light" ? "light" : "dark";
    Object.entries(tokens || {}).forEach(([key, value]) => {
      if (value != null) {
        root.style.setProperty(key, String(value));
        mountNode?.style.setProperty(key, String(value));
      }
    });
  }, [tokens, scheme, mount]);

  return (
    <div
      ref={hostRef}
      className="cl-ai-preview-viewport"
      data-device={device}
      style={{ height: Math.round(spec.height * scale) }}
    >
      <iframe
        ref={iframeRef}
        title="CipherLink live preview"
        className="cl-ai-preview-iframe"
        onLoad={boot}
        width={spec.width}
        height={spec.height}
        style={{
          width: spec.width,
          height: spec.height,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      />
    </div>
  );
}
