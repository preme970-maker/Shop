import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Heart,
  MapPin,
  ShieldCheck,
  Truck,
  Users,
} from "lucide-react";
import { api } from "../api/client.js";
import { useSettings } from "../context/SettingsContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";
import { formatPrice } from "../lib/format.js";
import { useDocumentTitle, useMetaDescription } from "../lib/seo.js";
import {
  COMMUNITY_SUPPORT_IMAGE,
  LOCAL_MARKET_HERO_IMAGE,
  SELLER_IMAGES,
  productDisplayImage,
} from "../lib/brandImages.js";

const LEGACY_DEFAULTS = new Set([
  "",
  "Local Clothing Shop",
  "Boutique Tunisienne",
  "New clothes available in your city",
  "Delivery within our local zone, or pickup at our store.",
  "Mode locale livree partout en Tunisie",
  "Choisissez vos pieces, votre ville, puis payez a la livraison ou au retrait.",
  "Affordable Clothes Near You, From People You Trust",
  "Local deals. Real people. Less shipping, more savings. Find great clothes a few minutes from your door.",
]);

const SELLER_NAMES = [
  ["Maya's Closet", "Everyday styles, pre-loved with care.", "Eastwood"],
  ["Rico's Picks", "Men's basics and more, curated for you.", "Greenfield"],
  ["Tin's Treasures", "Accessories and unique handmade finds.", "Maple Grove"],
  ["Jem's Wardrobe", "Trendy pieces at friendly prices.", "Sunnyside"],
];

const STORY_COPY = [
  '"Local Sell Shop helped me turn my passion into a small business. I love meeting customers from our community!"',
  '"It is not just about selling. It is about being part of something that helps our neighborhood thrive."',
  '"Every order means I can keep doing what I love and support my family at the same time."',
];

function storefrontText(value, fallback) {
  const text = typeof value === "string" ? value.trim() : "";
  return LEGACY_DEFAULTS.has(text) ? fallback : text || fallback;
}

function sellerImage(index) {
  return SELLER_IMAGES[index % SELLER_IMAGES.length];
}

function productImage(product) {
  return productDisplayImage(product) || SELLER_IMAGES[0];
}

function ProductFindCard({ product, index }) {
  const { has, toggle } = useWishlist();
  const liked = has(product.slug);
  const neighborhoods = ["Eastwood", "Greenfield", "Maple Grove", "Sunnyside"];

  return (
    <div className="group relative overflow-hidden rounded-lg border border-[#ead8c6] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
      <button
        type="button"
        aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
        onClick={() => toggle(product)}
        className="absolute right-2 top-2 z-10 grid h-8 w-8 place-items-center rounded-full bg-white/95 text-[#765748] shadow-sm transition hover:text-[#c64c27]"
      >
        <Heart className={liked ? "h-4 w-4 fill-current text-[#c64c27]" : "h-4 w-4"} />
      </button>
      <Link to={`/products/${product.slug}`} className="block">
        <div className="aspect-[1.14] overflow-hidden bg-[#efe2d1]">
          <img
            src={productImage(product)}
            alt={product.name}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            loading="lazy"
            onError={(event) => {
              event.currentTarget.src = SELLER_IMAGES[index % SELLER_IMAGES.length];
            }}
          />
        </div>
        <div className="p-3">
          <h3 className="line-clamp-1 text-sm font-black text-[#2f201b]">{product.name}</h3>
          <div className="mt-1 font-black text-[#2f201b]">{formatPrice(product.price)}</div>
          <div className="mt-1 flex items-center gap-1 text-xs font-bold text-[#6f5447]">
            <MapPin className="h-3.5 w-3.5 text-[#c64c27]" />
            {neighborhoods[index % neighborhoods.length]}
          </div>
        </div>
      </Link>
    </div>
  );
}

