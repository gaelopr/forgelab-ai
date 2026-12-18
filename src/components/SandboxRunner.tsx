"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { t, type Lang } from "@/lib/i18n";

const HARNESS = `<!doctype html>
<html><body><script>
(function () {
  var send = function (type, text) {
    parent.postMessage({ source: "openlearn-sandbox", type: type, text: text }, "*");
  };
  var fmt = function (value) {
    try {
      if (typeof value === "string") return value;
      if (typeof value === "undefined") return "undefined";
      return JSON.stringify(value);
    } catch (error) {
      return String(value);
    }
  };
  console.log = function () {
    send("log", Array.prototype.map.call(arguments, fmt).join(" "));
  };
  console.info = console.log;
  console.warn = console.log;
  console.error = function () {
    send("error", Array.prototype.map.call(arguments, fmt).join(" "));
  };
  window.onerror = function (message) { send("error", String(message)); };
  window.addEventListener("message", function (event) {
    var data = event.data || {};
    if (data.type === "ping") { send("ready", ""); return; }
    if (data.type !== "run") return;
    try {
      new Function(data.code)();
    } catch (error) {
      send("error", error && error.message ? error.message : String(error));
    }
    send("done", "");
  });
  send("ready", "");
})();
</script></body></html>`;

export function SandboxRunner({
  code,
  language,
  onResult,
  runToken,
  lang,
}: {
  code: string;
  language: "javascript" | "html" | "python";
  onResult?: (output: string) => void;
  runToken: number;
  lang: Lang;
}) {
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const [ready, setReady] = useState(false);
  const [output, setOutput] = useState("");
  const [running, setRunning] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const watchdog = useRef<number | null>(null);
  const outputRef = useRef("");

  const append = useCallback((text: string) => {
    outputRef.current = outputRef.current ? `${outputRef.current}\n${text}` : text;
    setOutput(outputRef.current);
  }, []);

  // Handshake: the frame may load before this component attaches its listener,
  // so keep asking until it answers.
  useEffect(() => {
    if (ready || language !== "javascript") return;
    const ping = window.setInterval(() => {
      frameRef.current?.contentWindow?.postMessage({ type: "ping" }, "*");
    }, 250);
    return () => window.clearInterval(ping);
  }, [ready, language]);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      const data = event.data as { source?: string; type?: string; text?: string };
      if (!data || data.source !== "openlearn-sandbox") return;
      if (data.type === "ready") setReady(true);
      if (data.type === "log") append(data.text ?? "");
      if (data.type === "error") append(`Error: ${data.text ?? ""}`);
      if (data.type === "done") {
        setRunning(false);
        if (watchdog.current) window.clearTimeout(watchdog.current);
        onResult?.(outputRef.current);
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [append, onResult]);

  useEffect(() => {
    if (!runToken || language !== "javascript" || !ready) return;
    outputRef.current = "";
    frameRef.current?.contentWindow?.postMessage({ type: "run", code }, "*");
    const startTimer = window.setTimeout(() => {
      setOutput("");
      setTimedOut(false);
      setRunning(true);
    }, 0);
    if (watchdog.current) window.clearTimeout(watchdog.current);
    watchdog.current = window.setTimeout(() => {
      setRunning(false);
      setTimedOut(true);
      append("Stopped: your code ran for more than 4 seconds. Check for a loop that never ends.");
      onResult?.(outputRef.current);
    }, 4000);
    return () => {
      window.clearTimeout(startTimer);
      if (watchdog.current) window.clearTimeout(watchdog.current);
    };
  }, [runToken, language, ready, code, append, onResult]);

  if (language === "html") {
    return (
      <iframe
        title={t(lang, "workspace.preview")}
        className="sandbox-frame"
        sandbox="allow-scripts"
        srcDoc={code}
      />
    );
  }

  return (
    <div className="stack" style={{ gap: "0.5rem" }}>
      <iframe
        ref={frameRef}
        title={t(lang, "workspace.runner")}
        sandbox="allow-scripts"
        srcDoc={HARNESS}
        style={{ display: "none" }}
      />
      <div className="output" role="status" aria-live="polite" aria-label={t(lang, "workspace.output")} tabIndex={0}>
        {output || (running ? "Running…" : "Press Run to see the output.")}
      </div>
      {timedOut ? (
        <p className="tiny" style={{ color: "var(--danger)" }}>
          The runner stopped your code after 4 seconds.
        </p>
      ) : null}
    </div>
  );
}
