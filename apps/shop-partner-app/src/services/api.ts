import Constants from 'expo-constants';
import { NativeModules, Platform } from 'react-native';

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

const apiBaseUrl = normalizeApiUrl(
  process.env.EXPO_PUBLIC_API_URL ?? `http://${inferHostFromRuntime()}:3000`,
);

async function apiRequest<T>(path: string, init?: RequestInit) {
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

export async function shopLogin(phone: string) {
  return apiRequest<{
    token: string;
    shop: {
      _id: string;
      name: string;
      ownerName: string;
      phone: string;
      area: string;
      type: string;
      isOpen: boolean;
    };
  }>('/shop-auth/login', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });
}

export async function fetchShopOrders(shopId: string) {
  return apiRequest<{
    orders: Array<{
      _id: string;
      items: Array<{ name: string; qty: number; price: number }>;
      status: string;
      totalAmount: number;
      createdAt: string;
    }>;
  }>(`/shops/${shopId}/orders`);
}

export async function updateOrderStatus(orderId: string, status: string) {
  return apiRequest<{ order: { _id: string; status: string } }>(`/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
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
