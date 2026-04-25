# Dine n me MERN Prototype

Client presentation prototype for a restaurant ordering website.

## Stack
- MongoDB: Skipped intentionally for this prototype
- Express: Mock API server with seeded data
- React + Vite: Frontend application
- Node.js: Runtime

## Project Structure
- `server/` mock backend endpoints
- `client/` React frontend

## Run Locally

### 1) Start backend
```bash
cd server
npm install
npm run dev
```
Backend runs on `http://localhost:5000`

### 2) Start frontend
Open a second terminal:
```bash
cd client
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`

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
