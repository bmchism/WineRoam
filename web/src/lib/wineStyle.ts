// Colour, flag and food icons used to make the catalogue scannable.
const TYPE: Record<string, string> = {
  Red: "var(--wine-red)",
  White: "var(--wine-white)",
  "Rosé": "var(--wine-rose)",
  Sparkling: "var(--wine-sparkling)",
  Dessert: "var(--wine-dessert)",
  Orange: "var(--wine-orange)",
};
export const typeColor = (type?: string) => TYPE[type ?? ""] ?? "var(--wine-all)";

const FLAGS: Record<string, string> = {
  "United States": "🇺🇸", USA: "🇺🇸", France: "🇫🇷", Italy: "🇮🇹", Spain: "🇪🇸", Australia: "🇦🇺",
  Argentina: "🇦🇷", Chile: "🇨🇱", "South Africa": "🇿🇦", Germany: "🇩🇪", Portugal: "🇵🇹",
  "New Zealand": "🇳🇿", Canada: "🇨🇦", Austria: "🇦🇹", Greece: "🇬🇷", Hungary: "🇭🇺",
  Israel: "🇮🇱", Lebanon: "🇱🇧", Uruguay: "🇺🇾", England: "🇬🇧", "United Kingdom": "🇬🇧",
};
export const flag = (country: string) => FLAGS[country] ?? "🌍";
export const countryOf = (region: string) => region.split(",").pop()?.trim() ?? "";

const FOOD: [RegExp, string][] = [
  [/beef|veal|game|meat/i, "🥩"], [/lamb/i, "🍖"], [/pork|cured/i, "🥓"], [/poultry|chicken/i, "🍗"],
  [/shellfish/i, "🦐"], [/fish|seafood/i, "🐟"], [/cheese/i, "🧀"], [/pasta|risotto/i, "🍝"],
  [/pizza/i, "🍕"], [/dessert|sweet|cake|chocolate/i, "🍰"], [/fruit/i, "🍓"], [/salad|vegetarian|vegetable/i, "🥗"],
  [/mushroom/i, "🍄"], [/appetizer|snack|aperitif/i, "🫒"], [/spicy/i, "🌶️"], [/barbecue/i, "🔥"],
];
export const foodIcon = (food: string) => FOOD.find(([re]) => re.test(food))?.[1] ?? "🍽️";
