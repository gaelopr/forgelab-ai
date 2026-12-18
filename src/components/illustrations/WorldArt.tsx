import type { WorldSlug } from "@/lib/worlds";

/**
 * Openlearn illustration language: flat shapes, warm paper fills, deep forest
 * outlines and one bright accent per scene. All artwork is decorative and
 * hidden from assistive tech.
 */

export function Mascot({ className = "", mood = "happy" }: { className?: string; mood?: "happy" | "wink" }) {
  return (
    <svg
      className={`mascot-art ${className}`}
      viewBox="0 0 140 140"
      role="img"
      aria-hidden="true"
      focusable="false"
    >
      <ellipse cx="70" cy="128" rx="40" ry="7" fill="#1c4a3a" opacity="0.14" />
      {/* leaf cap */}
      <path d="M68 12C48 16 34 34 34 54c0 8 4 14 10 17 2-14 10-26 24-33 14 7 22 19 24 33 6-3 10-9 10-17 0-20-14-38-34-42Z" fill="#2f8b62" />
      <path d="M68 12c-10 8-16 20-16 36" stroke="#bce8c9" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* body */}
      <path d="M70 42c-24 0-40 18-40 42 0 24 16 40 40 40s40-16 40-40c0-24-16-42-40-42Z" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="3.5" />
      {/* belly */}
      <path d="M70 78c-14 0-24 10-24 23 0 11 8 18 24 18s24-7 24-18c0-13-10-23-24-23Z" fill="#ffe9c2" />
      {/* eyes */}
      {mood === "wink" ? (
        <>
          <circle cx="54" cy="66" r="8" fill="#1c4a3a" />
          <circle cx="51" cy="63" r="2.6" fill="#fff" />
          <path d="M80 66c4-4 10-4 14 0" stroke="#1c4a3a" strokeWidth="4" strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <circle cx="54" cy="66" r="8" fill="#1c4a3a" />
          <circle cx="87" cy="66" r="8" fill="#1c4a3a" />
          <circle cx="51" cy="63" r="2.6" fill="#fff" />
          <circle cx="84" cy="63" r="2.6" fill="#fff" />
        </>
      )}
      {/* cheeks + beak */}
      <ellipse cx="40" cy="80" rx="6" ry="4" fill="#ff927f" opacity="0.75" />
      <ellipse cx="101" cy="80" rx="6" ry="4" fill="#ff927f" opacity="0.75" />
      <path d="M64 78c2 6 8 8 12 0-4-3-8-3-12 0Z" fill="#ffb03b" />
      {/* scarf */}
      <path d="M36 94c20 8 48 8 68 0" stroke="#ff927f" strokeWidth="8" strokeLinecap="round" fill="none" />
      <path d="M96 95c6 8 7 16 4 24l-10-2c2-7 2-14 0-20Z" fill="#ff927f" />
      {/* feet */}
      <ellipse cx="52" cy="124" rx="9" ry="5" fill="#ffb03b" />
      <ellipse cx="88" cy="124" rx="9" ry="5" fill="#ffb03b" />
    </svg>
  );
}

