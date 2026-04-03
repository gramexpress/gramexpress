import { Schema, model } from 'mongoose';

const productSchema = new Schema(
  {
    _id: { type: String, required: true },
    shopId: { type: String, required: true },
    name: { type: String, required: true },
    subtitle: { type: String, required: true },
    category: { type: String, required: true },
    unit: { type: String, required: true },
    price: { type: Number, required: true },
    stock: { type: Number, required: true },
    color: { type: String, required: true },
    tag: String,
    imageUrl: String,
  },
  { versionKey: false },
);

export const ProductModel = model('Product', productSchema);
