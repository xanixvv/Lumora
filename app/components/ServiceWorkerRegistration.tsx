
"use client";

import { useEffect } from "react";

export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((registration) => {
          console.log("Lumora service worker registered:", registration.scope);
        })
        .catch((error) => {
          console.error("Lumora service worker registration failed:", error);
        });
    }
  }, []);

  return null;
}
