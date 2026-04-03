import { randomUUID } from 'node:crypto';

import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';

import { isDatabaseConnected } from '../config/db.js';
import { env } from '../config/env.js';
import { generateSupportReply, parseIntent, routeShop } from '../services/agentService.js';
import {
  createAgentLog,
  createEmailOtp,
  createOrder,
  createOtp,
  createProduct,
  createRider,
  createShop,
  deleteProduct,
  assignRiderToOrder,
  findRiderByPhone,
  findShopByPhone,
  findUserByEmail,
  findUserByFirebaseUid,
  findUserByPhone,
  getOrderById,
  getProductById,
  getRiderById,
  getRiderSummary,
  getShopInsights,
  getShopById,
  getUserById,
  listAgentLogs,
  listOrders,
  listOrdersByCustomer,
  listOrdersByRider,
  listOrdersByShop,
  listProducts,
  listProductsByShop,
  registerDeviceToken,
  listRiders,
  listShops,
  signInWithGoogle,
  signInWithPhonePrototype,
  upsertUser,
  updateProduct,
  updateRider,
  updateRiderApprovalStatus,
  updateRiderLocation,
  updateShop,
  updateShopApprovalStatus,
  updateOrderStatus,
  verifyEmailOtp,
  verifyOtp,
} from '../services/dataStore.js';
import {
  isFirebaseConfigured,
  sendPushNotification,
  verifyFirebaseIdToken,
} from '../services/firebaseAdmin.js';
import { estimateRoute, geocodeAddress } from '../services/mapsService.js';
import {
  createPaymentOrder,
  isRazorpayConfigured,
  verifyPaymentSignature,
} from '../services/paymentService.js';
import { estimateEtaMinutes, haversineDistanceKm } from '../utils/distance.js';
import type { Coordinates, OrderStatus, PaymentMethod } from '../types/domain.js';

type OrderEventPayload = {
  type: string;
  status?: string;
  orderId: string;
};

const defaultLocation: Coordinates = { lat: 12.9153, lng: 76.6438 };
const coordinatesSchema = z.object({
  lat: z.number(),
  lng: z.number(),
});

const nearbyShopQuerySchema = z.object({
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
  radius_km: z.coerce.number().default(20),
});

const sendOtpSchema = z.object({
  phone: z.string().min(10),
});

const verifyOtpSchema = z.object({
  verificationId: z.string().min(1),
  phone: z.string().min(10),
  otp: z.string().length(6),
});

const directPhoneSchema = z.object({
  phone: z.string().min(10),
  preferredLanguage: z.enum(['en', 'kn']).default('en'),
});

const sendEmailOtpSchema = z.object({
  email: z.string().email(),
});

const verifyEmailOtpSchema = z.object({
  verificationId: z.string().min(1),
  email: z.string().email(),
  otp: z.string().length(6),
  preferredLanguage: z.enum(['en', 'kn']).default('en'),
});

const googleSignInSchema = z.object({
  email: z.string().email(),
  preferredLanguage: z.enum(['en', 'kn']).default('en'),
});

const firebaseAuthSchema = z.object({
  idToken: z.string().min(20),
  preferredLanguage: z.enum(['en', 'kn']).default('en'),
});

const deviceRegistrationSchema = z.object({
  role: z.enum(['customer', 'shop_owner', 'rider']),
  entityId: z.string().min(1),
  deviceToken: z.string().min(20),
});

const customerRegistrationSchema = z.object({
  name: z.string().min(2),
  phone: z.string().min(10),
  email: z.string().email().optional(),
  preferredLanguage: z.enum(['en', 'kn']).default('en'),
  address: z.object({
    label: z.string().default('Home'),
    line1: z.string().min(4),
    line2: z.string().default(''),
    district: z.string().min(2),
    pincode: z.string().min(4),
  }),
});

const shopOwnerRegistrationSchema = z.object({
  ownerName: z.string().min(2),
  phone: z.string().min(10),
  email: z.string().email().optional(),
  preferredLanguage: z.enum(['en', 'kn']).default('en'),
  shopName: z.string().min(2),
  type: z.enum(['kirana', 'medical', 'bakery']),
  area: z.string().min(2),
  addressLine1: z.string().min(4),
  addressLine2: z.string().default(''),
  district: z.string().min(2),
  pincode: z.string().min(4),
  location: coordinatesSchema,
  storeImageUrl: z.string().url().optional(),
  accentColor: z.string().default('#2D6A4F'),
  description: z.string().default('Pending admin approval'),
  offer: z.string().default('Fresh local delivery'),
});

const riderRegistrationSchema = z.object({
  name: z.string().min(2),
  phone: z.string().min(10),
  age: z.number().int().min(18).max(80),
  vehicleType: z.enum(['electric', 'petrol']),
  photoUrl: z.string().url().optional(),
  preferredLanguage: z.enum(['en', 'kn']).default('en'),
  currentLocation: coordinatesSchema,
});

