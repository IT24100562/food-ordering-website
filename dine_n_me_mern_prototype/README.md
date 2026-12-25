# Dine n me

Dine n me is a MERN restaurant-ordering portfolio application with the existing Epicurean Noir customer experience, a MongoDB-backed menu and order API, protected restaurant administration, guest checkout, cash payment, and an optional PayHere card checkout.

## Architecture

```text
api/
  index.js                       Vercel serverless adapter
backend/
  scripts/                       Admin provisioning and catalogue seed scripts
  src/
    config/                      MongoDB and GridFS configuration
    controllers/                 HTTP request/response handlers
    data/                        Local-development fallback catalogue
    middleware/                  Admin auth, image upload, errors, async wrapper
    models/                      Admin, category, food, coupon, order, payment event
    routes/                      Public, order, payment, and admin endpoints
    services/                    Catalogue, order, payment, admin, and GridFS image logic
    utils/                       Pricing, PayHere signatures, HTTP errors
    validators/                  Checkout and admin input validation
    app.js                       Express middleware and route mounting
    index.js                     Local API entry point
frontend/
  public/                         Existing images and video
  src/
    components/                   Shared cart and layout UI
    context/                      Persistent guest cart
    pages/                        Customer pages, tracking, and admin dashboard
    services/                     Centralized public API client
    styles.css                    Epicurean Noir customer styles
    admin.css                     Responsive admin styles
```

The public catalogue is read from MongoDB when connected. The sample menu is used only as a local-development fallback when MongoDB is unavailable. Use the seed script to create the initial database categories and dishes; production does not silently substitute sample catalogue data.

## Implemented features

- Customer home, searchable menu, categories, dish details, cart, quantity changes, and removal.
- Guest checkout for delivery or pickup, including server-validated contact details and order notes.
- Server-calculated totals, service charge, delivery fee, coupon discounts, duplicate-line consolidation, and per-item quantity limits.
- Cash on delivery and cash at pickup; admin records cash collection only after fulfillment is complete.
- Private order tracking uses a random access code; the database stores only its hash. Checkout requests are idempotent.
- Admin sign-in uses a short-lived JWT in an HttpOnly cookie, CSRF request-header checks, login throttling, and active-admin checks.
- Protected admin pages for food/category CRUD, GridFS image upload, order lifecycle, cash collection, coupon management, and paid-sales/popular-food analytics.
- Admin food-image uploads are limited to JPG/PNG/WebP up to 5 MB and checked against file signatures. Images are stored in the dedicated MongoDB GridFS bucket `foodImages`; public image URLs stream from the API. Legacy external image URLs remain valid until an image is replaced.
- Optional PayHere checkout redirects the customer to PayHere. Payment state changes only after the signed server notification is verified; browser return URLs do not prove payment. PayHere orders cannot enter fulfillment before verified payment.
- Helmet, configured CORS, request-size limits, rate limits, central error handling, MongoDB readiness reporting, and server-side validation.

No card data is collected or stored by this application. Refund requests are not currently exposed in the admin UI. Older orders created before private tracking tokens were added cannot be looked up through the guest tracking endpoint.

## Requirements

- Node.js 20.19 or newer and npm.
- MongoDB Atlas or a local MongoDB replica set. Replica-set support is required for coupon reservations, category renames, and payment-notification transactions.
- MongoDB storage capacity for GridFS food images.
- PayHere merchant credentials and a publicly reachable HTTPS notification URL to enable online payments. PayHere domain approval is required for the merchant secret.

## Setup (PowerShell)

From the project directory:

```powershell
npm.cmd install
npm.cmd run install:all
if (-not (Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
if (-not (Test-Path frontend\.env)) { Copy-Item frontend\.env.example frontend\.env }
```

Set the required backend environment variables in `backend\.env` locally, or in your deployment provider's environment settings. Never commit `.env` files or put server secrets in `VITE_` variables.

Required for the database and admin:

