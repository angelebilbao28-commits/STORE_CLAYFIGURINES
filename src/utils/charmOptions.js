export const INITIAL_LETTERS = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i)
);

export const FLOWER_TYPES = [
  "Daisy",
  "Rose",
  "Tulip",
  "Sunflower",
  "Sakura (Cherry Blossom)",
  "Lily",
  "Forget-Me-Not",
];

export const CHARM_COLORS = [
  "Baby Pink",
  "Blush Rose",
  "Hot Pink",
  "Soft Cream",
  "Lavender",
  "Mint Green",
  "Sky Blue",
  "Butter Yellow",
  "Classic White",
];

export function getCharmVariantType(productName) {
  const normalized = String(productName || "").trim().toLowerCase();
  if (normalized.includes("initial charm")) return "initial";
  if (normalized.includes("flower charm")) return "flower";
  return null;
}

export function isPreOrderProduct(product) {
  if (!product) return false;
  const cat = String(product.category || "").trim().toLowerCase();
  const name = String(product.name || "").trim().toLowerCase();
  return (
    product.status === "Custom Order Only" ||
    cat === "personalized figurines" ||
    cat === "charms" ||
    name.includes("food charm") ||
    name.includes("animal charm") ||
    name.includes("initial charm") ||
    name.includes("flower charm")
  );
}
