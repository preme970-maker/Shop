export const TUNISIA_CITIES = [
  "Ariana",
  "Beja",
  "Ben Arous",
  "Bizerte",
  "Gabes",
  "Gafsa",
  "Jendouba",
  "Kairouan",
  "Kasserine",
  "Kebili",
  "Le Kef",
  "Mahdia",
  "Manouba",
  "Medenine",
  "Monastir",
  "Nabeul",
  "Sfax",
  "Sidi Bouzid",
  "Siliana",
  "Sousse",
  "Tataouine",
  "Tozeur",
  "Tunis",
  "Zaghouan",
];

function key(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const CITY_BY_KEY = new Map(TUNISIA_CITIES.map((city) => [key(city), city]));

for (const [alias, city] of [
  ["beja", "Beja"],
  ["béja", "Beja"],
  ["gabes", "Gabes"],
  ["gabès", "Gabes"],
  ["kebili", "Kebili"],
  ["kébili", "Kebili"],
  ["kef", "Le Kef"],
  ["le kef", "Le Kef"],
  ["la manouba", "Manouba"],
  ["manouba", "Manouba"],
  ["medenine", "Medenine"],
  ["médenine", "Medenine"],
]) {
  CITY_BY_KEY.set(key(alias), city);
}

export function normalizeTunisiaCity(value) {
  return CITY_BY_KEY.get(key(value)) || null;
}

export function normalizeTunisiaCityList(values = []) {
  const seen = new Set();
  const cities = [];
  for (const value of values) {
    const city = normalizeTunisiaCity(value);
    if (city && !seen.has(city)) {
      seen.add(city);
      cities.push(city);
    }
  }
  return cities;
}
