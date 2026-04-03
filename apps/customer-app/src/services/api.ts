import Constants from 'expo-constants';
import { NativeModules, Platform } from 'react-native';
import { io } from 'socket.io-client';

import type {
  AppSession,
  AppUser,
  IntentPreview,
  Order,
  PaymentMethod,
  Product,
  Rider,
  RiderProfile,
  Shop,
  ShopProfile,
  VehicleType,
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

function mapUser(payload: any): AppUser {
  return {
    id: payload.id ?? payload._id,
    name: payload.name,
    phone: payload.phone,
    email: payload.email,
    role: payload.role ?? 'customer',
    preferredLanguage: payload.preferredLanguage ?? 'en',
    authProvider: payload.authProvider,
    currentLocation: payload.currentLocation,
    addresses: payload.addresses ?? [],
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
    imageUrl: payload.imageUrl,
  };
}

function mapShop(payload: any, products: Product[] = []): Shop {
  return {
    id: payload.id ?? payload._id,
    name: payload.name,
    type: toShopTypeLabel(payload.type),
    area: payload.area,
    addressLine1: payload.addressLine1,
    addressLine2: payload.addressLine2,
    district: payload.district,
    pincode: payload.pincode,
    etaMinutes: payload.etaMinutes ?? 15,
    distanceKm: payload.distanceKm ?? 0,
    rating: payload.rating ?? 0,
    accentColor: payload.accentColor ?? '#2D6A4F',
    description: payload.description ?? '',
    offer: payload.offer ?? '',
    imageUrl: payload.imageUrl,
    approvalStatus: payload.approvalStatus,
    products,
  };
}

function mapShopProfile(payload: any): ShopProfile {
  return {
    id: payload.id ?? payload._id,
    name: payload.name,
    ownerName: payload.ownerName,
    phone: payload.phone,
    type: payload.type,
    area: payload.area,
    addressLine1: payload.addressLine1,
    addressLine2: payload.addressLine2,
    district: payload.district,
    pincode: payload.pincode,
    isOpen: payload.isOpen,
    rating: payload.rating ?? 0,
    accentColor: payload.accentColor ?? '#2D6A4F',
    description: payload.description ?? '',
    offer: payload.offer ?? '',
    imageUrl: payload.imageUrl,
    approvalStatus: payload.approvalStatus ?? 'pending',
  };
}

function mapRiderProfile(payload: any): RiderProfile {
  return {
    id: payload.id ?? payload._id,
    name: payload.name,
    phone: payload.phone,
    age: payload.age ?? 21,
    vehicleType: payload.vehicleType ?? 'petrol',
    photoUrl: payload.photoUrl,
    isActive: payload.isActive ?? false,
    currentLocation: payload.currentLocation,
    approvalStatus: payload.approvalStatus ?? 'pending',
    serviceRadiusKm: payload.serviceRadiusKm ?? 10,
    maxServiceRadiusKm: payload.maxServiceRadiusKm ?? 17,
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
    shop: payload.shop ?? null,
    customerLocation: payload.customerLocation,
    agentRoutingLog: payload.agentRoutingLog,
  };
}

function buildShopOwnerSession(payload: { token: string; shop: any; user?: any }): AppSession {
  const shopProfile = mapShopProfile(payload.shop);

  return {
    token: payload.token,
    user: payload.user
      ? mapUser(payload.user)
      : {
          id: payload.user?.id ?? shopProfile.id,
          name: shopProfile.ownerName,
          phone: shopProfile.phone,
          role: 'shop_owner',
          preferredLanguage: 'en',
          addresses: [
            {
              label: 'Store',
              line1: shopProfile.addressLine1,
              line2: shopProfile.addressLine2,
              district: shopProfile.district,
              pincode: shopProfile.pincode,
            },
          ],
        },
    shopProfile,
    riderProfile: null,
  };
}

function buildRiderSession(payload: { token: string; rider: any }): AppSession {
  const riderProfile = mapRiderProfile(payload.rider);

  return {
    token: payload.token,
    user: {
      id: riderProfile.id,
      name: riderProfile.name,
      phone: riderProfile.phone,
      role: 'rider',
      preferredLanguage: 'en',
      addresses: [],
    },
    shopProfile: null,
    riderProfile,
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

export async function verifyOtp(verificationId: string, phone: string, otp: string) {
  const payload = await apiRequest<{ token: string; user: any }>('/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ verificationId, phone, otp }),
  });

  return {
    token: payload.token,
    user: mapUser(payload.user),
    shopProfile: null,
    riderProfile: null,
  } satisfies AppSession;
}

export async function signInWithPhone(phone: string, preferredLanguage: 'en' | 'kn') {
  const payload = await apiRequest<{ token: string; user: any }>('/auth/phone/direct', {
    method: 'POST',
    body: JSON.stringify({ phone, preferredLanguage }),
  });

  return {
    token: payload.token,
    user: mapUser(payload.user),
    shopProfile: null,
    riderProfile: null,
  } satisfies AppSession;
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
    shopProfile: null,
    riderProfile: null,
  } satisfies AppSession;
}

export async function signInWithGoogle(email: string, preferredLanguage: 'en' | 'kn') {
  const payload = await apiRequest<{ token: string; user: any }>('/auth/google', {
    method: 'POST',
    body: JSON.stringify({ email, preferredLanguage }),
  });

  return {
    token: payload.token,
    user: mapUser(payload.user),
    shopProfile: null,
    riderProfile: null,
  } satisfies AppSession;
}

export async function registerCustomer(input: {
  name: string;
  phone: string;
  email?: string;
  preferredLanguage: 'en' | 'kn';
  address: {
    label: string;
    line1: string;
    line2: string;
    district: string;
    pincode: string;
  };
}) {
  const payload = await apiRequest<{ token: string; user: any }>('/register/customer', {
    method: 'POST',
    body: JSON.stringify(input),
  });

  return {
    token: payload.token,
    user: mapUser(payload.user),
    shopProfile: null,
    riderProfile: null,
  } satisfies AppSession;
}

export async function registerShopOwner(input: {
  ownerName: string;
  phone: string;
  email?: string;
  preferredLanguage: 'en' | 'kn';
  shopName: string;
  type: 'kirana' | 'medical' | 'bakery';
  area: string;
  addressLine1: string;
  addressLine2: string;
  district: string;
  pincode: string;
  location: { lat: number; lng: number };
  storeImageUrl?: string;
}) {
  const payload = await apiRequest<{ token: string; user: any; shop: any }>(
    '/register/shop-owner',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );

  return buildShopOwnerSession(payload);
}

export async function registerRider(input: {
  name: string;
  phone: string;
  age: number;
  vehicleType: VehicleType;
  photoUrl?: string;
  preferredLanguage: 'en' | 'kn';
  currentLocation: { lat: number; lng: number };
}) {
  const payload = await apiRequest<{ token: string; rider: any }>('/register/rider', {
    method: 'POST',
    body: JSON.stringify(input),
  });

  return buildRiderSession(payload);
}

export async function shopLogin(phone: string) {
  const payload = await apiRequest<{ token: string; shop: any }>('/shop-auth/login', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });

  return buildShopOwnerSession(payload);
}

