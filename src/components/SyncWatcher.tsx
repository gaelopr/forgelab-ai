"use client";

import { useEffect } from "react";
import { pendingCount, syncLocalDrafts, syncOutbox } from "@/lib/offline";

/**
 * Syncs pending work when the browser regains a connection, when the tab
 * becomes visible or when the periodic check is due. Failures keep the outbox
 * and use backoff inside syncOutbox.
 */
export function SyncWatcher() {
  useEffect(() => {
    let stopped = false;
    let timer: number | null = null;

    const run = async () => {
      if (stopped || !navigator.onLine) return;
      try {
        const pending = await pendingCount();
        if (pending > 0) await syncOutbox();
        await syncLocalDrafts();
      } catch {
        // The outbox keeps unsent work for the next attempt.
      }
    };
    const schedule = (delay: number) => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = null;
        void run();
      }, delay);
    };

    const onOnline = () => schedule(600);
    const onOutbox = () => schedule(1200);
    const onVisibility = () => {
      if (document.visibilityState === "visible") schedule(1000);
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("openlearn:outbox", onOutbox);
    document.addEventListener("visibilitychange", onVisibility);
    schedule(2500);
    const interval = window.setInterval(() => {
      if (navigator.onLine) void run();
    }, 60000);

    return () => {
      stopped = true;
      if (timer !== null) window.clearTimeout(timer);
      window.clearInterval(interval);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("openlearn:outbox", onOutbox);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return null;
}
