import mongoose from "mongoose";
import HttpError from "../utils/httpError.js";

export const FOOD_IMAGE_BUCKET_NAME = "foodImages";

export function getFoodImageBucket() {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    throw new HttpError(503, "Food image storage is unavailable until MongoDB is connected.");
  }

  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: FOOD_IMAGE_BUCKET_NAME
  });
}

export async function removeFoodImageFile(fileId, session) {
  if (!mongoose.isValidObjectId(fileId)) {
    throw new HttpError(500, "A stored food image reference is invalid.");
  }
  const database = mongoose.connection.db;
  if (mongoose.connection.readyState !== 1 || !database) {
    throw new HttpError(503, "Food image storage is unavailable until MongoDB is connected.");
  }

  const objectId = new mongoose.Types.ObjectId(fileId);
  const options = session ? { session } : {};
  await database.collection(`${FOOD_IMAGE_BUCKET_NAME}.files`).deleteOne({ _id: objectId }, options);
  await database.collection(`${FOOD_IMAGE_BUCKET_NAME}.chunks`).deleteMany({ files_id: objectId }, options);
}
