export const MAX_FOOD_IMAGE_BYTES = 5 * 1024 * 1024;

export const FOOD_IMAGE_TYPES = Object.freeze({
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp"
});

export function isSupportedFoodImage(buffer, contentType) {
  if (!Buffer.isBuffer(buffer) || !FOOD_IMAGE_TYPES[contentType]) return false;

  const isPng = buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg = buffer.length >= 3 &&
    buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isWebp = buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP";

  return (isPng && contentType === "image/png") ||
    (isJpeg && contentType === "image/jpeg") ||
    (isWebp && contentType === "image/webp");
}
