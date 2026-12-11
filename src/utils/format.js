const localProductImages = import.meta.glob("../assets/products/*.{jpg,jpeg,png,webp}", {
  eager: true,
  import: "default",
});

const CURRENCIES = {
  PHP: { code: "PHP", symbol: "₱" },
  USD: { code: "USD", symbol: "$" },
  EUR: { code: "EUR", symbol: "€" },
  JPY: { code: "JPY", symbol: "¥" },
};

let activeCurrencyCode = "PHP";

export function setStoreCurrency(code) {
  const upper = String(code || "PHP").trim().toUpperCase();
  activeCurrencyCode = CURRENCIES[upper] ? upper : "PHP";
}

export function getStoreCurrencySymbol() {
  return (CURRENCIES[activeCurrencyCode] || CURRENCIES.PHP).symbol;
}

export const productImageFilenames = {
  "Sleepy Bear Trinket Tray": "sleepy-bear-tray.jpg",
  "Flower Trinket Tray": "flower-tray.jpg",
  "Cloud Dream Trinket Tray": "cloud-tray.jpg",
  "Heart Trinket Tray": "heart-tray.jpg",
  "Elves & Dwarf Plant Buddy": "elves-dwarf.jpg",
  "Frog Plant Buddy": "frog.jpg",
  "Mushroom Plant Buddy": "mushroom.jpg",
  "Mini House Plant Buddy": "mini-house.jpg",
  "Mr. Crab Desk Buddy": "mr-crab.jpg",
  "Cat Phone Holder Desk Buddy": "cat-phone.jpg",
  "Snake Container Desk Buddy": "snake-container.jpg",
  "Mini Character Desk Buddy": "mini-character.jpg",
  "Custom Mini-Me": "custom-mini-me.jpg",
  "Mini-Me & Pet": "mini-me-pet.jpg",
  "Couple Mini Figurines": "couple-mini.jpg",
  "Family Mini Figurines": "family-mini.jpg",
  "Food Charm": "food-charm.jpg",
  "Initial Charm": "initial-charm.jpg",
  "Animal Charm": "animal-charm.jpg",
  "Flower Charm": "flower-charm.jpg",
};

export const customizationChoices = {
  "Food Charm": "Croissant, Boba, Donut",
  "Initial Charm": "A–Z Letter & Color",
  "Animal Charm": "Bear, Bunny, Frog",
  "Flower Charm": "Pastel Flower & Text",
};

export function resolveProductImage(path) {
  if (!path) return "";
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  const filename = path.split("/").pop();
  const match = Object.entries(localProductImages).find(([assetPath]) =>
    assetPath.endsWith(`/${filename}`)
  );
  return match?.[1] || path;
}

export function resolveProductImageByName(name) {
  return resolveProductImage(productImageFilenames[name] || "");
}

export function pesos(amount) {
  const symbol = getStoreCurrencySymbol();
  return `${symbol}${Number(amount || 0).toLocaleString("en-PH")}`;
}

export function pesosReceipt(amount) {
  const symbol = getStoreCurrencySymbol();
  const decimals = activeCurrencyCode === "JPY" ? 0 : 2;
  return `${symbol}${Number(amount || 0).toLocaleString("en-PH", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatOrderDate(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-PH", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(parsed);
}

export function fullDeliveryAddress(order) {
  if (!order) return "";
  const escapePattern = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const rawCombinedStreet = [order.houseLotNumber, order.street]
    .filter(Boolean)
    .join(", ");
  let street = String(order.deliveryAddress || rawCombinedStreet || "").trim();
  const barangay = String(order.barangay || "").trim();
  const city = String(order.city || "").trim();
  const province = String(order.province || "").trim();
  const postalCode = String(order.postalCode || "").trim();

  const components = [
    { value: postalCode, prefix: "" },
    { value: province, prefix: "(?:province\\s+of\\s+)?" },
    { value: city, prefix: "(?:(?:city|municipality)\\s+of\\s+)?" },
    { value: barangay, prefix: "(?:(?:barangay|brgy\\.?)[\\s-]*)?" },
  ];

  components.forEach(({ value, prefix }) => {
    if (!value) return;
    street = street.replace(new RegExp(`${prefix}${escapePattern(value)}`, "gi"), "");
  });

  street = street
    .replace(/\s*,\s*,+/g, ", ")
    .replace(/^[\s,.-]+|[\s,.-]+$/g, "")
    .replace(/\s{2,}/g, " ");

  const displayed = [street, barangay, city, province, postalCode]
    .map((part) => part.trim())
    .filter(Boolean)
    .filter(
      (part, index, parts) =>
        parts.findIndex((candidate) => candidate.toLocaleLowerCase() === part.toLocaleLowerCase()) === index
    );

  return displayed.join(", ");
}
