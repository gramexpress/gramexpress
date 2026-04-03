import { env } from '../config/env.js';
import type { Coordinates } from '../types/domain.js';
import { estimateEtaMinutes, haversineDistanceKm } from '../utils/distance.js';

type GeocodeResult = {
  formattedAddress: string;
  location: Coordinates;
  source: 'google-maps' | 'fallback';
};

type RouteEstimate = {
  distanceKm: number;
  etaMinutes: number;
  polyline: string | null;
  source: 'google-maps' | 'fallback';
};

async function fetchJson<T>(url: string) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Google Maps request failed with status ${response.status}`);
  }

  return (await response.json()) as T;
}

export async function geocodeAddress(address: string): Promise<GeocodeResult> {
  if (!env.GOOGLE_MAPS_API_KEY) {
    return {
      formattedAddress: address,
      location: { lat: 12.9153, lng: 76.6438 },
      source: 'fallback',
    };
  }

  const url =
    'https://maps.googleapis.com/maps/api/geocode/json?' +
    new URLSearchParams({
      address,
      key: env.GOOGLE_MAPS_API_KEY,
    }).toString();

  const payload = await fetchJson<{
    results?: Array<{
      formatted_address: string;
      geometry: { location: { lat: number; lng: number } };
    }>;
  }>(url);

  const first = payload.results?.[0];

  if (!first) {
    throw new Error('Unable to geocode the supplied address.');
  }

  return {
    formattedAddress: first.formatted_address,
    location: {
      lat: first.geometry.location.lat,
      lng: first.geometry.location.lng,
    },
    source: 'google-maps',
  };
}

export async function estimateRoute(
  origin: Coordinates,
  destination: Coordinates,
): Promise<RouteEstimate> {
  if (!env.GOOGLE_MAPS_API_KEY) {
    const distanceKm = haversineDistanceKm(origin, destination);

    return {
      distanceKm: Number(distanceKm.toFixed(2)),
      etaMinutes: estimateEtaMinutes(distanceKm),
      polyline: null,
      source: 'fallback',
    };
  }

  const url =
    'https://maps.googleapis.com/maps/api/directions/json?' +
    new URLSearchParams({
      origin: `${origin.lat},${origin.lng}`,
      destination: `${destination.lat},${destination.lng}`,
      key: env.GOOGLE_MAPS_API_KEY,
    }).toString();

  const payload = await fetchJson<{
    routes?: Array<{
      overview_polyline?: { points: string };
      legs?: Array<{
        distance?: { value: number };
        duration?: { value: number };
      }>;
    }>;
  }>(url);

  const firstRoute = payload.routes?.[0];
  const firstLeg = firstRoute?.legs?.[0];

  if (!firstRoute || !firstLeg?.distance?.value || !firstLeg.duration?.value) {
    const distanceKm = haversineDistanceKm(origin, destination);

    return {
      distanceKm: Number(distanceKm.toFixed(2)),
      etaMinutes: estimateEtaMinutes(distanceKm),
      polyline: null,
      source: 'fallback',
    };
  }

  return {
    distanceKm: Number((firstLeg.distance.value / 1000).toFixed(2)),
    etaMinutes: Math.max(1, Math.round(firstLeg.duration.value / 60)),
    polyline: firstRoute.overview_polyline?.points ?? null,
    source: 'google-maps',
  };
}