const shopRegistrationSchema = z.object({
  name: z.string().min(2),
  ownerName: z.string().min(2),
  phone: z.string().min(10),
  type: z.enum(['kirana', 'medical', 'bakery']),
  area: z.string().min(2),
  addressLine1: z.string().min(4),
  addressLine2: z.string().default(''),
  district: z.string().min(2),
  pincode: z.string().min(4),
  location: coordinatesSchema,
  accentColor: z.string().default('#2D6A4F'),
  description: z.string().default('Local partner store'),
  offer: z.string().default('Fresh local delivery'),
  imageUrl: z.string().url().optional(),
});

const shopLoginSchema = z.object({
  phone: z.string().min(10),
});

const riderLoginSchema = z.object({
  phone: z.string().min(10),
});

const shopUpdateSchema = z.object({
  isOpen: z.boolean().optional(),
  area: z.string().min(2).optional(),
  addressLine1: z.string().min(4).optional(),
  addressLine2: z.string().optional(),
  district: z.string().min(2).optional(),
  pincode: z.string().min(4).optional(),
  ownerName: z.string().min(2).optional(),
  phone: z.string().min(10).optional(),
  accentColor: z.string().optional(),
  description: z.string().optional(),
  offer: z.string().optional(),
  imageUrl: z.string().url().optional(),
  rating: z.number().min(0).max(5).optional(),
});

const riderCreateSchema = z.object({
  name: z.string().min(2),
  phone: z.string().min(10),
  age: z.number().int().min(18).max(80).default(21),
  vehicleType: z.enum(['electric', 'petrol']).default('petrol'),
  photoUrl: z.string().url().optional(),
  currentLocation: coordinatesSchema,
});

const riderLocationSchema = z.object({
  currentLocation: coordinatesSchema,
});

const riderAvailabilitySchema = z.object({
  isActive: z.boolean(),
});

const assignRiderSchema = z.object({
  riderId: z.string().min(1).nullable(),
});

const approvalDecisionSchema = z.object({
  approvalStatus: z.enum(['approved', 'rejected']),
});

const productCreateSchema = z.object({
  name: z.string().min(2),
  subtitle: z.string().min(2),
  category: z.string().min(2),
  unit: z.string().min(1),
  price: z.number().positive(),
  stock: z.number().int().min(0),
  color: z.string().default('#F1E0B8'),
  tag: z.string().optional(),
  imageUrl: z.string().url().optional(),
});

const productUpdateSchema = productCreateSchema.partial();

const geocodeSchema = z.object({
  address: z.string().min(5),
});

const etaSchema = z.object({
  origin: coordinatesSchema,
  destination: coordinatesSchema,
});

function buildAuthResponse(user: {
  _id: string;
  phone: string;
  role: string;
}) {
  const token = jwt.sign(
    { sub: user._id, phone: user.phone, role: user.role },
    env.JWT_SECRET,
    { expiresIn: '7d' },
  );

  return { token, user };
}

async function notifyOrderRecipients(params: {
  orderId: string;
  customerId: string;
  shopId: string;
  riderId: string | null;
  status: string;
  event: 'created' | 'status_changed' | 'rider_assigned';
}) {
  const [customer, shop, rider] = await Promise.all([
    getUserById(params.customerId),
    getShopById(params.shopId),
    params.riderId ? getRiderById(params.riderId) : Promise.resolve(null),
  ]);

  const customerBody =
    params.event === 'created'
      ? `Your order ${params.orderId} is confirmed and getting prepared.`
      : `Your order ${params.orderId} is now ${params.status.replace(/_/g, ' ')}.`;
  const shopBody =
    params.event === 'created'
      ? `New order ${params.orderId} is ready for review in the shop app.`
      : `Order ${params.orderId} moved to ${params.status.replace(/_/g, ' ')}.`;
  const riderBody =
    params.event === 'rider_assigned'
      ? `A new delivery ${params.orderId} has been assigned to you.`
      : `Order ${params.orderId} is ${params.status.replace(/_/g, ' ')}.`;

  await Promise.all([
    sendPushNotification(customer?.deviceTokens, {
      title: 'GramExpress Order Update',
      body: customerBody,
      data: {
        orderId: params.orderId,
        status: params.status,
        audience: 'customer',
      },
    }),
    sendPushNotification(shop?.deviceTokens, {
      title: 'GramExpress Shop Update',
      body: shopBody,
      data: {
        orderId: params.orderId,
        status: params.status,
        audience: 'shop_owner',
      },
    }),
    sendPushNotification(rider?.deviceTokens, {
      title: 'GramExpress Rider Update',
      body: riderBody,
      data: {
        orderId: params.orderId,
        status: params.status,
        audience: 'rider',
      },
    }),
  ]);
}

const createOrderSchema = z.object({
  customerId: z.string().min(1),
  paymentMethod: z.enum(['upi', 'cod']),
  customerLocation: z.object({
    lat: z.number(),
    lng: z.number(),
  }),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.number().int().min(1),
      }),
    )
    .min(1),
});

const updateStatusSchema = z.object({
  status: z.enum([
    'pending',
    'confirmed',
    'packed',
    'out_for_delivery',
    'delivered',
    'cancelled',
  ]),
});

