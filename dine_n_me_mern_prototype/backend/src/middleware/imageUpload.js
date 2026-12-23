import multer from "multer";
import HttpError from "../utils/httpError.js";
import {
  FOOD_IMAGE_TYPES,
  isSupportedFoodImage,
  MAX_FOOD_IMAGE_BYTES
} from "../utils/foodImageTypes.js";

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FOOD_IMAGE_BYTES, files: 1 },
  fileFilter(_req, file, callback) {
    if (!FOOD_IMAGE_TYPES[file.mimetype]) {
      callback(new HttpError(400, "Upload a JPG, PNG, or WebP image."));
      return;
    }
    callback(null, true);
  }
}).single("image");

export function validateImageBuffer(req, _res, next) {
  const buffer = req.file?.buffer;
  if (!buffer) return next(new HttpError(400, "Choose an image to upload."));
  if (!isSupportedFoodImage(buffer, req.file.mimetype)) {
    return next(new HttpError(400, "The uploaded file is not a supported image."));
  }
  next();
}