- `MONGODB_URI`
- `JWT_SECRET` (at least 32 characters of cryptographically random data)
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD` (at least 12 characters; use a unique password)
- `CORS_ORIGIN` (comma-separated browser origins when the API is cross-origin)

Provision the initial admin and sample catalogue after MongoDB is configured:

```powershell
npm.cmd run admin:create --prefix backend
npm.cmd run catalogue:seed --prefix backend
```

These commands write to the configured MongoDB database. They are intentionally not run as part of tests or builds.

To generate a JWT signing secret locally without sharing it:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

### Optional external services

To enable PayHere, configure these server-side variables:

- `PAYHERE_MERCHANT_ID`
- `PAYHERE_MERCHANT_SECRET`
- `PAYHERE_SANDBOX` (`true` for sandbox; set `false` for live)
- `PAYHERE_NOTIFY_URL` (public HTTPS URL ending in `/api/payments/payhere/notify`)
- `FRONTEND_URL` (public frontend origin; return and cancel paths are derived from it)

The PayHere merchant secret never leaves the backend. PayHere's live Merchant API refund service also requires separate App ID/App Secret credentials and PayHere IP allowlisting; automatic refunds are not implemented. Vercel's serverless outbound IP configuration must be reviewed with PayHere before enabling that service.

Food image uploads require no separate provider credentials. Authenticated admins can upload JPG/JPEG, PNG, or WebP images up to 5 MB. Files and their metadata are stored in GridFS using the configured MongoDB database; food documents store only the GridFS file ID for newly uploaded images. The API streams images from `/api/food-images/:id`. Existing external image URLs are kept as legacy fallbacks and are not rewritten during this migration.

The frontend displays whether PayHere is configured; cash checkout remains available if it is not.

### Frontend API base

`frontend\.env.example` contains the optional `VITE_API_BASE`. Leave it blank when the frontend and API are deployed together on Vercel. For a separately hosted API, set it to the API origin plus `/api`, and include the frontend origin in backend `CORS_ORIGIN`.

## Development

Run the backend and frontend together:

```powershell
npm.cmd run dev
```

Or use two terminals:

```powershell
npm.cmd run dev:backend
npm.cmd run dev:frontend
```

The local API is `http://localhost:5000`; Vite is `http://localhost:5173`. Vite proxies `/api` requests to the local backend so the browser uses the same origin during development.

## Verification

```powershell
npm.cmd test --prefix backend
npm.cmd run build --prefix frontend
npm.cmd run verify
```

`verify` runs the production frontend build and backend unit tests. Tests cover HTTP routes, server-side pricing, cart input limits, note validation, image signature checks, PayHere signing/notification signatures, and payment-state transitions. Database transactions, full GridFS upload/replacement behavior, and live PayHere callbacks require external services and are not exercised by the test suite.

## API

### Customer

- `GET /api/health`
- `GET /api/restaurant`
- `GET /api/categories`
- `GET /api/menu?category=...&q=...`
- `GET /api/menu/:id`
- `POST /api/checkout/preview`
- `POST /api/orders`
- `GET /api/orders/:id` (requires `X-Order-Tracking-Token`)
- `GET /api/payment-options`
- `POST /api/payments/payhere/checkout`
- `POST /api/payments/payhere/notify` (PayHere server callback)

### Admin (authenticated)

- `POST /api/admin/login`, `GET /api/admin/me`, `POST /api/admin/logout`
- `GET|POST|PATCH|DELETE /api/admin/foods`
- `POST /api/admin/foods/:id/image`
- `GET|POST|PATCH|DELETE /api/admin/categories`
- `GET|POST|PATCH|DELETE /api/admin/coupons`
- `GET /api/admin/orders`
- `PATCH /api/admin/orders/:id/status`
- `POST /api/admin/orders/:id/mark-cash-paid`
- `GET /api/admin/analytics`

## Vercel deployment

The root `vercel.json` builds the Vite frontend and routes `/api/*` to `api/index.js`. Set deployment environment variables in Vercel; do not upload local `.env` files. Configure a public MongoDB replica-set URI with storage available for GridFS images, a strong `JWT_SECRET`, admin setup values for the one-time provisioning process, PayHere values if card checkout is required, and exact production browser origins in `CORS_ORIGIN`.

PayHere notifications cannot reach localhost; use a deployed HTTPS API or an HTTPS tunnel for sandbox verification. Vercel deployment and external-provider credentials have not been exercised from this workspace.
