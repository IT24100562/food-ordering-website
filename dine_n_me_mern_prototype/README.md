# Dine n me MERN Prototype

Client presentation prototype for a restaurant ordering website.

## Stack
- MongoDB: Skipped intentionally for this prototype
- Express: Mock API server with seeded data
- React + Vite: Frontend application
- Node.js: Runtime

## Project Structure
- `backend/` mock backend endpoints
- `frontend/` React frontend
- `package.json` root scripts to run one or both servers

## Run Locally

### 0) Install dependencies once
```bash
cd dine_n_me_mern_prototype
npm install
npm run install:all
```

### 1) Start backend
```bash
cd dine_n_me_mern_prototype
npm run dev:backend
```
Backend runs on `http://localhost:5000`

### 2) Start frontend
Open a second terminal:
```bash
cd dine_n_me_mern_prototype
npm run dev:frontend
```
Frontend runs on `http://localhost:5173`

### 3) Start both together (optional)
```bash
cd dine_n_me_mern_prototype
npm run dev
```

## Pre-Deploy Check

Run this before pushing to GitHub:

```bash
cd dine_n_me_mern_prototype
npm install
npm run install:all
npm run verify
```

## Vercel Deployment

This repository is configured for full-stack Vercel hosting:

- Frontend: built from `frontend/` (Vite static build)
- Backend API: served by serverless function at `api/index.js`

The frontend API client defaults to:

- local dev: `http://localhost:5000/api`
- production (Vercel): `/api`

Optional environment variable:

- `VITE_API_BASE` (set this only if your API is hosted elsewhere)
- Example file: `frontend/.env.example`

Deploy from the `dine_n_me_mern_prototype` root in Vercel.

## Available API Endpoints
- `GET /api/health`
- `GET /api/restaurant`
- `GET /api/categories`
- `GET /api/menu`
- `GET /api/menu?category=Chef%20Specials`
- `GET /api/menu/:id`
- `POST /api/checkout/preview`

Sample checkout payload:
```json
{
  "items": [
    { "id": "dish-1", "qty": 2 },
    { "id": "dish-4", "qty": 1 }
  ]
}
```

## Notes
- This is a demo-only prototype for client review.
- No authentication, no real payment gateway, and no persistence.
