"use client";

import { useEffect, useRef } from "react";

/**
 * Ambient visual layer: slow aurora orbs, paper grain, pointer glow and a
 * scroll progress bar. Purely decorative and hidden from assistive tech.
 * Motion is disabled when the user prefers reduced motion.
 */
export function AmbientLayer() {
  const glowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;

    const onMove = (event: PointerEvent) => {
      if (root.dataset.motion === "reduced" || root.dataset.lowdata === "true") return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        root.style.setProperty("--mx", `${event.clientX}px`);
        root.style.setProperty("--my", `${event.clientY}px`);
        if (glowRef.current) glowRef.current.style.opacity = "1";
      });
    };

    const onScroll = () => {
      if (root.dataset.motion === "reduced" || root.dataset.lowdata === "true") return;
      const max = root.scrollHeight - window.innerHeight;
      const value = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      root.style.setProperty("--scroll", value.toFixed(4));
    };

    if (!reduce.matches) {
      window.addEventListener("pointermove", onMove, { passive: true });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div className="ambient" aria-hidden="true">
      <div className="ambient-orb orb-a" />
      <div className="ambient-orb orb-b" />
      <div className="ambient-orb orb-c" />
      <div className="ambient-grid" />
      <div className="ambient-grain" />
      <div ref={glowRef} className="pointer-glow" />
      <div className="scroll-progress" />
    </div>
  );
}
