import { createContext, useContext } from "react";

const PreviewSandboxContext = createContext(null);

export function PreviewSandboxProvider({ value, children }) {
  return <PreviewSandboxContext.Provider value={value}>{children}</PreviewSandboxContext.Provider>;
}

export function usePreviewSandbox() {
  return useContext(PreviewSandboxContext);
}
