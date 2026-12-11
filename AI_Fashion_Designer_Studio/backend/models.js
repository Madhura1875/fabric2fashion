import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true }
}, { timestamps: true });

const measurementSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  height: Number, bust: Number, waist: Number, hips: Number, shoulder: Number, sleeve: Number, unit: { type: String, default: "cm" }
}, { timestamps: true });

const designSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  title: String, garment: String, fabricColor: String, fabricName: String,
  measurements: mongoose.Schema.Types.Mixed, generatedImage: String, fabricImage: String, fabricParts: mongoose.Schema.Types.Mixed,
  fabricMeters: Number, wasteMeters: Number, notes: String
}, { timestamps: true });

export const User = mongoose.model("User", userSchema);
export const Measurement = mongoose.model("Measurement", measurementSchema);
export const Design = mongoose.model("Design", designSchema);
