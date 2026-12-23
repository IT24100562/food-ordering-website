import mongoose from "mongoose";
const foodSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, default: "", trim: true, maxlength: 1200 },
  category: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0, validate: Number.isFinite },
  image: { type: String, default: "" },
  imageFileId: { type: mongoose.Schema.Types.ObjectId },
  prepTime: { type: String, default: "20 min", maxlength: 40 },
  spicyLevel: { type: String, default: "None", maxlength: 40 },
  available: { type: Boolean, default: true }
}, { timestamps: true });
foodSchema.index({ name: "text", description: "text" }, { weights: { name: 5, description: 1 } });
export default mongoose.model("Food", foodSchema);
