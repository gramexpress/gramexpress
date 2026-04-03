import { Schema, model } from 'mongoose';

const riderSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    age: { type: Number, required: true },
    vehicleType: { type: String, required: true },
    photoUrl: String,
    isActive: { type: Boolean, default: true },
    currentLocation: {
      lat: Number,
      lng: Number,
    },
    approvalStatus: { type: String, default: 'pending' },
    serviceRadiusKm: { type: Number, default: 10 },
    maxServiceRadiusKm: { type: Number, default: 17 },
    deviceTokens: { type: [String], default: [] },
  },
  { versionKey: false },
);

export const RiderModel = model('Rider', riderSchema);
