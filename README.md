# Local Clothing Shop — MERN MVP

A small, modern clothing store for a single local zone. Customers browse, filter, pick size/color, then choose **home delivery** (within selected areas) or **pickup at store** — payment is **cash only** in both cases. The owner gets a clean admin dashboard to manage products, orders, categories, and store settings.

Stack:

- **Frontend:** React 18 + Vite + Tailwind CSS, React Router
- **Backend:** Node.js + Express, Mongoose, JWT auth, Zod validation
- **Database:** MongoDB
- **Auth:** JWT for the admin (single-admin MVP, easy to extend)

```
local-clothing-shop/
├── backend/        # Express API (products, orders, categories, settings, auth)
├── frontend/       # React storefront + admin dashboard
└── README.md
```

## 1. Prerequisites

- Node.js 22+ (the current security/image dependencies require modern Node; tested on Node 24)
- MongoDB 6+ running locally (or any mongo URI you can reach)
  - Easy local option: `docker run -d --name mongo -p 27017:27017 mongo:7`

## 2. First-time setup

From the project root:

```bash
# install all deps (backend + frontend)
npm run install:all

# configure backend env
cp backend/.env.example backend/.env
# edit backend/.env and set a random JWT_SECRET plus an ADMIN_PASSWORD of 15+ characters
# generate a JWT secret with:
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# seed sample categories, products, settings, and the default admin user
npm run seed
```

The seed creates an admin user with the credentials defined in `backend/.env`.
The API refuses to start with a missing/weak JWT secret, a missing admin password,
or the old `admin123` password. On first server start, if no admin exists yet, the
same bootstrap will run automatically.

### Optional local MongoDB Atlas connection

To use Atlas locally without placing credentials in `backend/.env`, create an
ignored `atlas-credentials.env` file in the project root with `MONGODB_URI`.
The backend, seed script, and password-reset script load it before
`backend/.env`; this file is deliberately ignored by Git. Atlas must permit
your current IP address and your network must be able to resolve its DNS SRV
record.

If Node is configured with a broken local DNS proxy, set
`MONGODB_DNS_SERVERS=1.1.1.1,1.0.0.1` in `backend/.env` (or in your hosting
environment). This changes DNS only for the Node process, not for the computer.

## 3. Run the app (two terminals)

```bash
# terminal 1 — API on http://localhost:4000
npm run dev:backend

# terminal 2 — storefront + admin on http://localhost:5173
npm run dev:frontend
```

The Vite dev server proxies `/api/*` to the backend so the frontend doesn't
need a separate base URL during development.

- Storefront: http://localhost:5173
- Admin login: http://localhost:5173/admin/login (use the credentials in `backend/.env`)

Run all local verification checks with:

```bash
npm test
npm run audit
```

If you change `ADMIN_PASSWORD` after the owner account already exists, apply it
to that account with `npm --prefix backend run admin:reset-password`.

## 4. What's included

### Customer side

- Home page with hero banner, category grid, featured products, new arrivals
- Product list with filters: search, category, price range, size, color, sort, "available only"
- Product detail with image gallery, size/color picker, **per-variant stock** (out-of-stock combos disabled in the picker), stock messages, reviews + ratings, mobile sticky add-to-cart bar
- Wishlist — tap the heart on any card or product page; saved to `localStorage`, dedicated `/wishlist` route
- Cart (persisted to `localStorage`)
- Checkout with **cash on delivery** (delivery within configured areas / radius) **or** **cash at pickup**, optional coupon code, optional email for confirmation
- Order success page with order ID and a **one-tap WhatsApp button** that opens a pre-filled message to the store
- **Customer accounts**: register / login / `/account` page with profile + order history. Orders placed while logged in auto-link to the account; guest checkout still works.
- **i18n** with English / Français / العربية, full RTL support, language toggle in the header (persists across sessions).

### Admin side

