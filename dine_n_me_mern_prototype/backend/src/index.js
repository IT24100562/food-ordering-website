import app from "./app.js";
const PORT = process.env.PORT || 5000;

if (process.env.VERCEL !== "1") {
  app.listen(PORT, () => {
    console.log(`Dine n me mock server running on http://localhost:${PORT}`);
  });
}
