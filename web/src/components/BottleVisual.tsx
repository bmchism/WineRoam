// Original bottle illustration shown when a wine has no photo: a generic,
// trademark-safe silhouette with the producer's initials, coloured by wine type.
const PALETTE: Record<string, { glass: string; foil: string; liquid: string }> = {
  Red: { glass: "#2f1420", foil: "#c8102e", liquid: "#7a1233" },
  White: { glass: "#b9c46a", foil: "#d9a400", liquid: "#f2d675" },
  "Rosé": { glass: "#f08aa8", foil: "#c22a68", liquid: "#ff9fb8" },
  Sparkling: { glass: "#1f5c45", foil: "#e9c46a", liquid: "#f4e3a1" },
  Dessert: { glass: "#7a3a0c", foil: "#2b1606", liquid: "#e08a2c" },
  Orange: { glass: "#d8741f", foil: "#7a3000", liquid: "#f59b3c" },
};

export default function BottleVisual({
  name,
  accent,
  type,
  size = 56,
}: {
  name: string;
  accent: string;
  type?: string;
  size?: number;
}) {
  const initials = name
    .replace(/^(chateau|château|domaine|maison|the|el|la|los|las)\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  const c = PALETTE[type ?? ""] ?? { glass: accent, foil: accent, liquid: accent };
  const sparkling = type === "Sparkling";
  // Sparkling and white get their own shoulders so shelves don't look identical.
  const body = sparkling
    ? "M28 9 h8 v7 c0 8 8 10 8 19 V55 a5 5 0 0 1 -5 5 H25 a5 5 0 0 1 -5 -5 V35 c0 -9 8 -11 8 -19 z"
    : type === "White" || type === "Rosé"
      ? "M29 8 h6 v11 c0 8 8 11 8 19 V55 a4 4 0 0 1 -4 4 H25 a4 4 0 0 1 -4 -4 V38 c0 -8 8 -11 8 -19 z"
      : "M28 8 h8 v7 c0 4 6 5 6 11 V55 a4 4 0 0 1 -4 4 H26 a4 4 0 0 1 -4 -4 V26 c0 -6 6 -7 6 -11 z";

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden style={{ display: "block" }}>
      <rect x="0" y="0" width="64" height="64" rx="12" fill={c.liquid} opacity="0.18" />
      <ellipse cx="32" cy="60" rx="17" ry="2.6" fill="#000" opacity="0.18" />
      <path d={body} fill={c.glass} />
      <rect x={sparkling ? 27 : 28} y="4" width={sparkling ? 10 : 8} height={sparkling ? 12 : 7} rx="1.5" fill={c.foil} />
      <rect x="24.5" y="27" width="2.6" height="27" rx="1.3" fill="#fff" opacity="0.28" />
      <rect x="23" y="35" width="18" height="15" rx="2" fill="#fffaf0" />
      <rect x="23" y="46.5" width="18" height="2" fill={c.foil} />
      <text x="32" y="44" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#1d1016" fontFamily="Fraunces, Georgia, serif">
        {initials}
      </text>
      {sparkling && (
        <g fill={c.liquid}>
          <circle cx="50" cy="20" r="2" /><circle cx="54" cy="12" r="1.4" /><circle cx="48" cy="9" r="1" />
          <circle cx="13" cy="17" r="1.6" /><circle cx="10" cy="28" r="1" />
        </g>
      )}
    </svg>
  );
}
