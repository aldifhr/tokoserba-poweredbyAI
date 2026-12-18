import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

async function enableMocking() {
  if (import.meta.env.DEV) {
    const { worker } = await import("./mocks/browser");
    await worker.start({ onUnhandledFrame: "bypass", quiet: true });
    return;
  }
  // In production, the /api endpoint is served by serverless functions. Unregister
  // any legacy MSW service worker (from a previous version) so it does not intercept requests.
  if ("serviceWorker" in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      registrations
        .filter((registration) =>
          registration.active?.scriptURL.includes("mockServiceWorker"),
        )
        .map((registration) => registration.unregister()),
    );
  }
}

enableMocking()
  .catch(() => undefined)
  .then(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
