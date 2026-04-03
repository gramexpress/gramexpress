import Constants from 'expo-constants';
import { NativeModules, Platform } from 'react-native';
import { io } from 'socket.io-client';

import type {
  AppUser,
  IntentPreview,
  Order,
  PaymentMethod,
  Product,
  Rider,
  Shop,
} from '../types/models';

function normalizeApiUrl(value: string) {
  const trimmed = value.replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

function inferHostFromRuntime() {
  const scriptUrl: string | undefined = NativeModules.SourceCode?.scriptURL;

  if (scriptUrl) {
    const match = scriptUrl.match(/https?:\/\/([^/:]+)/i);

    if (match?.[1]) {
      return match[1];
    }
  }

  const hostUri = Constants.expoConfig?.hostUri;

  if (hostUri) {
    return hostUri.split(':')[0];
  }

  if (Platform.OS === 'android') {
    return '10.0.2.2';
  }

  return 'localhost';
}

export const apiBaseUrl = normalizeApiUrl(
  process.env.EXPO_PUBLIC_API_URL ?? `http://${inferHostFromRuntime()}:3000`,
);

function toShopTypeLabel(type: string) {
  if (type === 'kirana') {
    return 'Groceries';
  }

  if (type === 'medical') {
    return 'Medicines';
  }

  if (type === 'bakery') {
    return 'Bakery';
  }

  return type;
}

function mapShop(payload: any, products: Product[] = []): Shop {
  return {
    id: payload.id ?? payload._id,
    name: payload.name,
    type: toShopTypeLabel(payload.type),
    area: payload.area,
    etaMinutes: payload.etaMinutes ?? 15,
    distanceKm: payload.distanceKm ?? 0,
    rating: payload.rating,
    accentColor: payload.accentColor,
    description: payload.description,
    offer: payload.offer,
    products,
  };
}

function mapProduct(payload: any): Product {
  return {
    id: payload.id ?? payload._id,
    shopId: payload.shopId,
    name: payload.name,
    subtitle: payload.subtitle,
    category: payload.category,
    price: payload.price,
    unit: payload.unit,
    stock: payload.stock,
    tag: payload.tag,
    color: payload.color,
  };
}

function mapUser(payload: any): AppUser {
  return {
    id: payload.id ?? payload._id,
    name: payload.name,
    phone: payload.phone,
    email: payload.email,
    preferredLanguage: payload.preferredLanguage ?? 'en',
    authProvider: payload.authProvider,
    addresses: payload.addresses ?? [],
  };
}

function mapOrder(payload: any): Order {
  return {
    id: payload.id ?? payload._id,
    customerId: payload.customerId,
    shopId: payload.shopId,
    riderId: payload.riderId,
    items: payload.items,
    status: payload.status,
    paymentMethod: payload.paymentMethod,
    paymentStatus: payload.paymentStatus,
    totalAmount: payload.totalAmount,
    deliveryFee: payload.deliveryFee,
    createdAt: payload.createdAt,
    deliveredAt: payload.deliveredAt,
    agentRoutingLog: payload.agentRoutingLog,
  };
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error ?? 'API request failed.');
  }

  return payload as T;
}

export async function sendOtp(phone: string) {
  return apiRequest<{ verificationId: string; demoOtp: string; message: string }>(
    '/auth/send-otp',
    {
      method: 'POST',
      body: JSON.stringify({ phone }),
    },
  );
}

export async function signInWithPhone(phone: string, preferredLanguage: 'en' | 'kn') {
  const payload = await apiRequest<{ token: string; user: any; message: string }>(
    '/auth/phone/direct',
    {
      method: 'POST',
      body: JSON.stringify({ phone, preferredLanguage }),
    },
  );

  return {
    token: payload.token,
    user: mapUser(payload.user),
  };
}

export async function sendEmailOtp(email: string) {
  return apiRequest<{ verificationId: string; demoOtp: string; message: string }>(
    '/auth/email/send-otp',
    {
      method: 'POST',
      body: JSON.stringify({ email }),
    },
  );
}

export async function verifyEmailOtp(
  verificationId: string,
  email: string,
  otp: string,
  preferredLanguage: 'en' | 'kn',
) {
  const payload = await apiRequest<{ token: string; user: any }>(
    '/auth/email/verify-otp',
    {
      method: 'POST',
      body: JSON.stringify({ verificationId, email, otp, preferredLanguage }),
    },
  );

  return {
    token: payload.token,
    user: mapUser(payload.user),
  };
}

export async function signInWithGoogle(email: string, preferredLanguage: 'en' | 'kn') {
  const payload = await apiRequest<{ token: string; user: any; message: string }>(
    '/auth/google',
    {
      method: 'POST',
      body: JSON.stringify({ email, preferredLanguage }),
    },
  );

  return {
    token: payload.token,
    user: mapUser(payload.user),
  };
}

export async function verifyOtp(verificationId: string, phone: string, otp: string) {
  const payload = await apiRequest<{ token: string; user: any }>('/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ verificationId, phone, otp }),
  });

  return {
    token: payload.token,
    user: mapUser(payload.user),
  };
}

export async function fetchNearbyShops() {
  const payload = await apiRequest<{ shops: any[] }>('/shops/nearby');
  return payload.shops.map((shop) => mapShop(shop));
}

export async function fetchShopDetails(shopId: string) {
  const payload = await apiRequest<{ shop: any; products: any[] }>(`/shops/${shopId}/products`);
  const products = payload.products.map(mapProduct);
  return {
    shop: mapShop(payload.shop, products),
    products,
  };
}

export async function createCustomerOrder(input: {
  customerId: string;
  paymentMethod: PaymentMethod;
  customerLocation: { lat: number; lng: number };
  items: Array<{ productId: string; qty: number }>;
}) {
  const payload = await apiRequest<{ order: any }>('/orders', {
    method: 'POST',
    body: JSON.stringify(input),
  });

  return mapOrder(payload.order);
}

export async function fetchOrders(customerId: string) {
  const payload = await apiRequest<{ orders: any[] }>(
    `/orders?customerId=${encodeURIComponent(customerId)}`,
  );
  return payload.orders.map(mapOrder);
}

export async function fetchOrder(orderId: string) {
  const payload = await apiRequest<{ order: any; shop: any; rider: any }>(`/orders/${orderId}`);
  return {
    order: mapOrder(payload.order),
    shop: payload.shop ? mapShop(payload.shop) : null,
    rider: payload.rider
      ? ({
          id: payload.rider.id ?? payload.rider._id,
          name: payload.rider.name,
          phone: payload.rider.phone,
        } satisfies Rider)
      : null,
  };
}

export async function parseOrderIntent(text: string) {
  return apiRequest<IntentPreview>('/agent/parse-intent', {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}

export async function getSupportReply(message: string, context?: { orderId?: string; status?: string }) {
  return apiRequest<{ response: string; escalated: boolean; confidence: number }>(
    '/agent/support',
    {
      method: 'POST',
      body: JSON.stringify({ message, context }),
    },
  );
}

export function connectOrderSocket(orderId: string, onStatusChange: () => void) {
  const socket = io(apiBaseUrl.replace(/\/api$/, ''), {
    transports: ['websocket'],
  });

  socket.on('connect', () => {
    socket.emit('join-order', orderId);
  });
  socket.on('order:update', onStatusChange);

  return () => {
    socket.disconnect();
  };
}
