import { Schema, model } from 'mongoose';

const shopSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true },
    ownerName: { type: String, required: true },
    phone: { type: String, required: true },
    type: { type: String, required: true },
    area: { type: String, required: true },
    addressLine1: { type: String, required: true },
    addressLine2: { type: String, default: '' },
    district: { type: String, required: true },
    pincode: { type: String, required: true },
    location: {
      lat: Number,
      lng: Number,
    },
    isOpen: { type: Boolean, default: true },
    rating: Number,
    onboardedVia: String,
    accentColor: String,
    description: String,
    offer: String,
    imageUrl: String,
    approvalStatus: { type: String, default: 'pending' },
    ownerUserId: String,
    deviceTokens: { type: [String], default: [] },
  },
  { versionKey: false },
);

export const ShopModel = model('Shop', shopSchema);
