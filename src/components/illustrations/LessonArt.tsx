/**
 * Lesson illustrations: one small scene for each lesson step, plus feedback
 * and celebration art. Same flat shape language as the world scenes:
 * warm paper fills, deep forest outlines, one bright accent.
 * Decorative only — hidden from assistive tech.
 */

export type LessonStepArtId =
  | "problem"
  | "understand"
  | "action"
  | "build"
  | "feedback"
  | "reflect"
  | "complete";

const base = {
  className: "lesson-art-svg",
  "aria-hidden": true,
  focusable: "false" as const,
  viewBox: "0 0 200 130",
};

export function StepArt({ step, className = "" }: { step: LessonStepArtId; className?: string }) {
  if (step === "problem") {
    return (
      <svg {...base} className={`lesson-art-svg ${className}`}>
        <rect width="200" height="130" rx="16" fill="#fff3d6" />
        <circle cx="164" cy="30" r="18" fill="#ffd66e" />
        <path d="M0 104c36-14 70-8 104-14 34-6 62 2 96 6v34H0Z" fill="#bce8c9" />
        {/* signpost with question */}
        <path d="M56 108V44" stroke="#1c4a3a" strokeWidth="6" strokeLinecap="round" />
        <rect x="30" y="34" width="86" height="38" rx="12" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="4" />
        <path d="M62 60c0-9 14-10 14-2 0 5-7 4-7 10" stroke="#ff927f" strokeWidth="4.5" strokeLinecap="round" fill="none" />
        <circle cx="69" cy="73" r="2.6" fill="#ff927f" />
        {/* little explorer path */}
        <path d="M128 108c10-14 22-20 34-20" stroke="#2f8b62" strokeWidth="4" strokeDasharray="2 8" strokeLinecap="round" fill="none" />
        <circle cx="118" cy="92" r="12" fill="#bda8ee" />
        <circle cx="114" cy="89" r="2.4" fill="#1c4a3a" />
        <circle cx="122" cy="89" r="2.4" fill="#1c4a3a" />
      </svg>
    );
  }

  if (step === "understand") {
    return (
      <svg {...base} className={`lesson-art-svg ${className}`}>
        <rect width="200" height="130" rx="16" fill="#e4f4e6" />
        {/* open book */}
        <path d="M28 92c24-14 44-14 72-6 28-8 48-8 72 6v18c-24-12-44-12-72-4-28-8-48-8-72 4Z" fill="#2f8b62" />
        <path d="M36 36c22-8 42-8 64 2 22-10 42-10 64-2v54c-22-10-42-10-64 0-22-10-42-10-64 0Z" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="4" strokeLinejoin="round" />
        <path d="M100 38v52" stroke="#1c4a3a" strokeWidth="3.5" />
        <path d="M50 54h34M50 66h28M116 54h34M116 66h28" stroke="#a9b3ab" strokeWidth="4" strokeLinecap="round" />
        {/* lightbulb idea */}
        <circle cx="160" cy="28" r="13" fill="#ffd66e" stroke="#1c4a3a" strokeWidth="3.5" />
        <path d="M155 42h10" stroke="#1c4a3a" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M160 20v10M153 27h14" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" opacity="0.8" />
        <circle cx="36" cy="26" r="7" fill="#75bceb" />
      </svg>
    );
  }

  if (step === "action") {
    return (
      <svg {...base} className={`lesson-art-svg ${className}`}>
        <rect width="200" height="130" rx="16" fill="#f1ebfb" />
        {/* stepping stones */}
        <path d="M24 102c16-18 34-22 52-20 18 2 34 10 50 4 16-6 28-8 48 2v42H24Z" fill="#bda8ee" opacity="0.45" />
        <circle cx="46" cy="88" r="14" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="4" />
        <circle cx="92" cy="74" r="14" fill="#ffd66e" stroke="#1c4a3a" strokeWidth="4" />
        <circle cx="138" cy="58" r="14" fill="#bce8c9" stroke="#1c4a3a" strokeWidth="4" />
        <path d="M58 82c8-6 16-10 24-12M104 66c8-4 16-6 24-8" stroke="#1c4a3a" strokeWidth="3" strokeDasharray="3 6" strokeLinecap="round" />
        <path d="M138 46V28" stroke="#1c4a3a" strokeWidth="4" strokeLinecap="round" />
        <path d="M138 16l22 8-22 8Z" fill="#ff927f" stroke="#1c4a3a" strokeWidth="3.5" strokeLinejoin="round" />
        <circle cx="46" cy="88" r="5" fill="#ff927f" />
      </svg>
    );
  }

  if (step === "build") {
    return (
      <svg {...base} className={`lesson-art-svg ${className}`}>
        <rect width="200" height="130" rx="16" fill="#e2f1fa" />
        {/* stacked blocks */}
        <rect x="34" y="78" width="54" height="30" rx="8" fill="#ff927f" stroke="#1c4a3a" strokeWidth="4" />
        <rect x="60" y="50" width="54" height="30" rx="8" fill="#ffd66e" stroke="#1c4a3a" strokeWidth="4" />
        <rect x="92" y="80" width="52" height="28" rx="8" fill="#bce8c9" stroke="#1c4a3a" strokeWidth="4" />
        {/* pencil */}
        <path d="M122 64l52-38 10 12-52 38-14 4Z" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="4" strokeLinejoin="round" />
        <path d="M132 76l14-4-8-6Z" fill="#ffb03b" />
        <circle cx="168" cy="102" r="10" fill="#75bceb" />
        <path d="M34 108h124" stroke="#1c4a3a" strokeWidth="4" strokeLinecap="round" opacity="0.35" />
      </svg>
    );
  }

  if (step === "feedback") {
    return (
      <svg {...base} className={`lesson-art-svg ${className}`}>
        <rect width="200" height="130" rx="16" fill="#fff0e4" />
        {/* clipboard checklist */}
        <rect x="56" y="20" width="88" height="98" rx="14" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="4" />
        <rect x="82" y="10" width="36" height="18" rx="7" fill="#ff927f" stroke="#1c4a3a" strokeWidth="4" />
        <circle cx="78" cy="52" r="8" fill="#bce8c9" stroke="#1c4a3a" strokeWidth="3" />
        <path d="M74 52l3 3 6-7" stroke="#1f5c40" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M94 52h30" stroke="#a9b3ab" strokeWidth="4" strokeLinecap="round" />
        <circle cx="78" cy="74" r="8" fill="#ffe0b0" stroke="#1c4a3a" strokeWidth="3" />
        <path d="M94 74h24" stroke="#a9b3ab" strokeWidth="4" strokeLinecap="round" />
        <circle cx="78" cy="96" r="8" fill="#bce8c9" stroke="#1c4a3a" strokeWidth="3" />
        <path d="M94 96h30" stroke="#a9b3ab" strokeWidth="4" strokeLinecap="round" />
        <circle cx="164" cy="34" r="15" fill="#ffd66e" />
        <path d="M158 34l4 4 8-9" stroke="#1c4a3a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx="34" cy="88" r="9" fill="#bda8ee" />
      </svg>
    );
  }

  if (step === "reflect") {
    return (
      <svg {...base} className={`lesson-art-svg ${className}`}>
        <rect width="200" height="130" rx="16" fill="#e4f4e6" />
        {/* thought bubble + journal */}
        <circle cx="148" cy="32" r="24" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="4" />
        <circle cx="126" cy="62" r="5" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="3" />
        <circle cx="118" cy="74" r="3" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="2.5" />
        <path d="M138 32c4-8 14-8 18 0" stroke="#ff927f" strokeWidth="4" strokeLinecap="round" fill="none" />
        <circle cx="142" cy="38" r="2.4" fill="#1c4a3a" />
        <circle cx="154" cy="38" r="2.4" fill="#1c4a3a" />
        <path d="M32 100c22-10 44-8 66 2 22-10 44-12 66-2v14H32Z" fill="#2f8b62" />
        <rect x="40" y="42" width="66" height="62" rx="10" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="4" />
        <path d="M52 60h42M52 72h34M52 84h24" stroke="#a9b3ab" strokeWidth="4" strokeLinecap="round" />
        <path d="M92 16l14-6 2 14Z" fill="#ffd66e" />
      </svg>
    );
  }

  // complete
  return (
    <svg {...base} className={`lesson-art-svg ${className}`}>
      <rect width="200" height="130" rx="16" fill="#fff3d6" />
      <circle cx="100" cy="66" r="42" fill="#ffd66e" opacity="0.4" />
      <path d="M100 22l10 21 23 3-17 16 4 23-20-11-20 11 4-23-17-16 23-3Z" fill="#ffd66e" stroke="#1c4a3a" strokeWidth="4" strokeLinejoin="round" />
      <path d="M90 68l7 7 14-15" stroke="#1c4a3a" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="34" cy="36" r="7" fill="#ff927f" />
      <circle cx="168" cy="42" r="9" fill="#bda8ee" />
      <circle cx="42" cy="96" r="6" fill="#75bceb" />
      <circle cx="162" cy="98" r="7" fill="#2f8b62" />
      <path d="M16 78l8-4M178 72l8 4" stroke="#ff927f" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

export function FeedbackArt({ pass }: { pass: boolean }) {
  return (
    <svg className="feedback-art-svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <circle cx="60" cy="60" r="54" fill={pass ? "#e4f3ea" : "#fdf1d7"} />
      {pass ? (
        <>
          <circle cx="60" cy="60" r="34" fill="#2f8a5c" />
          <path d="M44 61l11 11 21-24" stroke="#fff9ef" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M24 26l4 9 9 4-9 4-4 9-4-9-9-4 9-4Z" fill="#ffd66e" />
          <circle cx="98" cy="34" r="6" fill="#ff927f" />
        </>
      ) : (
        <>
          <circle cx="60" cy="60" r="34" fill="#ffb03b" />
          <path d="M60 42v24" stroke="#3d2a0c" strokeWidth="8" strokeLinecap="round" />
          <circle cx="60" cy="78" r="5" fill="#3d2a0c" />
          <path d="M22 32l4 9 9 4-9 4-4 9-4-9-9-4 9-4Z" fill="#bda8ee" />
          <circle cx="98" cy="90" r="6" fill="#75bceb" />
        </>
      )}
    </svg>
  );
}
