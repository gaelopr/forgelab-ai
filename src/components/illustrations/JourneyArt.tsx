/**
 * Journey illustrations for the supporting learner screens.
 * Same visual language as the world scenes: flat shapes, warm paper fills,
 * deep forest outlines and one bright accent. Decorative only.
 */

export type JourneyArtKind =
  | "auth"
  | "onboarding"
  | "portfolio"
  | "projects"
  | "practice"
  | "companion";

const base = {
  className: "journey-art-svg",
  viewBox: "0 0 320 190",
  "aria-hidden": true,
  focusable: "false" as const,
  preserveAspectRatio: "xMidYMid slice",
};

export function JourneyArt({ kind, className = "" }: { kind: JourneyArtKind; className?: string }) {
  const props = { ...base, className: `journey-art-svg ${className}` };

  if (kind === "auth") {
    return (
      <svg {...props}>
        <rect width="320" height="190" fill="#1b4a37" />
        <circle cx="264" cy="38" r="24" fill="#ffd66e" opacity="0.9" />
        <circle cx="48" cy="54" r="4" fill="#ffd66e" opacity="0.8" />
        <circle cx="92" cy="28" r="3" fill="#fff9ef" opacity="0.7" />
        <circle cx="230" cy="72" r="3.5" fill="#ff927f" opacity="0.8" />
        <path d="M0 150c46-22 92-16 140-24 52-8 112 2 180 18v46H0Z" fill="#2f8b62" opacity="0.65" />
        <path d="M0 164c58-16 118-4 178-8 48-4 96-2 142 8v26H0Z" fill="#173d2e" />
        {/* tree */}
        <path d="M58 164V92" stroke="#8a4b2a" strokeWidth="7" strokeLinecap="round" />
        <circle cx="58" cy="78" r="34" fill="#347a59" />
        <circle cx="34" cy="94" r="22" fill="#2f8b62" />
        <circle cx="84" cy="96" r="20" fill="#3d9c72" />
        {/* desk */}
        <rect x="118" y="118" width="150" height="14" rx="7" fill="#fff9ef" stroke="#0f2a20" strokeWidth="3.5" />
        <rect x="130" y="132" width="10" height="34" rx="4" fill="#0f2a20" />
        <rect x="246" y="132" width="10" height="34" rx="4" fill="#0f2a20" />
        {/* laptop */}
        <rect x="150" y="70" width="82" height="48" rx="8" fill="#e2f1fa" stroke="#0f2a20" strokeWidth="4" />
        <path d="M170 88l10 8-10 8M186 104h14" stroke="#2f8b62" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <rect x="140" y="114" width="102" height="8" rx="4" fill="#75bceb" stroke="#0f2a20" strokeWidth="3.5" />
        {/* books */}
        <rect x="238" y="100" width="48" height="8" rx="3" fill="#ff927f" stroke="#0f2a20" strokeWidth="3" />
        <rect x="242" y="108" width="42" height="10" rx="3" fill="#ffd66e" stroke="#0f2a20" strokeWidth="3" />
        {/* plant */}
        <path d="M112 116c0-12 8-20 18-22-2 12-8 20-18 22Z" fill="#bce8c9" />
        <path d="M112 116c-10-2-16-10-16-20 10 2 16 8 16 20Z" fill="#2f8b62" />
        <rect x="102" y="114" width="20" height="8" rx="3" fill="#ff927f" stroke="#0f2a20" strokeWidth="2.5" />
        {/* stars */}
        <path d="M204 30l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#ffd66e" />
        <path d="M276 116l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5Z" fill="#bda8ee" />
      </svg>
    );
  }

  if (kind === "onboarding") {
    return (
      <svg {...props}>
        <rect width="320" height="190" fill="#fff3d6" />
        <circle cx="266" cy="38" r="22" fill="#ffd66e" />
        <path d="M0 128c48-22 96-20 142-26 52-8 112-2 178 14v74H0Z" fill="#bce8c9" />
        <path d="M0 152c58-16 120-12 180-18 50-4 94 0 140 10v46H0Z" fill="#2f8b62" opacity="0.45" />
        {/* winding path */}
        <path d="M28 176c34-28 74-26 110-42 30-14 52-36 82-46" stroke="#fff9ef" strokeWidth="16" strokeLinecap="round" fill="none" />
        <path d="M28 176c34-28 74-26 110-42 30-14 52-36 82-46" stroke="#e0b56a" strokeWidth="3" strokeDasharray="2 12" strokeLinecap="round" fill="none" />
        {/* stepping stones with numbers */}
        <circle cx="64" cy="146" r="16" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="4" />
        <text x="64" y="152" textAnchor="middle" fontFamily="Nunito, sans-serif" fontSize="14" fontWeight="700" fill="#1c4a3a">1</text>
        <circle cx="138" cy="128" r="16" fill="#ff927f" stroke="#1c4a3a" strokeWidth="4" />
        <text x="138" y="134" textAnchor="middle" fontFamily="Nunito, sans-serif" fontSize="14" fontWeight="700" fill="#fff9ef">2</text>
        <circle cx="198" cy="88" r="16" fill="#ffd66e" stroke="#1c4a3a" strokeWidth="4" />
        <text x="198" y="94" textAnchor="middle" fontFamily="Nunito, sans-serif" fontSize="14" fontWeight="700" fill="#1c4a3a">3</text>
        {/* signpost */}
        <path d="M250 150V64" stroke="#1c4a3a" strokeWidth="6" strokeLinecap="round" />
        <rect x="214" y="50" width="84" height="32" rx="10" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="4" />
        <path d="M232 66h48M268 58l12 8-12 8" stroke="#2f8b62" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M250 150l-18 20M250 150l16 20" stroke="#1c4a3a" strokeWidth="5" strokeLinecap="round" />
        <circle cx="36" cy="60" r="10" fill="#bda8ee" />
        <path d="M54 34c8-8 20-8 26 0" stroke="#ff927f" strokeWidth="5" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  if (kind === "portfolio") {
    return (
      <svg {...props}>
        <rect width="320" height="190" fill="#f1ebfb" />
        <circle cx="270" cy="34" r="18" fill="#ffd66e" />
        <path d="M0 156c52-14 104-12 156-8 56 4 110 2 164-8v50H0Z" fill="#bda8ee" opacity="0.45" />
        {/* shelf */}
        <rect x="34" y="140" width="252" height="12" rx="6" fill="#8a4b2a" stroke="#1c4a3a" strokeWidth="4" />
        {/* framed projects */}
        <rect x="52" y="52" width="64" height="88" rx="10" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="4" />
        <rect x="62" y="62" width="44" height="44" rx="6" fill="#e2f1fa" />
        <path d="M70 96l12-14 8 9 6-7 8 12Z" fill="#2f8b62" />
        <circle cx="76" cy="74" r="5" fill="#ffd66e" />
        <path d="M64 122h30M64 130h20" stroke="#a9b3ab" strokeWidth="4" strokeLinecap="round" />
        <rect x="128" y="34" width="72" height="106" rx="10" fill="#fff3d6" stroke="#1c4a3a" strokeWidth="4" />
        <rect x="138" y="44" width="52" height="50" rx="6" fill="#bce8c9" />
        <path d="M150 86c8-12 20-18 34-12" stroke="#2f8b62" strokeWidth="4" strokeLinecap="round" fill="none" />
        <circle cx="152" cy="60" r="6" fill="#ffd66e" />
        <path d="M142 108h40M142 116h28M142 124h34" stroke="#a9b3ab" strokeWidth="4" strokeLinecap="round" />
        <rect x="212" y="66" width="56" height="74" rx="10" fill="#fff0e4" stroke="#1c4a3a" strokeWidth="4" />
        <circle cx="240" cy="92" r="14" fill="#ff927f" />
        <path d="M234 92l5 5 8-9" stroke="#fff9ef" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M226 124h28" stroke="#a9b3ab" strokeWidth="4" strokeLinecap="round" />
        {/* trophy */}
        <path d="M250 28h26v12c0 10-6 16-13 18-7-2-13-8-13-18Z" fill="#ffd66e" stroke="#1c4a3a" strokeWidth="3.5" />
        <path d="M250 34h-8c0 10 4 14 10 15M276 34h8c0 10-4 14-10 15" stroke="#1c4a3a" strokeWidth="3.5" fill="none" />
        <path d="M263 58v10M252 70h22" stroke="#1c4a3a" strokeWidth="4" strokeLinecap="round" />
        <circle cx="30" cy="42" r="8" fill="#ff927f" />
        <circle cx="46" cy="104" r="6" fill="#75bceb" />
      </svg>
    );
  }

  if (kind === "projects") {
    return (
      <svg {...props}>
        <rect width="320" height="190" fill="#e2f1fa" />
        <circle cx="56" cy="40" r="20" fill="#ffd66e" />
        {/* blueprint */}
        <rect x="78" y="30" width="176" height="122" rx="12" fill="#f7fcff" stroke="#1c4a3a" strokeWidth="4" />
        <path d="M100 60h132M100 78h100M100 96h118M100 114h84" stroke="#75bceb" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
        <rect x="100" y="126" width="54" height="14" rx="5" fill="#bce8c9" stroke="#1c4a3a" strokeWidth="3" />
        <path d="M176 128l14 8 34-30" stroke="#ff927f" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx="246" cy="44" r="12" fill="#bda8ee" stroke="#1c4a3a" strokeWidth="3.5" />
        <circle cx="246" cy="44" r="4" fill="#fff9ef" />
        {/* pencil + blocks */}
        <path d="M40 160l58-44 10 12-58 44-16 4Z" fill="#ff927f" stroke="#1c4a3a" strokeWidth="4" strokeLinejoin="round" />
        <path d="M52 168l16-4-8-6Z" fill="#ffb03b" />
        <rect x="238" y="146" width="42" height="24" rx="7" fill="#ffd66e" stroke="#1c4a3a" strokeWidth="4" />
        <rect x="262" y="122" width="38" height="24" rx="7" fill="#bce8c9" stroke="#1c4a3a" strokeWidth="4" />
        <path d="M0 176c60-12 120-8 180-6 50 2 94 0 140-8v28H0Z" fill="#bce8c9" />
      </svg>
    );
  }

  if (kind === "practice") {
    return (
      <svg {...props}>
        <rect width="320" height="190" fill="#e4f4e6" />
        <circle cx="268" cy="38" r="20" fill="#ffd66e" />
        <path d="M0 152c56-18 114-14 170-16 52-2 100-2 150 8v46H0Z" fill="#bce8c9" />
        {/* cards */}
        <g transform="rotate(-8 96 96)">
          <rect x="42" y="48" width="108" height="96" rx="14" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="4" />
          <path d="M62 72h58M62 88h44M62 104h52" stroke="#a9b3ab" strokeWidth="5" strokeLinecap="round" />
          <circle cx="126" cy="118" r="10" fill="#ffd66e" />
        </g>
        <g transform="rotate(8 208 98)">
          <rect x="156" y="52" width="112" height="96" rx="14" fill="#fff3d6" stroke="#1c4a3a" strokeWidth="4" />
          <circle cx="188" cy="84" r="14" fill="#bce8c9" stroke="#1c4a3a" strokeWidth="3" />
          <path d="M182 84l5 5 8-9" stroke="#1f5c40" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M212 80h38M212 94h28M172 118h68" stroke="#a9b3ab" strokeWidth="5" strokeLinecap="round" />
        </g>
        {/* loop arrows */}
        <path d="M262 150c18-12 26-30 20-46" stroke="#2f8b62" strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M272 110l10-8 8 10" stroke="#2f8b62" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        {/* sprout */}
        <path d="M34 168V138" stroke="#1c4a3a" strokeWidth="5" strokeLinecap="round" />
        <path d="M34 142c0-14 12-24 28-24-2 14-12 24-28 24Z" fill="#2f8b62" />
        <path d="M34 150c-12-2-20-12-20-24 12 2 20 10 20 24Z" fill="#347a59" />
        <path d="M22 48l4 9 9 4-9 4-4 9-4-9-9-4 9-4Z" fill="#ff927f" />
      </svg>
    );
  }

  // companion
  return (
    <svg {...props}>
      <rect width="320" height="190" fill="#fff0e4" />
      <circle cx="58" cy="38" r="20" fill="#ffd66e" />
      <path d="M0 156c54-18 110-12 166-16 54-4 104 0 154 10v40H0Z" fill="#bce8c9" />
      {/* chat bubbles */}
      <rect x="40" y="52" width="118" height="58" rx="18" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="4" />
      <path d="M64 110l-6 18 24-16Z" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="4" strokeLinejoin="round" />
      <path d="M62 74h74M62 90h48" stroke="#a9b3ab" strokeWidth="5" strokeLinecap="round" />
      <rect x="168" y="34" width="112" height="50" rx="18" fill="#bce8c9" stroke="#1c4a3a" strokeWidth="4" />
      <path d="M246 84l8 14-22-8Z" fill="#bce8c9" stroke="#1c4a3a" strokeWidth="4" strokeLinejoin="round" />
      <path d="M190 54h68M190 68h42" stroke="#2f8b62" strokeWidth="5" strokeLinecap="round" />
      {/* friendly robot face */}
      <rect x="196" y="106" width="82" height="58" rx="18" fill="#fff9ef" stroke="#1c4a3a" strokeWidth="4.5" />
      <circle cx="224" cy="132" r="7" fill="#1c4a3a" />
      <circle cx="250" cy="132" r="7" fill="#1c4a3a" />
      <circle cx="221" cy="129" r="2.2" fill="#fff" />
      <circle cx="247" cy="129" r="2.2" fill="#fff" />
      <path d="M226 148c5 4 12 4 18 0" stroke="#ff927f" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M237 106V94" stroke="#1c4a3a" strokeWidth="4" strokeLinecap="round" />
      <circle cx="237" cy="90" r="6" fill="#ffd66e" stroke="#1c4a3a" strokeWidth="3" />
      <circle cx="170" cy="146" r="12" fill="#bda8ee" />
      <path d="M170 140v12M164 146h12" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