- Login (JWT in `localStorage`)
- **Roles**: `owner` (full access — settings, admin user management) and `staff` (everything except settings + admins). The first admin created is an owner. Owners create staff via Admin → Admins.
- Dashboard: new orders, all-time orders, delivered revenue, low-stock count, **30-day orders + revenue sparklines**, **top sellers**, low-stock list, recent orders
- Products: list, add, edit, delete, toggle availability, manage sizes/colors/images/stock/featured/new, **per-variant stock editor** (auto-build a size × color grid), tags — **drag-and-drop image upload** (local disk by default, Cloudinary if configured)
- **CSV import** — paste or upload a CSV from Admin → Products → Import CSV. Required columns: `name`, `price`. Optional: `slug`, `description`, `category`, `sizes`, `colors`, `images`, `stock`, `oldPrice`, `featured`, `new`, `tags`. Use `|` to separate multiple values.
- Orders: list, filter by status, expand or open a dedicated detail page, update status across the lifecycle, quick-call/WhatsApp links, **printable receipt page**, distance-from-store badge when distance check is on, **private admin notes** + **activity log** (every status change and notes update is recorded with timestamp + author).
- Categories: inline add/edit/delete, toggle active
- **Coupons**: percent or fixed off, optional minimum subtotal, expiry, max-uses cap
- **Reviews moderation**: approve / hide / delete customer reviews
- **Admins** (owner-only): create staff/owner users, reset passwords, change roles, delete (the last owner is protected)
- Settings (owner-only): business info, hero, delivery areas, delivery fee, delivery/pickup toggles, distance-based delivery, low-stock threshold, **theme (primary + accent color)**, **logo URL**, social links, optional **notification email** for new orders

## 5. Order lifecycle

```
new → confirmed → preparing → out_for_delivery → delivered
                                              ↘ cancelled (any time)
```

Stock is decremented when an order is placed and **restocked automatically** when the
admin moves an order to `cancelled`.

## 6. Delivery rules

Two layers, configurable from Admin → Settings:

1. **Area allow-list** — customer must pick a city/area from the list at checkout. Leave the list empty to skip this check entirely.
2. **Distance check (optional)** — turn on `useDistanceCheck`, set the store's `storeLat` / `storeLng` and `deliveryRadiusKm`. The backend will geocode the customer's address through OpenStreetMap **Nominatim** (free, no API key) and reject the order if it's outside the radius. The geo coordinates and computed distance are stored on the order so admins see "~12.4 km from store" when reviewing it.

Delivery fee is added on top of the cart subtotal. Pickup is always free.

## 7. Environment variables (backend)

| Variable | Default | Notes |
|----------|---------|-------|
| `PORT` | `4000` | API port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/local_clothing_shop` | Mongo connection string |
| `JWT_SECRET` | _(required)_ | Random secret of at least 32 characters |
| `ADMIN_USERNAME` | `admin` | Created on first boot if missing |
| `ADMIN_PASSWORD` | _(required)_ | At least 15 characters; `admin123` is rejected |
| `CORS_ORIGIN` | `http://localhost:5173` | Comma-separated list of allowed origins |
| `PUBLIC_BASE_URL` | `http://localhost:4000` | Used to generate URLs for locally-stored uploads |
| `CLOUDINARY_URL` | _(unset)_ | If set, image uploads are pushed to Cloudinary instead of local disk |
| `GEOCODER_USER_AGENT` | `local-clothing-shop/0.1 ...` | Sent with Nominatim requests; please put a real contact email here |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | _(unset)_ | If all are set, customers get an order-confirmation email and the address in Settings → "notification email" gets a "new order" ping |

## 8. API overview

Public:

- `GET  /api/health` â€” returns HTTP 200 only when the API's MongoDB connection is ready; use it for load-balancer and uptime checks
- `GET  /api/settings`
- `GET  /api/categories`
- `GET  /api/products` — supports `q`, `category`, `size`, `color`, `minPrice`, `maxPrice`, `available`, `featured`, `sort`, `page`, `limit`
- `GET  /api/products/:slug`
- `POST /api/orders` — place an order (with optional `couponCode`)
- `GET  /api/reviews/product/:slug`
- `POST /api/reviews/product/:slug`
- `POST /api/coupons/validate` — pre-check a coupon code at checkout
- `GET  /uploads/<file>` — locally-stored uploaded images (only when not using Cloudinary)

