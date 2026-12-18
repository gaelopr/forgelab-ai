"use client";

import { useEffect } from "react";

/**
 * Applies saved reading and accessibility preferences to <html> as soon as a
 * signed-in page loads. SettingsForm also applies them instantly while editing.
 */
export function PreferenceSync({
  fontScale,
  dyslexia,
  highContrast,
  reduceMotion,
  readingMode,
  readingWidth,
  lowBandwidth,
  lang,
}: {
  fontScale: string;
  dyslexia: boolean;
  highContrast: boolean;
  reduceMotion: boolean;
  readingMode: string;
  readingWidth: string;
  lowBandwidth: boolean;
  lang: string;
}) {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.font = fontScale;
    root.dataset.dyslexia = dyslexia ? "true" : "false";
    root.dataset.contrast = highContrast ? "high" : "normal";
    root.dataset.motion = reduceMotion ? "reduced" : "normal";
    root.dataset.reading = readingMode;
    root.dataset.readingWidth = readingWidth;
    root.dataset.lowdata = lowBandwidth ? "true" : "false";
    root.lang = lang === "es" ? "es" : "en";
  }, [fontScale, dyslexia, highContrast, reduceMotion, readingMode, readingWidth, lowBandwidth, lang]);

  return null;
}
