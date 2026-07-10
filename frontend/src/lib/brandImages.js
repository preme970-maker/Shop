export const DEFAULT_HERO_IMAGE = "/assets/brand/hero-tunisian-boutique.png";

export const LOCAL_MARKET_HERO_IMAGE = "/assets/brand/local-market-hero.png";

export const DEFAULT_CATEGORY_IMAGE = "/assets/brand/category-fashion.png";

export const ATELIER_IMAGE = "/assets/brand/atelier-detail.png";

export const COMMUNITY_SUPPORT_IMAGE = "/assets/brand/community-support.png";

export const SELLER_IMAGES = [
  "/assets/brand/seller-maya.png",
  "/assets/brand/seller-rico.png",
  "/assets/brand/seller-tin.png",
  "/assets/brand/seller-jem.png",
];

const CATEGORY_IMAGE_RULES = [
  {
    keywords: ["femme", "women", "woman", "dame", "robes", "robe"],
    image: "/assets/brand/category-women.png",
  },
  {
    keywords: ["homme", "men", "man", "male", "chemise", "vestes", "veste"],
    image: "/assets/brand/category-men.png",
  },
  {
    keywords: ["enfant", "kids", "kid", "bebe", "baby", "junior"],
    image: "/assets/brand/category-kids.png",
  },
  {
    keywords: ["accessoire", "accessory", "sac", "bijou", "bijoux", "foulard"],
    image: "/assets/brand/category-accessories.png",
  },
];

function searchableCategoryText(category) {
  return `${category?.name || ""} ${category?.slug || ""}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function categoryImage(category) {
  if (category?.image) return category.image;
  const text = searchableCategoryText(category);
  const match = CATEGORY_IMAGE_RULES.find((rule) =>
    rule.keywords.some((keyword) => text.includes(keyword)),
  );
  if (match) return match.image;
  return DEFAULT_CATEGORY_IMAGE;
}

function isGenericPlaceholder(src) {
  return typeof src === "string" && /placehold\.co|placeholder/i.test(src);
}

export function productDisplayImage(product) {
  const firstRealImage = product?.images?.find((src) => src && !isGenericPlaceholder(src));
  return firstRealImage || categoryImage(product?.category);
}
