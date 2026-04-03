import { Schema, model } from 'mongoose';

const riderSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    currentLocation: {
      lat: Number,
      lng: Number,
    },
    deviceTokens: { type: [String], default: [] },
  },
  { versionKey: false },
);

export const RiderModel = model('Rider', riderSchema);