export async function riderLogin(phone: string) {
  const payload = await apiRequest<{ token: string; rider: any }>('/rider-auth/login', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });

  return buildRiderSession(payload);
}

export async function fetchNearbyShops(input?: {
  lat?: number;
  lng?: number;
  radiusKm?: number;
}) {
  const params = new URLSearchParams();

  if (typeof input?.lat === 'number') {
    params.set('lat', String(input.lat));
  }

  if (typeof input?.lng === 'number') {
    params.set('lng', String(input.lng));
  }

  params.set('radius_km', String(input?.radiusKm ?? 20));

  const payload = await apiRequest<{ shops: any[] }>(`/shops/nearby?${params.toString()}`);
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

export async function fetchShopProfile(shopId: string) {
  const payload = await apiRequest<{ shop: any }>(`/shops/${shopId}`);
  return mapShopProfile(payload.shop);
}

export async function updateShopProfile(
  shopId: string,
  updates: Partial<{
    isOpen: boolean;
    area: string;
    addressLine1: string;
    addressLine2: string;
    district: string;
    pincode: string;
    ownerName: string;
    phone: string;
    accentColor: string;
    description: string;
    offer: string;
    imageUrl: string;
  }>,
) {
  const payload = await apiRequest<{ shop: any }>(`/shops/${shopId}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });

  return mapShopProfile(payload.shop);
}

export async function fetchShopOrders(shopId: string) {
  const payload = await apiRequest<{ orders: any[] }>(`/shops/${shopId}/orders`);
  return payload.orders.map(mapOrder);
}

export async function fetchShopInsights(shopId: string) {
  return apiRequest<{
    insights: {
      totalOrders: number;
      totalRevenue: number;
      averageOrderValue: number;
      topProducts: Array<{ productId: string; name: string; unitsSold: number }>;
    };
  }>(`/shops/${shopId}/insights`);
}

export async function createShopProduct(
  shopId: string,
  input: {
    name: string;
    subtitle: string;
    category: string;
    unit: string;
    price: number;
    stock: number;
    color: string;
    tag?: string;
    imageUrl?: string;
  },
) {
  const payload = await apiRequest<{ product: any }>(`/shops/${shopId}/products`, {
    method: 'POST',
    body: JSON.stringify(input),
  });

  return mapProduct(payload.product);
}

export async function updateShopProduct(
  shopId: string,
  productId: string,
  updates: Partial<{
    name: string;
    subtitle: string;
    category: string;
    unit: string;
    price: number;
    stock: number;
    color: string;
    tag?: string;
    imageUrl?: string;
  }>,
) {
  const payload = await apiRequest<{ product: any }>(
    `/shops/${shopId}/products/${productId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    },
  );

  return mapProduct(payload.product);
}

export async function deleteShopProduct(shopId: string, productId: string) {
  return apiRequest<{ success: boolean }>(`/shops/${shopId}/products/${productId}`, {
    method: 'DELETE',
  });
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
          photoUrl: payload.rider.photoUrl,
        } satisfies Rider)
      : null,
  };
}