Admin (require `Authorization: Bearer <token>`):

- `POST   /api/auth/login`
- `GET    /api/auth/me`
- `GET    /api/products/by-id/:id`
- `POST   /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`
- `POST   /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id`
- `GET    /api/orders`, `GET /api/orders/:id`, `PATCH /api/orders/:id/status`
- `PUT    /api/settings`
- `GET    /api/coupons`, `POST /api/coupons`, `PUT /api/coupons/:id`, `DELETE /api/coupons/:id`
- `GET    /api/reviews`, `PATCH /api/reviews/:id`, `DELETE /api/reviews/:id`
- `POST   /api/uploads` — multipart `image` field, returns `{ url, provider }`
- `GET    /api/analytics/dashboard` — last-30-days, top sellers, low stock, status breakdown

## 9. Suggested next upgrades

- Server-side WhatsApp confirmation via the WhatsApp Cloud API or Twilio (the current build gives the **customer** a one-tap `wa.me` link; this would push a message to *you* automatically when a new order lands)
- SMS confirmation (Twilio)
- More granular analytics (revenue by category, AOV, conversion)
- Barcode / SKU scanning for stock checks
- Customer-side i18n for product descriptions (currently UI text is translated; product names stay as entered)

## 10. Production notes

- Start from `backend/.env.production.example` for deployment values.
- Set `NODE_ENV=production`, a real `JWT_SECRET`, a strong `ADMIN_PASSWORD`, real `CORS_ORIGIN`, real `PUBLIC_BASE_URL`, and a real `GEOCODER_USER_AGENT` contact before launch.
- If an owner already exists in MongoDB, changing `ADMIN_PASSWORD` only affects future bootstrap runs; reset the owner password from the Admins screen or update the database before going live.
- Put the API behind HTTPS (Caddy / Nginx / Cloudflare).
- Configure MongoDB with a least-privilege application user, private network access, automatic backups, and no public database exposure.
- Use HTTPS-only asset and social URLs in Settings; the API rejects unsafe URL schemes and plain HTTP remote assets.
- JWTs are bearer tokens stored in browser local storage for this SPA. Keep the provided CSP and dependency controls in place; a future cookie-auth migration must add CSRF protection at the same time.
- Configure rate limiting with a shared store (for example Redis) when running more than one API instance; the built-in in-memory limiter is per instance.
- Build the frontend with `npm run build:frontend` — the static `frontend/dist/` can be served by any static host (Nginx, Vercel, Netlify) and pointed at the API via `VITE_API_BASE`.
- Add proper backups for MongoDB.

### Container deployment

The repository includes production Dockerfiles for both services. Build the API
with the `backend/` directory as its build context, and supply its environment
variables through your host's secret manager (never copy `.env` into an image):

```bash
docker build -t local-shop-api ./backend
docker run --env-file backend/.env.production -p 4000:4000 local-shop-api
```

If using local uploads instead of Cloudinary, mount persistent storage at
`/app/uploads`; otherwise product images disappear when a container is replaced.

Build the storefront separately. Set `VITE_API_BASE=/api` only when your web
server proxies `/api` to the API on the same public domain. Otherwise set it to
the full HTTPS API URL, including `/api`:

```bash
docker build --build-arg VITE_API_BASE=https://api.your-shop-domain.com/api -t local-shop-web ./frontend
docker run -p 8080:80 \
  -e CSP_CONNECT_SRC=https://api.your-shop-domain.com \
  local-shop-web
```

The frontend Nginx configuration includes SPA route fallback and a Content
Security Policy. `CSP_CONNECT_SRC` is empty for a same-domain `/api` proxy;
when the API is on another domain, set it to that exact HTTPS origin as shown
above. Configure HTTPS, an API reverse proxy (when using a same-domain
deployment), logs, and monitoring at your hosting edge.

## License

MIT — do whatever you want with it.
