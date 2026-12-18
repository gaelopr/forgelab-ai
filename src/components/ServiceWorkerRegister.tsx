"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Registers the service worker and shows an accessible notice when a new
 * version is ready. A page reload is never forced while the learner is typing.
 */
export function ServiceWorkerRegister() {
  const [updateReady, setUpdateReady] = useState(false);
  const waitingRef = useRef<ServiceWorker | null>(null);
  const applyingRef = useRef(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    let cancelled = false;

    const showIfWaiting = (registration: ServiceWorkerRegistration) => {
      if (registration.waiting && navigator.serviceWorker.controller) {
        waitingRef.current = registration.waiting;
        setUpdateReady(true);
      }
    };

    const watch = (registration: ServiceWorkerRegistration) => {
      showIfWaiting(registration);
      registration.addEventListener("updatefound", () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener("statechange", () => {
          if (installing.state === "installed" && navigator.serviceWorker.controller) {
            waitingRef.current = installing;
            setUpdateReady(true);
          }
        });
      });
    };

    const register = () => {
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then((registration) => {
          if (cancelled) return;
          watch(registration);
          registration
            .update()
            .then(() => {
              if (!cancelled) showIfWaiting(registration);
            })
            .catch(() => undefined);
          window.setTimeout(() => {
            if (!cancelled) showIfWaiting(registration);
          }, 700);
        })
        .catch(() => undefined);
    };

    const reloadOnce = () => {
      if (!applyingRef.current) return;
      applyingRef.current = false;
      window.location.reload();
    };
    const onControllerChange = () => reloadOnce();
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });

    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  if (!updateReady) return null;

  return (
    <div className="update-toast" role="status" aria-live="polite">
      <span>A new version of Openlearn is ready.</span>
      <button
        type="button"
        className="btn btn-sm btn-primary"
        onClick={() => {
          applyingRef.current = true;
          const waiting = waitingRef.current;
          if (waiting) {
            waiting.postMessage({ type: "SKIP_WAITING" });
            window.setTimeout(() => {
              if (applyingRef.current) {
                applyingRef.current = false;
                window.location.reload();
              }
            }, 1500);
          } else {
            applyingRef.current = false;
            window.location.reload();
          }
        }}
      >
        Reload to update
      </button>
    </div>
  );
}
