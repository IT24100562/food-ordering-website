import app from "../backend/src/app.js";
import { connectDatabase } from "../backend/src/config/database.js";

const databaseConnection = connectDatabase();

export default async function handler(req, res) {
  await databaseConnection;
  return app(req, res);
}
