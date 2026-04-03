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

export async function riderLogin(phone: string) {
  return apiRequest<{
    token: string;
    rider: {
      _id: string;
      name: string;
      phone: string;
      isActive: boolean;
      currentLocation: { lat: number; lng: number };
    };
  }>('/rider-auth/login', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });
}

export async function fetchRiderOrders(riderId: string) {
  return apiRequest<{
    orders: Array<{
      _id: string;
      status: string;
      totalAmount: number;
      deliveryFee: number;
      customerLocation: { lat: number; lng: number };
      createdAt: string;
      items: Array<{ name: string; qty: number; price: number }>;
      shop: {
        id: string;
        name: string;
        area: string;
        location: { lat: number; lng: number };
      } | null;
    }>;
  }>(`/riders/${riderId}/orders`);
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

export async function updateOrderStatus(orderId: string, status: string) {
  return apiRequest<{ order: { _id: string; status: string } }>(`/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function updateRiderLocation(
  riderId: string,
  currentLocation: { lat: number; lng: number },
) {
  return apiRequest<{
    rider: {
      _id: string;
      currentLocation: { lat: number; lng: number };
      isActive: boolean;
    };
  }>(`/riders/${riderId}/location`, {
    method: 'PATCH',
    body: JSON.stringify({ currentLocation }),
  });
}

export async function updateRiderAvailability(riderId: string, isActive: boolean) {
  return apiRequest<{
    rider: {
      _id: string;
      currentLocation: { lat: number; lng: number };
      isActive: boolean;
    };
  }>(`/riders/${riderId}/availability`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
}
