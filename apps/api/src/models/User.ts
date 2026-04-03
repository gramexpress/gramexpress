import { Schema, model } from 'mongoose';

const addressSchema = new Schema(
  {
    label: String,
    line1: String,
    line2: String,
    district: String,
    pincode: String,
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true },
    phone: { type: String, required: true, unique: true },
    email: { type: String, default: null, unique: true, sparse: true },
    role: { type: String, required: true },
    preferredLanguage: { type: String, default: 'en' },
    authProvider: { type: String, default: 'phone' },
    firebaseUid: { type: String, default: null, sparse: true },
    deviceTokens: { type: [String], default: [] },
    addresses: { type: [addressSchema], default: [] },
  },
  { versionKey: false },
);

export const UserModel = model('User', userSchema);
