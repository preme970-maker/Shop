import {
  Building2,
  Camera,
  Globe2,
  Heart,
  Home,
  Mail,
  Menu,
  Search,
  ShoppingBag,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { useCart } from "../context/CartContext.jsx";
import { useSettings } from "../context/SettingsContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";
import { useCustomerAuth } from "../context/CustomerAuthContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";

function CountBadge({ count }) {
  if (!count) return null;
  return (
    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#c64c27] px-1 text-[11px] font-bold text-white">
      {count}
    </span>
  );
}

function displayBusinessName(value) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text || text === "Local Clothing Shop" || text === "Boutique Tunisienne") return "Local Sell Shop";
  return text;
}

function desktopNavClass({ isActive }) {
  return [
    "relative whitespace-nowrap px-2 py-2 text-sm font-extrabold transition hover:text-[#c64c27]",
    isActive ? "text-[#c64c27] after:absolute after:bottom-0 after:left-2 after:right-2 after:h-0.5 after:bg-[#c64c27]" : "text-[#2f201b]",
  ].join(" ");
}

function mobileNavClass({ isActive }) {
  return [
    "relative grid min-h-[64px] place-items-center gap-1 px-1 py-2 text-[11px] font-semibold transition",
    isActive ? "bg-[#c64c27] text-white" : "text-stone-600 hover:bg-orange-50 hover:text-[#c64c27]",
  ].join(" ");
}

