import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

const NAV = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/products", label: "Products" },
  { to: "/admin/orders", label: "Orders" },
  { to: "/admin/categories", label: "Categories" },
  { to: "/admin/coupons", label: "Coupons" },
  { to: "/admin/reviews", label: "Reviews" },
  { to: "/admin/users", label: "Admins", ownerOnly: true },
  { to: "/admin/settings", label: "Settings", ownerOnly: true },
];

export default function AdminLayout() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
          <Link to="/admin" className="text-base font-semibold">
            Admin · Local Clothing Shop
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <Link to="/" className="text-neutral-600 hover:text-ink">View site</Link>
            <span className="text-neutral-400">|</span>
            <span className="text-neutral-600">{admin?.username}</span>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate("/admin/login", { replace: true });
              }}
              className="text-neutral-600 hover:text-ink"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-6 grid md:grid-cols-[200px_1fr] gap-6">
        <nav className="space-y-1 text-sm">
          {NAV.filter((item) => !item.ownerOnly || admin?.role === "owner").map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                "block rounded-lg px-3 py-2 " +
                (isActive ? "bg-ink text-white" : "text-neutral-700 hover:bg-neutral-100")
              }
            >
              {item.label}
            </NavLink>
          ))}
          {admin?.role ? (
            <div className="px-3 pt-2 text-[10px] uppercase tracking-wider text-neutral-400">
              Role: {admin.role}
            </div>
          ) : null}
        </nav>
        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
