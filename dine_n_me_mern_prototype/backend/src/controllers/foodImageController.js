import { getFoodImage } from "../services/foodImageService.js";

export async function serveFoodImage(req, res, next) {
  const { file, contentType, stream } = await getFoodImage(req.params.id);
  res.set({
    "Content-Type": contentType,
    "Content-Length": file.length,
    "Cache-Control": "public, max-age=31536000, immutable",
    "Content-Disposition": `inline; filename="food-image.${contentType === "image/jpeg" ? "jpg" : contentType.slice(6)}"`,
    "X-Content-Type-Options": "nosniff"
  });
  stream.once("error", (error) => {
    if (res.headersSent) res.destroy(error);
    else next(error);
  });
  stream.pipe(res);
}