function HashScroll() {
  const { hash, pathname } = useLocation();

  useEffect(() => {
    if (!hash) return undefined;
    const id = decodeURIComponent(hash.slice(1));
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [hash, pathname]);

  return null;
}

export default function Layout() {
  const navigate = useNavigate();
  const { totalQty } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { settings } = useSettings();
  const { customer } = useCustomerAuth();
  const { t, lang, setLang, languages } = useI18n();
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [newsletterState, setNewsletterState] = useState("idle");
  const [newsletterError, setNewsletterError] = useState("");
  const businessName = displayBusinessName(settings?.businessName);
  const tagline = settings?.marketTagline || "Local Finds. Real People. Stronger Together.";

  function submitSearch(e) {
    e.preventDefault();
    const q = search.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
  }

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  async function submitNewsletter(e) {
    e.preventDefault();
    setNewsletterError("");
    setNewsletterState("loading");
    try {
      await api("/newsletter", { method: "POST", body: { email } });
      setEmail("");
      setNewsletterState("success");
    } catch (err) {
      setNewsletterError(err.message || "Could not subscribe");
      setNewsletterState("error");
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#fbf6ee] pb-20 text-[#2f201b] md:pb-0">
      <HashScroll />
      <header className="sticky top-0 z-40 border-b border-[#ead8c6] bg-[#fffaf2]/95 shadow-sm backdrop-blur-xl">
        <div className="mx-auto grid max-w-[1400px] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-4 lg:grid-cols-[300px_1fr_auto]">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            {settings?.logoUrl ? (
              <img src={settings.logoUrl} alt="" className="h-14 w-14 rounded-lg object-cover" />
            ) : (
              <span className="grid h-14 w-14 place-items-center rounded-lg border-2 border-[#c64c27] text-[#c64c27]">
                <Building2 className="h-9 w-9" />
              </span>
            )}
            <span className="min-w-0">
              <span className="block truncate font-serif text-3xl font-black leading-none text-[#9f3e20]">
                {businessName}
              </span>
              <span className="hidden truncate text-xs font-bold text-[#6f5447] sm:block">{tagline}</span>
            </span>
          </Link>

          <nav className="hidden items-center justify-center gap-4 lg:flex xl:gap-6">
            <NavLink to="/" className={desktopNavClass}>Home</NavLink>
            <NavLink to="/products" className={desktopNavClass}>Shop</NavLink>
            <Link to="/products" className="whitespace-nowrap px-2 py-2 text-sm font-extrabold text-[#2f201b] transition hover:text-[#c64c27]">
              Categories
            </Link>
            <Link to="/#sellers" className="whitespace-nowrap px-2 py-2 text-sm font-extrabold text-[#2f201b] transition hover:text-[#c64c27]">
              Meet Sellers
            </Link>
            <Link to="/#stories" className="whitespace-nowrap px-2 py-2 text-sm font-extrabold text-[#2f201b] transition hover:text-[#c64c27]">
              Stories
            </Link>
            <Link to="/#how-it-works" className="whitespace-nowrap px-2 py-2 text-sm font-extrabold text-[#2f201b] transition hover:text-[#c64c27]">
              How It Works
            </Link>
          </nav>

          <div className="flex shrink-0 items-center justify-end gap-4">
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setSearchOpen((value) => !value)}
                className="grid place-items-center gap-1 text-xs font-bold text-[#2f201b] hover:text-[#c64c27]"
                aria-expanded={searchOpen}
                aria-controls="desktop-search"
              >
                <Search className="h-6 w-6" />
                Search
              </button>
              {searchOpen ? (
                <form
                  id="desktop-search"
                  onSubmit={submitSearch}
                  className="absolute right-0 top-full mt-3 flex w-[min(360px,80vw)] overflow-hidden rounded-lg border border-[#ead8c6] bg-white shadow-xl"
                >
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    autoFocus
                    className="min-w-0 flex-1 px-4 py-3 text-sm font-semibold outline-none"
                    placeholder="Search clothes, shoes, bags..."
                  />
                  <button type="submit" className="grid w-12 place-items-center text-[#c64c27]" aria-label="Search">
                    <Search className="h-5 w-5" />
                  </button>
                </form>
              ) : null}
            </div>
            <Link to="/wishlist" className="relative hidden place-items-center gap-1 text-xs font-bold text-[#2f201b] hover:text-[#c64c27] md:grid">
              <Heart className="h-6 w-6" />
              Wishlist
              <CountBadge count={wishlistCount} />
            </Link>
            <Link to="/cart" className="relative grid place-items-center gap-1 text-xs font-bold text-[#2f201b] hover:text-[#c64c27]">
              <ShoppingCart className="h-6 w-6" />
              <span className="hidden md:inline">Cart</span>
              <CountBadge count={totalQty} />
            </Link>
            <Link
              to={customer ? "/account" : "/login"}
              className="hidden place-items-center gap-1 text-xs font-bold text-[#2f201b] hover:text-[#c64c27] md:grid"
              title={customer ? customer.email : t("nav.login")}
            >
              <User className="h-6 w-6" />
              {customer ? "Profile" : "Sign In"}
            </Link>
            <div className="hidden items-center rounded-lg border border-[#ead8c6] bg-white p-1 md:flex">
              {languages.map((language) => (
                <button
                  key={language.code}
                  type="button"
                  onClick={() => setLang(language.code)}
                  className={
                    "h-8 rounded-md px-2 text-[11px] font-black transition " +
                    (lang === language.code ? "bg-[#c64c27] text-white" : "text-[#6f5447] hover:bg-orange-50")
                  }
                  aria-label={`${t("lang.label")}: ${language.code.toUpperCase()}`}
                >
                  {language.code.toUpperCase()}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((value) => !value)}
              className="grid h-10 w-10 place-items-center rounded-lg border border-[#ead8c6] lg:hidden"
              aria-label="Menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <form onSubmit={submitSearch} className="border-t border-[#ead8c6] px-4 py-3 md:hidden">
          <label className="relative block">
            <span className="sr-only">Search</span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#ead8c6] bg-white px-4 pr-11 text-sm font-semibold outline-none focus:border-[#c64c27] focus:ring-4 focus:ring-[#c64c27]/10"
              placeholder="Search clothes, shoes, bags..."
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-[#c64c27]"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </button>
          </label>
        </form>

        {mobileMenuOpen ? (
          <div className="border-t border-[#ead8c6] bg-[#fffaf2] px-4 py-4 shadow-lg lg:hidden">
            <nav className="grid gap-1 text-sm font-black text-[#2f201b]">
              {[
                ["Home", "/"],
                [t("nav.shop"), "/products"],
                ["Categories", "/products"],
                ["Meet Sellers", "/#sellers"],
                ["Stories", "/#stories"],
                ["How It Works", "/#how-it-works"],
              ].map(([label, to]) => (
                <Link
                  key={`${label}-${to}`}
                  to={to}
                  onClick={closeMobileMenu}
                  className="rounded-lg px-3 py-3 hover:bg-orange-50 hover:text-[#c64c27]"
                >
                  {label}
                </Link>
              ))}
            </nav>
            <div className="mt-3 flex items-center justify-between rounded-lg border border-[#ead8c6] bg-white p-2">
              <span className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.12em] text-[#6f5447]">
                <Globe2 className="h-4 w-4 text-[#c64c27]" />
                {t("lang.label")}
              </span>
              <div className="flex gap-1">
                {languages.map((language) => (
                  <button
                    key={language.code}
                    type="button"
                    onClick={() => {
                      setLang(language.code);
                      closeMobileMenu();
                    }}
                    className={
                      "h-9 rounded-md px-3 text-xs font-black transition " +
                      (lang === language.code ? "bg-[#c64c27] text-white" : "text-[#6f5447] hover:bg-orange-50")
                    }
                  >
                    {language.code.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-[#fffaf2]">
        <section className="bg-[#c64c27] text-white">
          <form
            onSubmit={submitNewsletter}
            className="mx-auto grid max-w-[1400px] gap-5 px-4 py-7 md:grid-cols-[320px_1fr_260px] md:items-center"
          >
            <div className="flex gap-4">
              <Mail className="h-9 w-9 shrink-0" />
              <div>
                <div className="text-lg font-black">{settings?.newsletterTitle || "Stay in the loop"}</div>
                <p className="mt-1 text-sm font-semibold text-white/85">
                  {settings?.newsletterSubtitle || "Get local deals, seller spotlights, and community updates straight to your inbox."}
                </p>
              </div>
            </div>
            <div>
              <div className="flex overflow-hidden rounded-lg border border-white/60 bg-white">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-w-0 flex-1 px-5 py-3 text-sm font-semibold text-stone-900 outline-none"
                  placeholder="Enter your email address"
                />
                <button type="submit" disabled={newsletterState === "loading"} className="bg-[#b24422] px-8 text-sm font-black text-white hover:bg-[#913719]">
                  {newsletterState === "loading" ? "..." : "Subscribe"}
                </button>
              </div>
              {newsletterState === "success" ? <p className="mt-2 text-xs font-bold text-white">Thanks for subscribing.</p> : null}
              {newsletterState === "error" ? <p className="mt-2 text-xs font-bold text-white">{newsletterError}</p> : null}
            </div>
            <div className="flex items-center gap-4 md:justify-end">
              <span className="font-black">Follow us</span>
              {settings?.socialFacebook ? <a href={settings.socialFacebook} target="_blank" rel="noreferrer" className="font-black">f</a> : <span className="font-black">f</span>}
              {settings?.socialInstagram ? (
                <a href={settings.socialInstagram} target="_blank" rel="noreferrer" aria-label="Instagram">
                  <Camera className="h-6 w-6" />
                </a>
              ) : (
                <Camera className="h-6 w-6" />
              )}
              {settings?.socialTiktok ? <a href={settings.socialTiktok} target="_blank" rel="noreferrer" className="font-black">TikTok</a> : <span className="font-black">TikTok</span>}
            </div>
          </form>
        </section>

        <div className="mx-auto grid max-w-[1400px] gap-8 px-4 py-10 text-sm text-[#6f5447] md:grid-cols-[1.35fr_0.7fr_0.7fr_0.8fr_1fr]">
          <div>
            <Link to="/" className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-lg border-2 border-[#c64c27] text-[#c64c27]">
                <Building2 className="h-8 w-8" />
              </span>
              <span>
                <span className="block font-serif text-2xl font-black text-[#9f3e20]">{businessName}</span>
                <span className="text-xs font-bold">{tagline}</span>
              </span>
            </Link>
          </div>
          <FooterColumn title="Shop" links={["All Products", "Categories", "New Arrivals", "On Sale"]} />
          <FooterColumn title="Company" links={["About Us", "How It Works", "Sellers", "Contact Us"]} />
          <FooterColumn title="Help" links={["FAQs", "Shipping & Delivery", "Returns & Refunds", "Terms & Privacy"]} />
          <div>
            <h3 className="font-black text-[#2f201b]">We&apos;re here for you</h3>
            <p className="mt-3 font-semibold">{settings?.notifyEmail || "hello@localsellshop.com"}</p>
            <p className="mt-3 flex gap-2 font-semibold">
              <Home className="mt-0.5 h-4 w-4 text-[#c64c27]" />
              {settings?.marketLocation || settings?.address || "Serving local communities near you"}
            </p>
            <Link
              to="/admin/login"
              className="mt-4 inline-flex text-xs font-bold uppercase tracking-[0.14em] text-[#8a6c5e] transition hover:text-[#c64c27]"
            >
              Owner Login
            </Link>
          </div>
        </div>
      </footer>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[#ead8c6] bg-[#fffaf2]/95 shadow-[0_-8px_24px_rgba(28,25,23,0.08)] backdrop-blur md:hidden">
        <NavLink to="/" className={mobileNavClass}>
          <Home className="h-5 w-5" />
          Home
        </NavLink>
        <NavLink to="/products" className={mobileNavClass}>
          <ShoppingBag className="h-5 w-5" />
          Shop
        </NavLink>
        <NavLink to="/wishlist" className={mobileNavClass}>
          <Heart className="h-5 w-5" />
          Wishlist
          <CountBadge count={wishlistCount} />
        </NavLink>
        <NavLink to="/cart" className={mobileNavClass}>
          <ShoppingCart className="h-5 w-5" />
          Cart
          <CountBadge count={totalQty} />
        </NavLink>
        <NavLink to={customer ? "/account" : "/login"} className={mobileNavClass}>
          <User className="h-5 w-5" />
          Sign In
        </NavLink>
      </nav>
    </div>
  );
}

function FooterColumn({ title, links }) {
  return (
    <div>
      <h3 className="font-black text-[#2f201b]">{title}</h3>
      <div className="mt-3 grid gap-2">
        {links.map((label) => (
          <Link key={label} to="/products" className="font-semibold hover:text-[#c64c27]">
            {label}
          </Link>
        ))}
      </div>
    </div>
  );
}
