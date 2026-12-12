// The one per-app constant. Colours live in design/tokens.css keyed by data-spirit.
export const SPIRIT = {
  id: "wine" as "tequila" | "wine" | "bourbon" | "gin" | "scotch",
  name: "Wine",
  headline: ["Swirl.", "Sip.", "Win."],
  sub: "Turn any get-together into a guided wine tasting. Score every pour together, quiz the table, crown a winner.",
};

export const SPIRIT_SITES = [
  { id: "tequila", name: "Tequila", href: "https://tequila.roamthrough.com" },
  { id: "wine", name: "Wine", href: "https://wine.roamthrough.com" },
  { id: "bourbon", name: "Bourbon", href: "https://bourbon.roamthrough.com" },
  { id: "gin", name: "Gin", href: "https://gin.roamthrough.com" },
  { id: "scotch", name: "Scotch", href: "https://scotch.roamthrough.com" },
] as const;

export function applySpirit() {
  document.documentElement.dataset.spirit = SPIRIT.id;
}
