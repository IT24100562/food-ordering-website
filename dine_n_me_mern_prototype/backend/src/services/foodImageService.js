import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import mongoose from "mongoose";
import Food from "../models/Food.js";
import HttpError from "../utils/httpError.js";
import { FOOD_IMAGE_TYPES, isSupportedFoodImage, MAX_FOOD_IMAGE_BYTES } from "../utils/foodImageTypes.js";
import { getFoodImageBucket, removeFoodImageFile } from "../config/gridfs.js";

function assertUpload(buffer, contentType) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new HttpError(400, "Choose an image to upload.");
  }
  if (buffer.length > MAX_FOOD_IMAGE_BYTES) {
    throw new HttpError(413, "The image must be 5 MB or smaller.");
  }
  if (!isSupportedFoodImage(buffer, contentType)) {
    throw new HttpError(400, "The uploaded file is not a supported image.");
  }
}

async function removeUploadedFile(fileId) {
  try {
    await removeFoodImageFile(fileId);
  } catch (error) {
    console.error("Temporary GridFS image cleanup failed.", error.name);
  }
}

export async function replaceFoodImage(foodId, buffer, contentType) {
  assertUpload(buffer, contentType);
  const food = await Food.findById(foodId);
  if (!food) throw new HttpError(404, "Food item not found.");

  const bucket = getFoodImageBucket();
  const extension = FOOD_IMAGE_TYPES[contentType];
  const upload = bucket.openUploadStream(`${foodId}.${extension}`, {
    metadata: { foodId: String(foodId), contentType }
  });

  try {
    await pipeline(Readable.from([buffer]), upload);
  } catch (error) {
    await removeUploadedFile(upload.id);
    throw error;
  }

  let session;
  let updatedFood;
  try {
    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      const currentFood = await Food.findById(foodId).session(session);
      if (!currentFood) throw new HttpError(404, "Food item not found.");

      const previousFileId = currentFood.imageFileId;
      currentFood.imageFileId = upload.id;
      currentFood.image = "";
      await currentFood.save({ session });

      if (previousFileId && String(previousFileId) !== String(upload.id)) {
        await removeFoodImageFile(previousFileId, session);
      }
      updatedFood = currentFood;
    });
  } catch (error) {
    await removeUploadedFile(upload.id);
    throw error;
  } finally {
    if (session) await session.endSession();
  }

  return updatedFood;
}

export async function getFoodImage(fileId) {
  if (!mongoose.isValidObjectId(fileId)) {
    throw new HttpError(400, "Food image ID is invalid.");
  }

  const bucket = getFoodImageBucket();
  const objectId = new mongoose.Types.ObjectId(fileId);
  const file = await bucket.find({ _id: objectId }).limit(1).next();
  if (!file) throw new HttpError(404, "Food image not found.");

  const contentType = file.metadata?.contentType;
  if (!FOOD_IMAGE_TYPES[contentType]) {
    throw new HttpError(500, "Stored food image metadata is invalid.");
  }

  return {
    file,
    contentType,
    stream: bucket.openDownloadStream(objectId)
  };
}
