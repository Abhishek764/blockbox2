import { useEffect, useReducer } from "react";

// Chrome fires beforeinstallprompt once, early. Listen at import time and
// keep the event so the Install button can show the browser's own dialog.
let deferred = null;
let installed = false;
const subs = new Set();
const notify = () => subs.forEach((fn) => fn());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installed = true;
    notify();
  });
}

export function registerServiceWorker() {
  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${process.env.PUBLIC_URL}/sw.js`).catch(() => {});
  });
}

export function useInstallPrompt() {
  const [, rerender] = useReducer((x) => x + 1, 0);
  useEffect(() => {
    subs.add(rerender);
    return () => subs.delete(rerender);
  }, []);
  return {
    canInstall: !!deferred && !installed,
    install: async () => {
      if (!deferred) return;
      const prompt = deferred;
      deferred = null;
      prompt.prompt();
      await prompt.userChoice.catch(() => null);
      notify();
    },
  };
}
