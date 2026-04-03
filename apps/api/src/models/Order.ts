import { Schema, model } from 'mongoose';

const orderItemSchema = new Schema(
  {
    productId: String,
    name: String,
    qty: Number,
    price: Number,
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    _id: { type: String, required: true },
    customerId: { type: String, required: true },
    shopId: { type: String, required: true },
    riderId: { type: String, default: null },
    items: { type: [orderItemSchema], default: [] },
    status: { type: String, required: true },
    paymentMethod: { type: String, required: true },
    paymentStatus: { type: String, required: true },
    totalAmount: { type: Number, required: true },
    deliveryFee: { type: Number, required: true },
    customerLocation: {
      lat: Number,
      lng: Number,
    },
    agentRoutingLog: {
      candidatesConsidered: Number,
      selectedShopReason: String,
      confidence: Number,
    },
    createdAt: { type: String, required: true },
    deliveredAt: { type: String, default: null },
  },
  { versionKey: false },
);

export const OrderModel = model('Order', orderSchema);
