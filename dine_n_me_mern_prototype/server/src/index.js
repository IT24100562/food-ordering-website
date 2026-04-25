import express from "express";
import cors from "cors";
import { categories, menu, restaurant } from "./data/mockData.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (_, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.get("/api/restaurant", (_, res) => {
  res.json(restaurant);
});

app.get("/api/categories", (_, res) => {
  res.json(categories);
});

app.get("/api/menu", (req, res) => {
  const category = req.query.category;
  if (!category || category === "All") {
    return res.json(menu);
  }

  const filtered = menu.filter(
    (item) => item.category.toLowerCase() === String(category).toLowerCase()
  );
  return res.json(filtered);
});

app.get("/api/menu/:id", (req, res) => {
  const item = menu.find((dish) => dish.id === req.params.id);
  if (!item) {
    return res.status(404).json({ message: "Menu item not found" });
  }
  return res.json(item);
});

app.post("/api/checkout/preview", (req, res) => {
  const { items = [] } = req.body;
  const detailedItems = items
    .map(({ id, qty }) => {
      const found = menu.find((dish) => dish.id === id);
      if (!found || !qty) {
        return null;
      }
      return {
        id: found.id,
        name: found.name,
        qty,
        unitPrice: found.price,
        subtotal: found.price * qty
      };
    })
    .filter(Boolean);

  const subtotal = detailedItems.reduce((acc, item) => acc + item.subtotal, 0);
  const serviceCharge = Math.round(subtotal * 0.05);
  const total = subtotal + serviceCharge;

  res.json({
    items: detailedItems,
    subtotal,
    serviceCharge,
    total,
    message: "Prototype checkout preview only. No real payment processing."
  });
});

app.listen(PORT, () => {
  console.log(`Dine n me mock server running on http://localhost:${PORT}`);
});
