import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getMessaging } from 'firebase-admin/messaging';

import { env } from '../config/env.js';

function getFirebaseConfig() {
  if (!env.FIREBASE_PROJECT_ID || !env.FIREBASE_CLIENT_EMAIL || !env.FIREBASE_PRIVATE_KEY) {
    return null;
  }

  return {
    projectId: env.FIREBASE_PROJECT_ID,
    clientEmail: env.FIREBASE_CLIENT_EMAIL,
    privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
  };
}

function getFirebaseApp() {
  const config = getFirebaseConfig();

  if (!config) {
    return null;
  }

  if (!getApps().length) {
    initializeApp({
      credential: cert(config),
    });
  }

  return getApps()[0] ?? null;
}

export function isFirebaseConfigured() {
  return getFirebaseConfig() !== null;
}

export async function verifyFirebaseIdToken(idToken: string) {
  const app = getFirebaseApp();

  if (!app) {
    throw new Error('Firebase Admin is not configured.');
  }

  return getAuth(app).verifyIdToken(idToken);
}

export async function sendPushNotification(
  deviceTokens: string[] | undefined,
  payload: {
    title: string;
    body: string;
    data?: Record<string, string>;
  },
) {
  const app = getFirebaseApp();

  if (!app || !deviceTokens?.length) {
    return { delivered: false, reason: app ? 'no_tokens' : 'firebase_not_configured' } as const;
  }

  const messaging = getMessaging(app);
  const response = await messaging.sendEachForMulticast({
    tokens: deviceTokens,
    notification: {
      title: payload.title,
      body: payload.body,
    },
    data: payload.data,
  });

  return {
    delivered: response.successCount > 0,
    successCount: response.successCount,
    failureCount: response.failureCount,
  } as const;
}
