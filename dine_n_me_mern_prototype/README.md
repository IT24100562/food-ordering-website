# Dine n me

Full-stack food-ordering application using React, Vite, Express, and MongoDB. The frontend keeps the existing dark Epicurean Noir visual direction.

## Project layout

```text
api/                         Vercel serverless API adapter
backend/
  src/
    config/                  MongoDB connection and runtime configuration
    controllers/             HTTP request/response handlers
    data/                    Static restaurant and menu catalogue
    middleware/              Async and centralized error handling
    models/                  Mongoose persistence models
    routes/                  Express endpoint definitions
    services/                Menu and order business logic
    utils/                   Pricing and HTTP error helpers
    validators/              Request validation and unit tests
    app.js                   Express application and middleware
    index.js                 Local API server entry point
frontend/
  public/                    Public images, video, and favicon
  src/
    components/
      cart/                  Cart line items
      layout/                Shared site header and footer
    context/                 Persistent shared cart state
    pages/                   Home, menu, item, cart, checkout, confirmation
    services/                Centralized API client
    utils/                   Shared display helpers
    App.jsx                  Frontend route tree
    main.jsx                 React entry point
    styles.css               Epicurean Noir global styling
```

## Features

- Restaurant home, category-filtered menu, and menu-item detail pages.
- Shared cart with browser persistence, quantity changes, and item removal.
- Delivery or pickup checkout with contact/address validation.
- Server-calculated order totals; submitted prices and totals are never trusted.
- MongoDB-backed order creation and confirmation lookup.
- Health endpoint, configurable CORS, security headers, request-size limit, and centralized API errors.
- No payment gateway and no collection of card data.

The menu catalogue currently lives in `backend/src/data/mockData.js`; orders are stored in MongoDB. Order placement is explicitly unavailable unless MongoDB is connected. The preview endpoint can calculate a checkout estimate without saving an order.

## Requirements and setup

- Node.js 20.19 or newer and npm.
- MongoDB running locally or a MongoDB connection string for order persistence.

From PowerShell at the project root:

```powershell
npm.cmd install
npm.cmd run install:all
if (-not (Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
if (-not (Test-Path frontend\.env)) { Copy-Item frontend\.env.example frontend\.env }
```

Edit `backend\.env` and set `MONGODB_URI` to your own MongoDB connection string. The example uses a local MongoDB database at `mongodb://127.0.0.1:27017/dine_n_me`. Keep real environment files private; `.env` files are ignored by Git.

`frontend\.env` may remain unchanged for local development. Set `VITE_API_BASE` only when the API is hosted at a different base URL; the local default is `http://localhost:5000/api`.

## Development

Run both applications together:

```powershell
npm.cmd run dev
```

Or run in separate terminals:

```powershell
npm.cmd run dev:backend
npm.cmd run dev:frontend
```

The API listens on `http://localhost:5000`; Vite serves the frontend on `http://localhost:5173`.

## Verification

```powershell
npm.cmd run verify
npm.cmd test --prefix backend
```

`verify` runs the production frontend build and backend unit tests. To check API health, open `http://localhost:5000/api/health`; the response reports whether MongoDB is connected.

## Environment variables

### Backend (`backend/.env`)

| Variable | Purpose |
| --- | --- |
| `PORT` | Local API port (defaults to `5000`) |
| `NODE_ENV` | Runtime environment |
| `MONGODB_URI` | MongoDB connection string required for persisted orders |
| `CORS_ORIGIN` | Comma-separated allowed browser origins; local Vite origin is allowed in development |

### Frontend (`frontend/.env`)

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE` | Optional API base URL; local and same-origin defaults are provided |

Only `VITE_` variables are included in the frontend bundle. Never put secrets in frontend environment variables.

## API endpoints

- `GET /api/health`
- `GET /api/restaurant`
- `GET /api/categories`
- `GET /api/menu?category=Chef%20Specials`
- `GET /api/menu/:id`
- `POST /api/checkout/preview`
- `POST /api/orders`
- `GET /api/orders/:id`

Order submission accepts menu item IDs and quantities plus customer contact, fulfillment, and notes. All prices, service charges, delivery fees, and totals are resolved or calculated on the server.