export function createApiRouter(onOrderEvent: (orderId: string, payload: OrderEventPayload) => void) {
  const router = Router();

  router.get('/health', (_request, response) => {
    response.json({
      ok: true,
      mode: isDatabaseConnected() ? 'mongodb' : 'demo',
      databaseConnected: isDatabaseConnected(),
      integrations: {
        firebase: isFirebaseConfigured(),
        razorpay: isRazorpayConfigured(),
        googleMaps: Boolean(env.GOOGLE_MAPS_API_KEY),
      },
      timestamp: new Date().toISOString(),
    });
  });

  router.post('/auth/send-otp', async (request, response) => {
    const parsed = sendOtpSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid phone number.' });
    }

    const payload = createOtp(parsed.data.phone);

    return response.json({
      success: true,
      verificationId: payload.verificationId,
      demoOtp: payload.otp,
      message: 'OTP sent successfully.',
    });
  });

  router.post('/auth/verify-otp', async (request, response) => {
    const parsed = verifyOtpSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid OTP verification payload.' });
    }

    const user = await verifyOtp(parsed.data.verificationId, parsed.data.phone, parsed.data.otp);

    if (!user) {
      return response.status(401).json({ error: 'OTP verification failed.' });
    }

    return response.json(buildAuthResponse(user));
  });

  router.post('/auth/phone/direct', async (request, response) => {
    const parsed = directPhoneSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid phone sign-in payload.' });
    }

    const user = await signInWithPhonePrototype(
      parsed.data.phone,
      parsed.data.preferredLanguage,
    );

    return response.json({
      ...buildAuthResponse(user),
      message: 'Phone sign-in completed in prototype mode without sending OTP.',
    });
  });

  router.post('/auth/email/send-otp', async (request, response) => {
    const parsed = sendEmailOtpSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid email address.' });
    }

    const payload = createEmailOtp(parsed.data.email);

    return response.json({
      success: true,
      verificationId: payload.verificationId,
      demoOtp: payload.otp,
      message: 'Email OTP created successfully in prototype mode.',
    });
  });

  router.post('/auth/email/verify-otp', async (request, response) => {
    const parsed = verifyEmailOtpSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid email OTP verification payload.' });
    }

    const user = await verifyEmailOtp(
      parsed.data.verificationId,
      parsed.data.email,
      parsed.data.otp,
      parsed.data.preferredLanguage,
    );

    if (!user) {
      return response.status(401).json({ error: 'Email OTP verification failed.' });
    }

    return response.json(buildAuthResponse(user));
  });

  router.post('/auth/google', async (request, response) => {
    const parsed = googleSignInSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid Google sign-in payload.' });
    }

    const user = await signInWithGoogle(
      parsed.data.email,
      parsed.data.preferredLanguage,
    );

    return response.json({
      ...buildAuthResponse(user),
      message: 'Google sign-in completed in prototype mode.',
    });
  });

  router.post('/auth/firebase', async (request, response) => {
    const parsed = firebaseAuthSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid Firebase auth payload.' });
    }

    if (!isFirebaseConfigured()) {
      return response.status(503).json({ error: 'Firebase Admin is not configured on the API.' });
    }

    try {
      const decodedToken = await verifyFirebaseIdToken(parsed.data.idToken);
      const phone =
        decodedToken.phone_number ??
        `+91${decodedToken.uid.replace(/[^\d]/g, '').padEnd(10, '0').slice(0, 10)}`;
      const email =
        typeof decodedToken.email === 'string' && decodedToken.email.length
          ? decodedToken.email.toLowerCase()
          : undefined;

      const existingUser =
        (await findUserByFirebaseUid(decodedToken.uid)) ??
        (phone ? await findUserByPhone(phone) : null) ??
        (email ? await findUserByEmail(email) : null);

      const user = await upsertUser({
        _id: existingUser?._id ?? `user-firebase-${decodedToken.uid}`,
        name:
          typeof decodedToken.name === 'string' && decodedToken.name.length
            ? decodedToken.name
            : email?.split('@')[0] ?? 'GramExpress Customer',
        phone,
        email,
        role: 'customer',
        preferredLanguage: parsed.data.preferredLanguage,
        authProvider: 'firebase',
        firebaseUid: decodedToken.uid,
        deviceTokens: existingUser?.deviceTokens ?? [],
        addresses: existingUser?.addresses ?? [
          {
            label: 'Primary',
            line1: 'Address pending from Firebase profile',
            line2: '',
            district: 'Mandya, Karnataka',
            pincode: '571401',
          },
        ],
      });

      return response.json({
        ...buildAuthResponse(user),
        provider: 'firebase',
        message: 'Firebase identity verified successfully.',
      });
    } catch (error) {
      return response.status(401).json({
        error: error instanceof Error ? error.message : 'Firebase token verification failed.',
      });
    }
  });

  router.post('/devices/register', async (request, response) => {
    const parsed = deviceRegistrationSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid device registration payload.' });
    }

    const entity = await registerDeviceToken(
      parsed.data.role,
      parsed.data.entityId,
      parsed.data.deviceToken,
    );

    if (!entity) {
      return response.status(404).json({ error: 'Target entity not found for device token.' });
    }

    return response.json({
      success: true,
      role: parsed.data.role,
      entityId: parsed.data.entityId,
    });
  });

  router.post('/register/customer', async (request, response) => {
    const parsed = customerRegistrationSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid customer registration payload.' });
    }

    const user = await upsertUser({
      _id: `user-${parsed.data.phone.replace(/[^\d]/g, '')}`,
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email?.toLowerCase(),
      role: 'customer',
      preferredLanguage: parsed.data.preferredLanguage,
      authProvider: 'phone',
      addresses: [parsed.data.address],
    });

    return response.status(201).json({
      ...buildAuthResponse(user),
      message: 'Customer account created successfully.',
    });
  });

  router.post('/register/shop-owner', async (request, response) => {
    const parsed = shopOwnerRegistrationSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid shop owner registration payload.' });
    }

    const existingShop = await findShopByPhone(parsed.data.phone);

    if (existingShop) {
      return response.status(409).json({ error: 'A shop with this phone number already exists.' });
    }

    const ownerUserId = `user-shop-${randomUUID()}`;
    const owner = await upsertUser({
      _id: ownerUserId,
      name: parsed.data.ownerName,
      phone: parsed.data.phone,
      email: parsed.data.email?.toLowerCase(),
      role: 'shop_owner',
      preferredLanguage: parsed.data.preferredLanguage,
      authProvider: 'phone',
      addresses: [
        {
          label: 'Store',
          line1: parsed.data.addressLine1,
          line2: parsed.data.addressLine2,
          district: parsed.data.district,
          pincode: parsed.data.pincode,
        },
      ],
    });

    const shop = await createShop({
      _id: `shop-${randomUUID()}`,
      name: parsed.data.shopName,
      ownerName: parsed.data.ownerName,
      phone: parsed.data.phone,
      type: parsed.data.type,
      area: parsed.data.area,
      addressLine1: parsed.data.addressLine1,
      addressLine2: parsed.data.addressLine2,
      district: parsed.data.district,
      pincode: parsed.data.pincode,
      location: parsed.data.location,
      isOpen: false,
      rating: 0,
      onboardedVia: 'dashboard',
      accentColor: parsed.data.accentColor,
      description: parsed.data.description,
      offer: parsed.data.offer,
      imageUrl: parsed.data.storeImageUrl,
      approvalStatus: 'pending',
      ownerUserId,
    });

    const token = jwt.sign(
      { sub: shop._id, role: 'shop_owner', phone: shop.phone },
      env.JWT_SECRET,
      { expiresIn: '7d' },
    );

    return response.status(201).json({
      token,
      user: owner,
      shop,
      message: 'Shop submitted for admin approval. You can continue adding products while approval is pending.',
    });
  });

  router.post('/register/rider', async (request, response) => {
    const parsed = riderRegistrationSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid rider registration payload.' });
    }

    const existingRider = await findRiderByPhone(parsed.data.phone);

    if (existingRider) {
      return response.status(409).json({ error: 'A rider with this phone number already exists.' });
    }

    const rider = await createRider({
      _id: `rider-${randomUUID()}`,
      name: parsed.data.name,
      phone: parsed.data.phone,
      age: parsed.data.age,
      vehicleType: parsed.data.vehicleType,
      photoUrl: parsed.data.photoUrl,
      isActive: false,
      currentLocation: parsed.data.currentLocation,
      approvalStatus: 'pending',
      serviceRadiusKm: 10,
      maxServiceRadiusKm: 17,
    });

    const token = jwt.sign(
      { sub: rider._id, role: 'rider', phone: rider.phone },
      env.JWT_SECRET,
      { expiresIn: '7d' },
    );

    return response.status(201).json({
      token,
      rider,
      message: 'Rider profile submitted for admin approval.',
    });
  });

  router.post('/maps/geocode', async (request, response) => {
    const parsed = geocodeSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid address payload.' });
    }

    const result = await geocodeAddress(parsed.data.address);
    return response.json(result);
  });

  router.post('/maps/eta', async (request, response) => {
    const parsed = etaSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid ETA payload.' });
    }

    const result = await estimateRoute(parsed.data.origin, parsed.data.destination);
    return response.json(result);
  });

  router.get('/shops/nearby', async (request, response) => {
    const parsed = nearbyShopQuerySchema.safeParse(request.query);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid location query.' });
    }

    const customerLocation = {
      lat: parsed.data.lat ?? defaultLocation.lat,
      lng: parsed.data.lng ?? defaultLocation.lng,
    };
    const shops = await listShops();

    const nearbyShops = shops
      .filter((shop) => shop.approvalStatus === 'approved' && shop.isOpen)
      .map((shop) => {
        const distanceKm = haversineDistanceKm(customerLocation, shop.location);
        return {
          id: shop._id,
          name: shop.name,
          type: shop.type,
          area: shop.area,
          rating: shop.rating,
          accentColor: shop.accentColor,
          description: shop.description,
          offer: shop.offer,
          imageUrl: shop.imageUrl,
          distanceKm: Number(distanceKm.toFixed(2)),
          etaMinutes: estimateEtaMinutes(distanceKm),
        };
      })
      .filter((shop) => shop.distanceKm <= parsed.data.radius_km)
      .sort((left, right) => left.distanceKm - right.distanceKm);

    return response.json({ shops: nearbyShops });
  });

  router.get('/shops/:id/products', async (request, response) => {
    const [shop, products] = await Promise.all([
      getShopById(request.params.id),
      listProductsByShop(request.params.id),
    ]);

    if (!shop) {
      return response.status(404).json({ error: 'Shop not found.' });
    }

    return response.json({
      shop: {
        id: shop._id,
        name: shop.name,
        type: shop.type,
        area: shop.area,
        addressLine1: shop.addressLine1,
        addressLine2: shop.addressLine2,
        district: shop.district,
        pincode: shop.pincode,
        rating: shop.rating,
        accentColor: shop.accentColor,
        description: shop.description,
        offer: shop.offer,
        imageUrl: shop.imageUrl,
        approvalStatus: shop.approvalStatus,
      },
      products: products.map((product) => ({
        id: product._id,
        shopId: product.shopId,
        name: product.name,
        subtitle: product.subtitle,
        category: product.category,
        unit: product.unit,
        price: product.price,
        stock: product.stock,
        color: product.color,
        tag: product.tag,
        imageUrl: product.imageUrl,
      })),
    });
  });

  router.post('/shops/register', async (request, response) => {
    const parsed = shopRegistrationSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid shop registration payload.' });
    }

    const shop = await createShop({
      _id: `shop-${randomUUID()}`,
      name: parsed.data.name,
      ownerName: parsed.data.ownerName,
      phone: parsed.data.phone,
      type: parsed.data.type,
      area: parsed.data.area,
      addressLine1: parsed.data.addressLine1,
      addressLine2: parsed.data.addressLine2,
      district: parsed.data.district,
      pincode: parsed.data.pincode,
      location: parsed.data.location,
      isOpen: true,
      rating: 4.5,
      onboardedVia: 'dashboard',
      accentColor: parsed.data.accentColor,
      description: parsed.data.description,
      offer: parsed.data.offer,
      imageUrl: parsed.data.imageUrl,
      approvalStatus: 'approved',
    });

    return response.status(201).json({ shop });
  });

  router.post('/shop-auth/login', async (request, response) => {
    const parsed = shopLoginSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid shop login payload.' });
    }

    const shop = await findShopByPhone(parsed.data.phone);

    if (!shop) {
      return response.status(404).json({ error: 'Shop account not found for this phone.' });
    }

    const token = jwt.sign(
      { sub: shop._id, role: 'shop_owner', phone: shop.phone },
      env.JWT_SECRET,
      { expiresIn: '7d' },
    );

    return response.json({ token, shop });
  });

  router.post('/rider-auth/login', async (request, response) => {
    const parsed = riderLoginSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid rider login payload.' });
    }

    const rider = await findRiderByPhone(parsed.data.phone);

    if (!rider) {
      return response.status(404).json({ error: 'Rider account not found for this phone.' });
    }

    const token = jwt.sign(
      { sub: rider._id, role: 'rider', phone: rider.phone },
      env.JWT_SECRET,
      { expiresIn: '7d' },
    );

    return response.json({ token, rider });
  });

  router.patch('/shops/:id/open-status', async (request, response) => {
    const parsed = z.object({ isOpen: z.boolean() }).safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid open-status payload.' });
    }

    const shop = await updateShop(request.params.id, { isOpen: parsed.data.isOpen });

    if (!shop) {
      return response.status(404).json({ error: 'Shop not found.' });
    }

    return response.json({ shop });
  });

  router.get('/shops/:id/orders', async (request, response) => {
    const [shop, orders] = await Promise.all([
      getShopById(request.params.id),
      listOrdersByShop(request.params.id),
    ]);

    if (!shop) {
      return response.status(404).json({ error: 'Shop not found.' });
    }

    return response.json({ shop, orders });
  });

  router.get('/shops/:id/insights', async (request, response) => {
    const shop = await getShopById(request.params.id);

    if (!shop) {
      return response.status(404).json({ error: 'Shop not found.' });
    }

    const insights = await getShopInsights(request.params.id);
    return response.json({ shop, insights });
  });

  router.get('/shops/:id', async (request, response) => {
    const shop = await getShopById(request.params.id);

    if (!shop) {
      return response.status(404).json({ error: 'Shop not found.' });
    }

    return response.json({ shop });
  });

  router.patch('/shops/:id', async (request, response) => {
    const parsed = shopUpdateSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid shop update payload.' });
    }

    const shop = await updateShop(request.params.id, parsed.data);

    if (!shop) {
      return response.status(404).json({ error: 'Shop not found.' });
    }

    return response.json({ shop });
  });

  router.post('/shops/:id/products', async (request, response) => {
    const parsed = productCreateSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid product payload.' });
    }

    const shop = await getShopById(request.params.id);

    if (!shop) {
      return response.status(404).json({ error: 'Shop not found.' });
    }

    const product = await createProduct({
      _id: `product-${randomUUID()}`,
      shopId: request.params.id,
      ...parsed.data,
    });

    return response.status(201).json({ product });
  });

  router.patch('/shops/:shopId/products/:productId', async (request, response) => {
    const parsed = productUpdateSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid product update payload.' });
    }

    const product = await getProductById(request.params.productId);

    if (!product || product.shopId !== request.params.shopId) {
      return response.status(404).json({ error: 'Product not found for this shop.' });
    }

    const updatedProduct = await updateProduct(request.params.productId, parsed.data);

    return response.json({ product: updatedProduct });
  });

  router.delete('/shops/:shopId/products/:productId', async (request, response) => {
    const product = await getProductById(request.params.productId);

    if (!product || product.shopId !== request.params.shopId) {
      return response.status(404).json({ error: 'Product not found for this shop.' });
    }

    await deleteProduct(request.params.productId);
    return response.json({ success: true });
  });

  router.post('/orders', async (request, response) => {
    const parsed = createOrderSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid order payload.' });
    }

    const items = await Promise.all(
      parsed.data.items.map(async (item) => {
        const product = await getProductById(item.productId);

        if (!product) {
          throw new Error(`Product not found: ${item.productId}`);
        }

        return {
          product,
          qty: item.qty,
        };
      }),
    );

    const route = await routeShop({
      customerLocation: parsed.data.customerLocation,
      items: items.map((item) => ({ productId: item.product._id, qty: item.qty })),
    });

    if (!route.selectedShopId) {
      return response.status(409).json({
        error: 'No suitable shop found.',
        route,
      });
    }

    const riders = await listRiders();
    const rider =
      riders.find(
        (candidate) => candidate.isActive && candidate.approvalStatus === 'approved',
      ) ?? null;
    const deliveryFee = 20;
    const subtotal = items.reduce((sum, item) => sum + item.product.price * item.qty, 0);
    const totalAmount = subtotal + deliveryFee;
    const orderId = `order-${randomUUID()}`;
    const paymentMethod = parsed.data.paymentMethod as PaymentMethod;

    const order = await createOrder({
      _id: orderId,
      customerId: parsed.data.customerId,
      shopId: route.selectedShopId,
      riderId: rider?._id ?? null,
      items: items.map((item) => ({
        productId: item.product._id,
        name: item.product.name,
        qty: item.qty,
        price: item.product.price,
      })),
      status: 'confirmed',
      paymentMethod,
      paymentStatus: paymentMethod === 'upi' ? 'paid' : 'pending',
      totalAmount,
      deliveryFee,
      customerLocation: parsed.data.customerLocation,
      agentRoutingLog: {
        candidatesConsidered: route.candidatesConsidered,
        selectedShopReason: route.selectedShopReason,
        confidence: route.confidence,
      },
      createdAt: new Date().toISOString(),
      deliveredAt: null,
    });

    onOrderEvent(order._id, {
      type: 'order_created',
      orderId: order._id,
      status: order.status,
    });

    await notifyOrderRecipients({
      orderId: order._id,
      customerId: order.customerId,
      shopId: order.shopId,
      riderId: order.riderId,
      status: order.status,
      event: 'created',
    });

    return response.status(201).json({ order, route });
  });

  router.get('/orders', async (request, response) => {
    const customerId =
      typeof request.query.customerId === 'string' ? request.query.customerId : undefined;
    const orders = customerId ? await listOrdersByCustomer(customerId) : await listOrders();

    return response.json({ orders });
  });

  router.get('/orders/:id', async (request, response) => {
    const order = await getOrderById(request.params.id);

    if (!order) {
      return response.status(404).json({ error: 'Order not found.' });
    }

    const [shop, riders] = await Promise.all([getShopById(order.shopId), listRiders()]);
    const rider = riders.find((candidate) => candidate._id === order.riderId) ?? null;

    return response.json({
      order,
      shop,
      rider,
    });
  });

  router.patch('/orders/:id/status', async (request, response) => {
    const parsed = updateStatusSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid order status.' });
    }

    const order = await updateOrderStatus(request.params.id, parsed.data.status as OrderStatus);

    if (!order) {
      return response.status(404).json({ error: 'Order not found.' });
    }

    onOrderEvent(order._id, {
      type: 'order_status_changed',
      orderId: order._id,
      status: order.status,
    });

    await notifyOrderRecipients({
      orderId: order._id,
      customerId: order.customerId,
      shopId: order.shopId,
      riderId: order.riderId,
      status: order.status,
      event: 'status_changed',
    });

    return response.json({ order });
  });

  router.patch('/orders/:id/assign-rider', async (request, response) => {
    const parsed = assignRiderSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid rider assignment payload.' });
    }

    if (parsed.data.riderId) {
      const rider = await getRiderById(parsed.data.riderId);

      if (!rider) {
        return response.status(404).json({ error: 'Rider not found.' });
      }
    }

    const order = await assignRiderToOrder(request.params.id, parsed.data.riderId);

    if (!order) {
      return response.status(404).json({ error: 'Order not found.' });
    }

    onOrderEvent(order._id, {
      type: 'order_rider_assigned',
      orderId: order._id,
      status: order.status,
    });

    await notifyOrderRecipients({
      orderId: order._id,
      customerId: order.customerId,
      shopId: order.shopId,
      riderId: order.riderId,
      status: order.status,
      event: 'rider_assigned',
    });

    return response.json({ order });
  });

  router.get('/riders', async (_request, response) => {
    const riders = await listRiders();
    return response.json({ riders });
  });

  router.post('/riders', async (request, response) => {
    const parsed = riderCreateSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid rider payload.' });
    }

    const rider = await createRider({
      _id: `rider-${randomUUID()}`,
      name: parsed.data.name,
      phone: parsed.data.phone,
      age: parsed.data.age,
      vehicleType: parsed.data.vehicleType,
      photoUrl: parsed.data.photoUrl,
      isActive: true,
      currentLocation: parsed.data.currentLocation,
      approvalStatus: 'approved',
      serviceRadiusKm: 10,
      maxServiceRadiusKm: 17,
    });

    return response.status(201).json({ rider });
  });

  router.patch('/riders/:id/location', async (request, response) => {
    const parsed = riderLocationSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid rider location payload.' });
    }

    const rider = await updateRiderLocation(request.params.id, parsed.data.currentLocation);

    if (!rider) {
      return response.status(404).json({ error: 'Rider not found.' });
    }

    return response.json({ rider });
  });

  router.patch('/riders/:id/availability', async (request, response) => {
    const parsed = riderAvailabilitySchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid rider availability payload.' });
    }

    const rider = await updateRider(request.params.id, { isActive: parsed.data.isActive });

    if (!rider) {
      return response.status(404).json({ error: 'Rider not found.' });
    }

    return response.json({ rider });
  });

  router.get('/riders/:id/orders', async (request, response) => {
    const [rider, orders, shops] = await Promise.all([
      getRiderById(request.params.id),
      listOrdersByRider(request.params.id),
      listShops(),
    ]);

    if (!rider) {
      return response.status(404).json({ error: 'Rider not found.' });
    }

    const enrichedOrders = orders.map((order) => {
      const shop = shops.find((candidate) => candidate._id === order.shopId) ?? null;

      return {
        ...order,
        shop: shop
          ? {
              id: shop._id,
              name: shop.name,
              area: shop.area,
              location: shop.location,
            }
          : null,
      };
    });

    return response.json({ rider, orders: enrichedOrders });
  });

  router.get('/riders/:id/summary', async (request, response) => {
    const rider = await getRiderById(request.params.id);

    if (!rider) {
      return response.status(404).json({ error: 'Rider not found.' });
    }

    const summary = await getRiderSummary(request.params.id);
    return response.json({ rider, summary });
  });

  router.post('/agent/parse-intent', async (request, response) => {
    const text = z.string().min(1).parse(request.body?.text ?? '');
    const result = await parseIntent(text);
    return response.json(result);
  });

  router.post('/agent/route-shop', async (request, response) => {
    const body = z
      .object({
        customerLocation: z.object({ lat: z.number(), lng: z.number() }),
        items: z.array(
          z.object({
            productId: z.string().optional(),
            name: z.string().optional(),
            qty: z.number().int().min(1),
          }),
        ),
      })
      .parse(request.body);

    const result = await routeShop(body);
    return response.json(result);
  });

  router.post('/agent/support', async (request, response) => {
    const body = z
      .object({
        message: z.string().min(1),
        context: z
          .object({
            orderId: z.string().optional(),
            status: z.string().optional(),
          })
          .optional(),
      })
      .parse(request.body);

    const result = await generateSupportReply(body.message, body.context);
    return response.json(result);
  });

  router.post('/payments/create', async (request, response) => {
    const body = z
      .object({
        amount: z.number().positive(),
        currency: z.string().default('INR'),
        receipt: z.string().optional(),
        notes: z.record(z.string(), z.string()).optional(),
      })
      .parse(request.body);

    const paymentOrder = await createPaymentOrder(body);

    return response.json({
      ...paymentOrder,
      configured: isRazorpayConfigured(),
    });
  });

  router.post('/payments/verify', async (request, response) => {
    const body = z
      .object({
        orderId: z.string().min(1),
        paymentId: z.string().min(1),
        signature: z.string().min(1),
      })
      .parse(request.body);

    const verified = verifyPaymentSignature(body);

    if (!verified) {
      await createAgentLog({
        agent: 'support-agent',
        action: 'payment_verification_failed',
        confidence: 0.95,
        escalated: true,
        input: body,
        output: { verified: false },
      });

      return response.status(400).json({ verified: false, error: 'Invalid payment signature.' });
    }

    await createAgentLog({
      agent: 'support-agent',
      action: 'payment_verified',
      confidence: 0.9,
      escalated: false,
      input: body,
      output: { verified: true },
    });

    return response.json({
      verified: true,
      configured: isRazorpayConfigured(),
    });
  });

  router.get('/admin/overview', async (_request, response) => {
    const [orders, shops, riders] = await Promise.all([listOrders(), listShops(), listRiders()]);

    return response.json({
      totalOrders: orders.length,
      activeOrders: orders.filter((order) => order.status !== 'delivered' && order.status !== 'cancelled')
        .length,
      activeShops: shops.filter((shop) => shop.isOpen && shop.approvalStatus === 'approved').length,
      activeRiders: riders.filter((rider) => rider.isActive && rider.approvalStatus === 'approved').length,
      gmv: orders.reduce((sum, order) => sum + order.totalAmount, 0),
    });
  });

  router.get('/admin/approvals', async (_request, response) => {
    const [shops, riders] = await Promise.all([listShops(), listRiders()]);

    return response.json({
      pendingShops: shops.filter((shop) => shop.approvalStatus === 'pending'),
      pendingRiders: riders.filter((rider) => rider.approvalStatus === 'pending'),
    });
  });

  router.get('/admin/agent-logs', async (_request, response) => {
    const logs = await listAgentLogs();
    return response.json({ logs });
  });

  router.get('/admin/orders', async (_request, response) => {
    const orders = await listOrders();
    return response.json({ orders });
  });

  router.get('/admin/analytics', async (_request, response) => {
    const [orders, products] = await Promise.all([listOrders(), listProducts()]);

    const revenueByDayMap = orders.reduce<Record<string, { date: string; revenue: number; orders: number }>>(
      (accumulator, order) => {
        const date = order.createdAt.slice(0, 10);

        if (!accumulator[date]) {
          accumulator[date] = { date, revenue: 0, orders: 0 };
        }

        accumulator[date].revenue += order.totalAmount;
        accumulator[date].orders += 1;
        return accumulator;
      },
      {},
    );

    const revenueByDay = Object.values(revenueByDayMap).sort((left, right) =>
      left.date.localeCompare(right.date),
    );

    const skuPerformance = products
      .map((product) => {
        const unitsSold = orders.reduce((sum, order) => {
          const matched = order.items.find((item) => item.productId === product._id);
          return sum + (matched?.qty ?? 0);
        }, 0);

        return {
          productId: product._id,
          name: product.name,
          category: product.category,
          unitsSold,
          revenue: unitsSold * product.price,
        };
      })
      .sort((left, right) => right.unitsSold - left.unitsSold)
      .slice(0, 10);

    return response.json({
      revenueByDay,
      topSkus: skuPerformance,
    });
  });

  router.get('/admin/shops', async (_request, response) => {
    const shops = await listShops();
    return response.json({ shops });
  });

  router.post('/admin/shops', async (request, response) => {
    const parsed = shopRegistrationSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid shop payload.' });
    }

    const shop = await createShop({
      _id: `shop-${randomUUID()}`,
      name: parsed.data.name,
      ownerName: parsed.data.ownerName,
      phone: parsed.data.phone,
      type: parsed.data.type,
      area: parsed.data.area,
      addressLine1: parsed.data.addressLine1,
      addressLine2: parsed.data.addressLine2,
      district: parsed.data.district,
      pincode: parsed.data.pincode,
      location: parsed.data.location,
      isOpen: true,
      rating: 4.5,
      onboardedVia: 'dashboard',
      accentColor: parsed.data.accentColor,
      description: parsed.data.description,
      offer: parsed.data.offer,
      imageUrl: parsed.data.imageUrl,
      approvalStatus: 'approved',
    });

    return response.status(201).json({ shop });
  });

  router.patch('/admin/shops/:id', async (request, response) => {
    const parsed = shopUpdateSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid shop update payload.' });
    }

    const shop = await updateShop(request.params.id, parsed.data);

    if (!shop) {
      return response.status(404).json({ error: 'Shop not found.' });
    }

    return response.json({ shop });
  });

  router.patch('/admin/shops/:id/approval', async (request, response) => {
    const parsed = approvalDecisionSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid shop approval payload.' });
    }

    const shop = await updateShopApprovalStatus(request.params.id, parsed.data.approvalStatus);

    if (!shop) {
      return response.status(404).json({ error: 'Shop not found.' });
    }

    return response.json({ shop });
  });

  router.get('/admin/riders', async (_request, response) => {
    const riders = await listRiders();
    return response.json({ riders });
  });

  router.patch('/admin/riders/:id/approval', async (request, response) => {
    const parsed = approvalDecisionSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid rider approval payload.' });
    }

    const rider = await updateRiderApprovalStatus(request.params.id, parsed.data.approvalStatus);

    if (!rider) {
      return response.status(404).json({ error: 'Rider not found.' });
    }

    return response.json({ rider });
  });

  router.get('/admin/live-map', async (_request, response) => {
    const [orders, shops, riders] = await Promise.all([listOrders(), listShops(), listRiders()]);
    const activeOrders = orders.filter(
      (order) => order.status !== 'delivered' && order.status !== 'cancelled',
    );

    const mapItems = activeOrders.map((order) => {
      const shop = shops.find((candidate) => candidate._id === order.shopId) ?? null;
      const rider = riders.find((candidate) => candidate._id === order.riderId) ?? null;

      return {
        orderId: order._id,
        status: order.status,
        shop: shop
          ? {
              id: shop._id,
              name: shop.name,
              location: shop.location,
            }
          : null,
        rider: rider
          ? {
              id: rider._id,
              name: rider.name,
              location: rider.currentLocation,
            }
          : null,
        customerLocation: order.customerLocation,
      };
    });

    return response.json({ orders: mapItems });
  });

  return router;
}