export async function updateOrderStatus(orderId: string, status: string) {
  const payload = await apiRequest<{ order: any }>(`/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });

  return mapOrder(payload.order);
}

export async function fetchRiderOrders(riderId: string) {
  const payload = await apiRequest<{ orders: any[] }>(`/riders/${riderId}/orders`);
  return payload.orders.map(mapOrder);
}

export async function fetchRiderSummary(riderId: string) {
  return apiRequest<{
    summary: {
      assignedOrders: number;
      activeDeliveries: number;
      completedDeliveries: number;
      totalEarnings: number;
    };
  }>(`/riders/${riderId}/summary`);
}

export async function updateRiderLocation(
  riderId: string,
  currentLocation: { lat: number; lng: number },
) {
  const payload = await apiRequest<{ rider: any }>(`/riders/${riderId}/location`, {
    method: 'PATCH',
    body: JSON.stringify({ currentLocation }),
  });

  return mapRiderProfile(payload.rider);
}

export async function updateRiderAvailability(riderId: string, isActive: boolean) {
  const payload = await apiRequest<{ rider: any }>(`/riders/${riderId}/availability`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });

  return mapRiderProfile(payload.rider);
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

export async function createPaymentOrder(input: {
  amount: number;
  currency?: string;
  receipt?: string;
  notes?: Record<string, string>;
}) {
  return apiRequest<{
    orderId: string;
    provider: string;
    amount: number;
    currency: string;
    keyId?: string;
    configured: boolean;
  }>('/payments/create', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function verifyPayment(input: {
  orderId: string;
  paymentId: string;
  signature: string;
}) {
  return apiRequest<{ verified: boolean; configured: boolean }>('/payments/verify', {
    method: 'POST',
    body: JSON.stringify(input),
  });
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