export default function Home() {
  const { settings } = useSettings();
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [categories, setCategories] = useState([]);
  const [catalogError, setCatalogError] = useState("");
  const businessName = storefrontText(settings?.businessName, "Local Sell Shop");
  const defaultHeroTitle = "Your neighborhood. Your marketplace. Your people.";
  const heroTitle = storefrontText(settings?.heroTitle, defaultHeroTitle);
  const heroSubtitle = storefrontText(
    settings?.heroSubtitle,
    "Local Sell Shop connects you with trusted sellers in your community. Great finds, affordable prices, and real impact right around the corner.",
  );
  const heroImage = settings?.heroImage || LOCAL_MARKET_HERO_IMAGE;
  const communityTitle = settings?.communityTitle || "Support Your Community";
  const communityText =
    settings?.communityText ||
    "When you shop local, you help neighbors grow, create jobs, and build a stronger community for everyone.";

  useDocumentTitle(`${businessName} - Local Finds`);
  useMetaDescription(heroSubtitle);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setCatalogError("");
      try {
        const [feat, latestRes, cats] = await Promise.all([
          api("/products?featured=true&limit=8"),
          api("/products?sort=newest&limit=8"),
          api("/categories"),
        ]);
        if (!cancelled) {
          setFeatured(feat.items || []);
          setLatest(latestRes.items || []);
          setCategories((cats || []).filter((c) => c.isActive));
        }
      } catch {
        if (!cancelled) setCatalogError("We could not load the catalog. Please refresh and try again.");
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const products = useMemo(() => {
    const seen = new Set();
    return [...featured, ...latest].filter((product) => {
      if (!product?._id || seen.has(product._id)) return false;
      seen.add(product._id);
      return true;
    });
  }, [featured, latest]);

  const sellerCards = SELLER_NAMES.map((seller, index) => ({
    name: seller[0],
    text: seller[1],
    location: seller[2],
    image: sellerImage(index),
    category: categories[index % Math.max(categories.length, 1)],
  }));

  return (
    <div className="bg-[#fbf6ee] text-[#2f201b]">
      <section className="relative overflow-hidden border-b border-[#ead8c6] bg-[#f7ead8]">
        <img src={heroImage} alt="" className="absolute inset-0 h-full w-full object-cover" fetchPriority="high" decoding="async" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#fff5e8] via-[#fff5e8]/88 to-transparent" />
        <div className="relative mx-auto min-h-[500px] max-w-[1400px] px-4 py-14 md:min-h-[560px] md:py-20">
          <div className="max-w-xl">
            <h1 className="font-serif text-5xl font-black leading-[0.98] tracking-tight text-[#3d271f] md:text-6xl">
              {heroTitle === defaultHeroTitle ? (
                <>
                  Your neighborhood.
                  <br />
                  Your marketplace.
                  <br />
                  <span className="font-sans italic text-[#c64c27]">Your people.</span>
                </>
              ) : (
                heroTitle
              )}
            </h1>
            <p className="mt-6 max-w-md text-base font-semibold leading-7 text-[#4f392f]">{heroSubtitle}</p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/products" className="btn-primary px-8 py-3">
                Shop Local
              </Link>
              <Link to="#sellers" className="btn-outline px-8 py-3">
                Meet Sellers
              </Link>
            </div>
            <p className="mt-7 flex items-center gap-2 text-sm font-bold text-[#5f463a]">
              <MapPin className="h-5 w-5 text-[#c64c27]" />
              Proudly supporting local communities
            </p>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="relative z-10 mx-auto -mt-10 max-w-[1280px] px-4">
        <div className="grid overflow-hidden rounded-2xl border border-[#ead8c6] bg-[#fffaf2] shadow-xl md:grid-cols-4">
          {[
            [ShieldCheck, "Secure Payments", "Your transactions are safe and protected."],
            [MapPin, "Local Pickup", "Pick up close to home and support local."],
            [Truck, "Quick Delivery", "Fast delivery from your neighbor, not a warehouse."],
            [Users, "Community First", "Every purchase strengthens our local economy."],
          ].map(([Icon, title, text]) => (
            <div key={title} className="flex gap-4 border-[#ead8c6] p-6 md:border-r last:md:border-r-0">
              <Icon className="h-10 w-10 shrink-0 text-[#c64c27]" />
              <div>
                <h3 className="font-black">{title}</h3>
                <p className="mt-1 text-sm font-semibold leading-5 text-[#6f5447]">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="sellers" className="mx-auto grid max-w-[1280px] gap-8 px-4 py-9 lg:grid-cols-[1fr_390px]">
        <div>
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="font-serif text-3xl font-black">Meet Local Sellers</h2>
            <Link to="/products" className="inline-flex items-center gap-2 text-sm font-black text-[#c64c27]">
              View all sellers <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {sellerCards.map((seller) => (
              <Link
                key={seller.name}
                to={seller.category ? `/products?category=${seller.category.slug}` : "/products"}
                className="overflow-hidden rounded-lg border border-[#ead8c6] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <img src={seller.image} alt="" className="aspect-[1.45] w-full object-cover" loading="lazy" />
                <div className="p-4">
                  <h3 className="font-black">{seller.name}</h3>
                  <p className="mt-2 min-h-[40px] text-sm font-semibold leading-5 text-[#5f463a]">{seller.text}</p>
                  <p className="mt-4 flex items-center gap-1 text-xs font-black text-[#6f5447]">
                    <MapPin className="h-3.5 w-3.5 text-[#c64c27]" />
                    {seller.location}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <aside className="rounded-2xl border border-[#ead8c6] bg-[#fff2df] p-7 shadow-sm">
          <h2 className="text-center font-serif text-2xl font-black">{communityTitle}</h2>
          <img src={COMMUNITY_SUPPORT_IMAGE} alt="" className="mx-auto mt-5 h-32 w-56 object-contain" loading="lazy" />
          <p className="mt-5 text-center text-sm font-semibold leading-6 text-[#4f392f]">{communityText}</p>
          <div className="mt-5 grid gap-3 text-sm font-bold text-[#5f463a]">
            {["Keeps money in our local economy", "Creates opportunities for local sellers", "Builds a more connected community"].map((line) => (
              <div key={line} className="flex gap-2">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#c64c27]" />
                {line}
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-center justify-center gap-2 font-sans text-xl font-black italic text-[#c64c27]">
            <Heart className="h-6 w-6" />
            Small choices. Big impact.
          </div>
        </aside>
      </section>

      <section className="mx-auto max-w-[1280px] px-4 pb-8">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="font-serif text-3xl font-black">Featured Affordable Finds</h2>
          <Link to="/products" className="inline-flex items-center gap-2 text-sm font-black text-[#c64c27]">
            Shop all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {catalogError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm font-semibold text-red-800">
            {catalogError}
          </div>
        ) : products.length ? (
          <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-6">
            {products.slice(0, 6).map((product, index) => (
              <ProductFindCard key={product._id} product={product} index={index} />
            ))}
          </div>
        ) : (
          <EmptyCatalog />
        )}
      </section>

      <section id="stories" className="mx-auto max-w-[1280px] px-4 pb-12">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="font-serif text-3xl font-black">Stories From Sellers</h2>
          <Link to="/products" className="inline-flex items-center gap-2 text-sm font-black text-[#c64c27]">
            Read more stories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-7 lg:grid-cols-3">
          {STORY_COPY.map((quote, index) => {
            const seller = sellerCards[index];
            return (
              <article key={quote} className="grid grid-cols-[120px_1fr] gap-5 rounded-xl bg-[#fff2df] p-4 shadow-sm ring-1 ring-[#ead8c6]">
                <img src={seller.image} alt="" className="h-32 w-full rounded-lg object-cover" loading="lazy" />
                <div className="py-2">
                  <p className="text-sm font-semibold leading-6 text-[#2f201b]">{quote}</p>
                  <p className="mt-4 text-sm font-black">- {seller.name.split("'")[0]}</p>
                  <p className="text-xs font-bold text-[#6f5447]">{seller.name}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function EmptyCatalog() {
  return (
    <div className="rounded-xl border border-dashed border-[#d9bea8] bg-[#fffaf2] p-10 text-center">
      <div className="text-lg font-black text-[#2f201b]">No items yet</div>
      <p className="mt-2 text-sm font-semibold text-[#6f5447]">
        Add products in the admin dashboard and they will appear here.
      </p>
      <Link to="/admin/products/new" className="btn-primary mt-5">
        Add Product
      </Link>
    </div>
  );
}
