import { createHmac, randomUUID } from 'node:crypto';

import Razorpay from 'razorpay';

import { env } from '../config/env.js';

function getRazorpayClient() {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    return null;
  }

  return new Razorpay({
    key_id: env.RAZORPAY_KEY_ID,
    key_secret: env.RAZORPAY_KEY_SECRET,
  });
}

export function isRazorpayConfigured() {
  return Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
}

export async function createPaymentOrder(payload: {
  amount: number;
  currency: string;
  receipt?: string;
  notes?: Record<string, string>;
}) {
  const client = getRazorpayClient();

  if (!client) {
    return {
      success: true,
      provider: 'razorpay-demo',
      orderId: `razorpay_${randomUUID()}`,
      amount: payload.amount,
      currency: payload.currency,
    } as const;
  }

  const order = await client.orders.create({
    amount: Math.round(payload.amount * 100),
    currency: payload.currency,
    receipt: payload.receipt ?? `receipt_${randomUUID()}`,
    notes: payload.notes,
  });

  return {
    success: true,
    provider: 'razorpay',
    orderId: order.id,
    amount: Number(order.amount) / 100,
    currency: order.currency,
    keyId: env.RAZORPAY_KEY_ID,
  } as const;
}

export function verifyPaymentSignature(payload: {
  orderId: string;
  paymentId: string;
  signature: string;
}) {
  if (!env.RAZORPAY_KEY_SECRET) {
    return true;
  }

  const digest = createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(`${payload.orderId}|${payload.paymentId}`)
    .digest('hex');

  return digest === payload.signature;
}