export function WorldScene({ world, className = "" }: { world: WorldSlug; className?: string }) {
  const common = {
    className: `world-scene ${className}`,
    viewBox: "0 0 320 190",
    "aria-hidden": true,
    focusable: "false" as const,
    preserveAspectRatio: "xMidYMid slice",
  };

  if (world === "mathematics") {
    return (
      <svg {...common}>
        <rect width="320" height="190" fill="#dff2fb" />
        <circle cx="262" cy="42" r="26" fill="#ffd66e" />
        <path d="M0 138c40-22 70-10 104-22 30-10 52-2 80-16 36-18 84-4 136 14v76H0Z" fill="#75bceb" opacity="0.7" />
        <path d="M22 146c34-30 82-44 126-40 46 4 92 24 150 22v62H22Z" fill="#bce8c9" />
        <path d="M54 150c30-18 70-24 108-16" stroke="#2f8b62" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.4" />
        {/* shape mountains */}
        <path d="M138 70l40 62h-80Z" fill="#ff927f" />
        <path d="M138 70l16 25-16 8-16-8Z" fill="#fff9ef" opacity="0.85" />
        <circle cx="92" cy="106" r="28" fill="#ffd66e" />
        <circle cx="92" cy="106" r="14" fill="#fff9ef" opacity="0.55" />
        <rect x="186" y="88" width="54" height="54" rx="10" fill="#bda8ee" />
        <circle cx="213" cy="115" r="10" fill="#fff9ef" opacity="0.7" />
        <path d="M228 74l10-18 10 18Z" fill="#2f8b62" />
        {/* trees + flag */}
        <path d="M262 138v-34" stroke="#1c4a3a" strokeWidth="5" strokeLinecap="round" />
        <path d="M262 78l30 12-30 12Z" fill="#2f8b62" />
        <circle cx="44" cy="146" r="5" fill="#ffb03b" />
        <circle cx="280" cy="152" r="7" fill="#ff927f" opacity="0.7" />
      </svg>
    );
  }

  if (world === "science") {
    return (
      <svg {...common}>
        <rect width="320" height="190" fill="#e4f4e6" />
        <circle cx="258" cy="42" r="24" fill="#ffd66e" />
        {/* forest */}
        <path d="M40 150V76" stroke="#1c4a3a" strokeWidth="8" strokeLinecap="round" />
        <path d="M40 50l30 44H10Z" fill="#2f8b62" />
        <path d="M40 78l34 44H6Z" fill="#347a59" />
        <path d="M280 150V92" stroke="#1c4a3a" strokeWidth="7" strokeLinecap="round" />
        <path d="M280 66l28 44h-56Z" fill="#2f8b62" />
        <path d="M0 150c50-18 92-12 140-18 60-8 110 2 180 12v46H0Z" fill="#bce8c9" />
        {/* flask */}
        <path d="M138 66h36v22l24 40c6 11-2 22-14 22h-56c-12 0-20-11-14-22l24-40Z" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="4" strokeLinejoin="round" />
        <path d="M124 126h64c4 11-3 22-14 22h-36c-11 0-18-11-14-22Z" fill="#75bceb" />
        <circle cx="146" cy="60" r="4" fill="#ff927f" />
        <circle cx="162" cy="50" r="5" fill="#bda8ee" />
        <circle cx="158" cy="38" r="3.5" fill="#ffd66e" />
        <circle cx="144" cy="112" r="4" fill="#fff" opacity="0.8" />
        <circle cx="168" cy="102" r="3" fill="#fff" opacity="0.8" />
        {/* leaf + bug */}
        <path d="M220 150c0-18 14-30 34-30-2 18-14 30-34 30Z" fill="#347a59" />
        <circle cx="72" cy="128" r="6" fill="#ff927f" />
        <circle cx="82" cy="122" r="5" fill="#1c4a3a" opacity="0.7" />
      </svg>
    );
  }

  if (world === "reading") {
    return (
      <svg {...common}>
        <rect width="320" height="190" fill="#fff0e4" />
        <circle cx="54" cy="40" r="20" fill="#ffd66e" />
        <path d="M206 36c10-10 26-10 36 0 8-6 20-6 28 0 8 8 6 18-4 20h-66c-8-4-6-14 6-20Z" fill="#fff9ef" opacity="0.9" />
        {/* castle */}
        <rect x="118" y="74" width="92" height="82" rx="8" fill="#ffd9c9" stroke="#1c4a3a" strokeWidth="4" />
        <rect x="104" y="52" width="28" height="104" rx="6" fill="#ff927f" stroke="#1c4a3a" strokeWidth="4" />
        <rect x="196" y="52" width="28" height="104" rx="6" fill="#ff927f" stroke="#1c4a3a" strokeWidth="4" />
        <path d="M104 52l14-22 14 22Z" fill="#bda8ee" stroke="#1c4a3a" strokeWidth="4" strokeLinejoin="round" />
        <path d="M196 52l14-22 14 22Z" fill="#bda8ee" stroke="#1c4a3a" strokeWidth="4" strokeLinejoin="round" />
        <path d="M146 156v-34c0-10 8-18 18-18s18 8 18 18v34Z" fill="#2f8b62" />
        <rect x="148" y="92" width="14" height="18" rx="6" fill="#75bceb" />
        <rect x="168" y="92" width="14" height="18" rx="6" fill="#75bceb" />
        {/* book path */}
        <path d="M0 156c52-14 84-6 128 0 44-6 80-14 132 0 22 6 40 8 60 4v30H0Z" fill="#bce8c9" />
        <path d="M138 166c10-8 22-8 30 0 8-8 20-8 30 0v12h-60Z" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="3.5" strokeLinejoin="round" />
        <circle cx="62" cy="140" r="8" fill="#ffd66e" />
        <circle cx="274" cy="136" r="6" fill="#bda8ee" />
      </svg>
    );
  }

  if (world === "creativity") {
    return (
      <svg {...common}>
        <rect width="320" height="190" fill="#f1ebfb" />
        <circle cx="264" cy="44" r="22" fill="#ffd66e" />
        {/* easel */}
        <path d="M84 168l42-126M238 168l-42-126" stroke="#8a4b2a" strokeWidth="8" strokeLinecap="round" />
        <rect x="82" y="62" width="156" height="98" rx="12" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="4.5" />
        <path d="M100 140c18-28 38-44 62-38 18 4 30 16 44 6 12-8 18-4 22 2v34H100Z" fill="#bce8c9" />
        <circle cx="128" cy="88" r="14" fill="#ffd66e" />
        <path d="M166 96c16-10 32-10 48 0" stroke="#ff927f" strokeWidth="6" strokeLinecap="round" fill="none" />
        {/* brush + paint */}
        <path d="M254 48l36-30 8 10-34 34Z" fill="#ff927f" stroke="#1c4a3a" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M252 62l16-14 8 10-16 14Z" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="3.5" strokeLinejoin="round" />
        <circle cx="48" cy="128" r="14" fill="#75bceb" />
        <circle cx="72" cy="150" r="9" fill="#bda8ee" />
        <circle cx="274" cy="146" r="12" fill="#ffd66e" />
        <path d="M0 166c60-14 120-10 180-6 50 4 90 0 140-10v40H0Z" fill="#bda8ee" opacity="0.35" />
      </svg>
    );
  }

  // inventors lab
  return (
    <svg {...common}>
      <rect width="320" height="190" fill="#e3f0f7" />
      <circle cx="56" cy="42" r="22" fill="#ffd66e" />
      {/* gears */}
      <g fill="#75bceb" stroke="#1c4a3a" strokeWidth="3.5">
        <circle cx="72" cy="110" r="26" />
        <path d="M72 74v10M72 136v10M36 110h10M98 110h10M47 85l7 7M90 128l7 7M97 85l-7 7M54 128l-7 7" strokeLinecap="round" />
      </g>
      <circle cx="72" cy="110" r="10" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="3.5" />
      {/* robot */}
      <rect x="146" y="92" width="104" height="76" rx="20" fill="#bce8c9" stroke="#1c4a3a" strokeWidth="4.5" />
      <rect x="162" y="50" width="72" height="56" rx="16" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="4.5" />
      <circle cx="182" cy="78" r="8" fill="#1c4a3a" />
      <circle cx="214" cy="78" r="8" fill="#1c4a3a" />
      <circle cx="179" cy="75" r="2.5" fill="#fff" />
      <circle cx="211" cy="75" r="2.5" fill="#fff" />
      <path d="M188 92c6 5 14 5 20 0" stroke="#ff927f" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M198 50V34" stroke="#1c4a3a" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="198" cy="28" r="8" fill="#ff927f" stroke="#1c4a3a" strokeWidth="3.5" />
      <rect x="172" y="112" width="52" height="26" rx="10" fill="#fff9ef" opacity="0.85" />
      <circle cx="184" cy="125" r="4" fill="#ff927f" />
      <circle cx="198" cy="125" r="4" fill="#ffd66e" />
      <circle cx="212" cy="125" r="4" fill="#75bceb" />
      {/* bulb */}
      <circle cx="282" cy="92" r="20" fill="#ffd66e" stroke="#1c4a3a" strokeWidth="4" />
      <path d="M273 108h18M275 118h14" stroke="#1c4a3a" strokeWidth="4" strokeLinecap="round" />
      <path d="M282 80v18M274 88h16" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      <path d="M0 168c70-12 140-6 210-2 40 2 76 0 110-8v32H0Z" fill="#347a59" opacity="0.85" />
    </svg>
  );
}
