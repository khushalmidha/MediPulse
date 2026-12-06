import mongoose from "mongoose";

const checkIn = new mongoose.Schema({
  courseKey: { type: String, required: true },
  version: { type: Number, required: true },
  day: { type: Number, required: true },
  date: { type: String, required: true },
  outcome: { type: String, enum: ["practiced", "rested"], required: true },
}, { _id: false });

const careCourseProgress = new mongoose.Schema({
  _id: { type: mongoose.Schema.Types.ObjectId, required: true },
  points: { type: Number, default: 0, min: 0 },
  checkIns: { type: [checkIn], default: [] },
  bonuses: { type: [String], default: [] },
}, { autoIndex: false, autoCreate: false });

export default mongoose.model("CareCourseProgress", careCourseProgress);
