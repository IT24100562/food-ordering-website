export default async function handler(req, res) {
  const [{ default: app }, { connectDatabase }] = await Promise.all([
    import("../backend/src/app.js"),
    import("../backend/src/config/database.js")
  ]);

  await connectDatabase();
  return app(req, res);
}
