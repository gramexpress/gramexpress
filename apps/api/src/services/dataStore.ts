import { randomUUID } from 'node:crypto';

import { env } from '../config/env.js';
import { isDatabaseConnected } from '../config/db.js';
import { AgentLogModel } from '../models/AgentLog.js';
import { OrderModel } from '../models/Order.js';
import { ProductModel } from '../models/Product.js';
import { RiderModel } from '../models/Rider.js';
import { ShopModel } from '../models/Shop.js';
import { UserModel } from '../models/User.js';
import {
  demoAgentLogs,
  demoOrders,
  demoProducts,
  demoRiders,
  demoShops,
  demoUsers,
} from '../seed/demoData.js';
import type {
  ApprovalStatus,
  AgentLogRecord,
  Coordinates,
  OrderRecord,
  OrderStatus,
  ProductRecord,
  RiderRecord,
  ShopRecord,
  UserRecord,
} from '../types/domain.js';

const otpStore = new Map<string, { verificationId: string; otp: string; channel: 'phone' | 'email' }>();

const memory = {
  users: cloneRecords(demoUsers),
  shops: cloneRecords(demoShops),
  products: cloneRecords(demoProducts),
  riders: cloneRecords(demoRiders),
  orders: cloneRecords(demoOrders),
  agentLogs: cloneRecords(demoAgentLogs),
};

function cloneRecords<T>(records: T[]): T[] {
  return JSON.parse(JSON.stringify(records)) as T[];
}

function buildSyntheticPhone(seed: string) {
  const digits = seed.replace(/[^\d]/g, '');
  return `+91${digits.padEnd(10, '0').slice(0, 10)}`;
}

async function collectionHasDocuments(model: { countDocuments: () => Promise<number> }) {
  return (await model.countDocuments()) > 0;
}

export async function seedDatabase() {
  if (!isDatabaseConnected() || !env.SEED_DEMO_DATA) {
    return;
  }

  if (!(await collectionHasDocuments(UserModel))) {
    await UserModel.insertMany(demoUsers);
  }

  if (!(await collectionHasDocuments(ShopModel))) {
    await ShopModel.insertMany(demoShops);
  }

  if (!(await collectionHasDocuments(ProductModel))) {
    await ProductModel.insertMany(demoProducts);
  }

  if (!(await collectionHasDocuments(RiderModel))) {
    await RiderModel.insertMany(demoRiders);
  }

  if (!(await collectionHasDocuments(OrderModel))) {
    await OrderModel.insertMany(demoOrders);
  }

  if (!(await collectionHasDocuments(AgentLogModel))) {
    await AgentLogModel.insertMany(demoAgentLogs);
  }
}

export function createOtp(phone: string) {
  const verificationId = randomUUID();
  otpStore.set(phone, { verificationId, otp: '123456', channel: 'phone' });
  return { verificationId, otp: '123456' };
}

export function createEmailOtp(email: string) {
  const verificationId = randomUUID();
  otpStore.set(email.toLowerCase(), { verificationId, otp: '654321', channel: 'email' });
  return { verificationId, otp: '654321' };
}

export async function verifyOtp(verificationId: string, phone: string, otp: string) {
  const storedOtp = otpStore.get(phone);

  if (
    !storedOtp ||
    storedOtp.channel !== 'phone' ||
    storedOtp.verificationId !== verificationId ||
    storedOtp.otp !== otp
  ) {
    return null;
  }

  let user = await findUserByPhone(phone);

  if (!user) {
    user = await upsertUser({
      _id: `user-${phone.replace(/[^\d]/g, '')}`,
      name: 'GramExpress Customer',
      phone,
      email: undefined,
      role: 'customer',
      preferredLanguage: 'en',
      authProvider: 'phone',
      addresses: cloneRecords(demoUsers[0].addresses),
    });
  }

  return user;
}

export async function verifyEmailOtp(
  verificationId: string,
  email: string,
  otp: string,
  preferredLanguage: 'en' | 'kn',
) {
  const normalizedEmail = email.toLowerCase();
  const storedOtp = otpStore.get(normalizedEmail);

  if (
    !storedOtp ||
    storedOtp.channel !== 'email' ||
    storedOtp.verificationId !== verificationId ||
    storedOtp.otp !== otp
  ) {
    return null;
  }

  let user = await findUserByEmail(normalizedEmail);

  if (!user) {
    user = await upsertUser({
      _id: `user-email-${normalizedEmail.replace(/[^a-z0-9]/gi, '-')}`,
      name: normalizedEmail.split('@')[0],
      phone: buildSyntheticPhone(normalizedEmail),
      email: normalizedEmail,
      role: 'customer',
      preferredLanguage,
      authProvider: 'email',
      addresses: cloneRecords(demoUsers[0].addresses),
    });
  }

  return user;
}

export async function signInWithPhonePrototype(
  phone: string,
  preferredLanguage: 'en' | 'kn',
) {
  let user = await findUserByPhone(phone);

  if (!user) {
    user = await upsertUser({
      _id: `user-${phone.replace(/[^\d]/g, '')}`,
      name: 'GramExpress Customer',
      phone,
      email: undefined,
      role: 'customer',
      preferredLanguage,
      authProvider: 'phone',
      addresses: cloneRecords(demoUsers[0].addresses),
    });
  }

  return user;
}

export async function signInWithGoogle(
  email: string,
  preferredLanguage: 'en' | 'kn',
) {
  const normalizedEmail = email.toLowerCase();
  let user = await findUserByEmail(normalizedEmail);

  if (!user) {
    user = await upsertUser({
      _id: `user-google-${normalizedEmail.replace(/[^a-z0-9]/gi, '-')}`,
      name: normalizedEmail.split('@')[0],
      phone: buildSyntheticPhone(normalizedEmail),
      email: normalizedEmail,
      role: 'customer',
      preferredLanguage,
      authProvider: 'google',
      addresses: cloneRecords(demoUsers[0].addresses),
    });
  }

  return user;
}

export async function findUserByPhone(phone: string) {
  if (isDatabaseConnected()) {
    return (await UserModel.findOne({ phone }).lean()) as UserRecord | null;
  }

  return memory.users.find((user) => user.phone === phone) ?? null;
}

export async function findUserByEmail(email: string) {
  if (isDatabaseConnected()) {
    return (await UserModel.findOne({ email }).lean()) as UserRecord | null;
  }

  return memory.users.find((user) => user.email?.toLowerCase() === email.toLowerCase()) ?? null;
}

export async function findUserByFirebaseUid(firebaseUid: string) {
  if (isDatabaseConnected()) {
    return (await UserModel.findOne({ firebaseUid }).lean()) as UserRecord | null;
  }

  return memory.users.find((user) => user.firebaseUid === firebaseUid) ?? null;
}

export async function getUserById(userId: string) {
  if (isDatabaseConnected()) {
    return (await UserModel.findById(userId).lean()) as UserRecord | null;
  }

  return memory.users.find((user) => user._id === userId) ?? null;
}

export async function upsertUser(user: UserRecord) {
  if (isDatabaseConnected()) {
    await UserModel.updateOne({ _id: user._id }, user, { upsert: true });
    return (await UserModel.findById(user._id).lean()) as UserRecord;
  }

  const index = memory.users.findIndex((record) => record._id === user._id);

  if (index >= 0) {
    memory.users[index] = user;
  } else {
    memory.users.push(user);
  }

  return user;
}

export async function listShops() {
  if (isDatabaseConnected()) {
    return (await ShopModel.find().lean()) as ShopRecord[];
  }

  return cloneRecords(memory.shops);
}

export async function getShopById(shopId: string) {
  if (isDatabaseConnected()) {
    return (await ShopModel.findById(shopId).lean()) as ShopRecord | null;
  }

  return memory.shops.find((shop) => shop._id === shopId) ?? null;
}

export async function findShopByPhone(phone: string) {
  if (isDatabaseConnected()) {
    return (await ShopModel.findOne({ phone }).lean()) as ShopRecord | null;
  }

  return memory.shops.find((shop) => shop.phone === phone) ?? null;
}

export async function listProducts() {
  if (isDatabaseConnected()) {
    return (await ProductModel.find().lean()) as ProductRecord[];
  }

  return cloneRecords(memory.products);
}

export async function listProductsByShop(shopId: string) {
  if (isDatabaseConnected()) {
    return (await ProductModel.find({ shopId }).lean()) as ProductRecord[];
  }

  return memory.products.filter((product) => product.shopId === shopId);
}

export async function getProductById(productId: string) {
  if (isDatabaseConnected()) {
    return (await ProductModel.findById(productId).lean()) as ProductRecord | null;
  }

  return memory.products.find((product) => product._id === productId) ?? null;
}

export async function createProduct(product: ProductRecord) {
  if (isDatabaseConnected()) {
    await ProductModel.create(product);
    return (await ProductModel.findById(product._id).lean()) as ProductRecord;
  }

  memory.products.push(product);
  return product;
}

export async function updateProduct(
  productId: string,
  updates: Partial<Omit<ProductRecord, '_id' | 'shopId'>>,
) {
  if (isDatabaseConnected()) {
    await ProductModel.updateOne({ _id: productId }, updates);
    return (await ProductModel.findById(productId).lean()) as ProductRecord | null;
  }

  const targetProduct = memory.products.find((product) => product._id === productId);

  if (!targetProduct) {
    return null;
  }

  Object.assign(targetProduct, updates);
  return targetProduct;
}

export async function deleteProduct(productId: string) {
  if (isDatabaseConnected()) {
    const existing = (await ProductModel.findById(productId).lean()) as ProductRecord | null;

    if (!existing) {
      return null;
    }

    await ProductModel.deleteOne({ _id: productId });
    return existing;
  }

  const index = memory.products.findIndex((product) => product._id === productId);

  if (index < 0) {
    return null;
  }

  const [deleted] = memory.products.splice(index, 1);
  return deleted;
}

export async function listRiders() {
  if (isDatabaseConnected()) {
    return (await RiderModel.find().lean()) as RiderRecord[];
  }

  return cloneRecords(memory.riders);
}

export async function listOrders() {
  if (isDatabaseConnected()) {
    return (await OrderModel.find().sort({ createdAt: -1 }).lean()) as OrderRecord[];
  }

  return cloneRecords(memory.orders).sort((left, right) =>
    right.createdAt.localeCompare(left.createdAt),
  );
}

export async function listOrdersByCustomer(customerId: string) {
  if (isDatabaseConnected()) {
    return (await OrderModel.find({ customerId }).sort({ createdAt: -1 }).lean()) as OrderRecord[];
  }

  return memory.orders
    .filter((order) => order.customerId === customerId)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

export async function listOrdersByShop(shopId: string) {
  if (isDatabaseConnected()) {
    return (await OrderModel.find({ shopId }).sort({ createdAt: -1 }).lean()) as OrderRecord[];
  }

  return memory.orders
    .filter((order) => order.shopId === shopId)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

export async function listOrdersByRider(riderId: string) {
  if (isDatabaseConnected()) {
    return (await OrderModel.find({ riderId }).sort({ createdAt: -1 }).lean()) as OrderRecord[];
  }

  return memory.orders
    .filter((order) => order.riderId === riderId)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

export async function getShopInsights(shopId: string) {
  const orders = await listOrdersByShop(shopId);
  const products = await listProductsByShop(shopId);

  const totalRevenue = orders.reduce((sum, order) => sum + order.totalAmount, 0);
  const topProducts = products
    .map((product) => {
      const unitsSold = orders.reduce((sum, order) => {
        const matched = order.items.find((item) => item.productId === product._id);
        return sum + (matched?.qty ?? 0);
      }, 0);

      return {
        productId: product._id,
        name: product.name,
        unitsSold,
      };
    })
    .sort((left, right) => right.unitsSold - left.unitsSold)
    .slice(0, 5);

  return {
    totalOrders: orders.length,
    totalRevenue,
    averageOrderValue: orders.length ? Number((totalRevenue / orders.length).toFixed(2)) : 0,
    topProducts,
  };
}

export async function getOrderById(orderId: string) {
  if (isDatabaseConnected()) {
    return (await OrderModel.findById(orderId).lean()) as OrderRecord | null;
  }

  return memory.orders.find((order) => order._id === orderId) ?? null;
}

export async function createOrder(order: OrderRecord) {
  if (isDatabaseConnected()) {
    await OrderModel.create(order);
    return (await OrderModel.findById(order._id).lean()) as OrderRecord;
  }

  memory.orders.unshift(order);
  return order;
}

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  if (isDatabaseConnected()) {
    await OrderModel.updateOne(
      { _id: orderId },
      { status, deliveredAt: status === 'delivered' ? new Date().toISOString() : null },
    );
    return (await OrderModel.findById(orderId).lean()) as OrderRecord | null;
  }

  const targetOrder = memory.orders.find((order) => order._id === orderId);

  if (!targetOrder) {
    return null;
  }

  targetOrder.status = status;
  targetOrder.deliveredAt = status === 'delivered' ? new Date().toISOString() : null;
  return targetOrder;
}

export async function assignRiderToOrder(orderId: string, riderId: string | null) {
  if (isDatabaseConnected()) {
    await OrderModel.updateOne(
      { _id: orderId },
      { riderId },
    );
    return (await OrderModel.findById(orderId).lean()) as OrderRecord | null;
  }

  const targetOrder = memory.orders.find((order) => order._id === orderId);

  if (!targetOrder) {
    return null;
  }

  targetOrder.riderId = riderId;
  return targetOrder;
}

export async function createShop(shop: ShopRecord) {
  if (isDatabaseConnected()) {
    await ShopModel.create(shop);
    return (await ShopModel.findById(shop._id).lean()) as ShopRecord;
  }

  memory.shops.push(shop);
  return shop;
}

export async function updateShop(
  shopId: string,
  updates: Partial<Omit<ShopRecord, '_id'>>,
) {
  if (isDatabaseConnected()) {
    await ShopModel.updateOne({ _id: shopId }, updates);
    return (await ShopModel.findById(shopId).lean()) as ShopRecord | null;
  }

  const targetShop = memory.shops.find((shop) => shop._id === shopId);

  if (!targetShop) {
    return null;
  }

  Object.assign(targetShop, updates);
  return targetShop;
}

export async function updateShopApprovalStatus(shopId: string, approvalStatus: ApprovalStatus) {
  return updateShop(shopId, { approvalStatus });
}

export async function getRiderById(riderId: string) {
  if (isDatabaseConnected()) {
    return (await RiderModel.findById(riderId).lean()) as RiderRecord | null;
  }

  return memory.riders.find((rider) => rider._id === riderId) ?? null;
}

export async function findRiderByPhone(phone: string) {
  if (isDatabaseConnected()) {
    return (await RiderModel.findOne({ phone }).lean()) as RiderRecord | null;
  }

  return memory.riders.find((rider) => rider.phone === phone) ?? null;
}

export async function createRider(rider: RiderRecord) {
  if (isDatabaseConnected()) {
    await RiderModel.create(rider);
    return (await RiderModel.findById(rider._id).lean()) as RiderRecord;
  }

  memory.riders.push(rider);
  return rider;
}

export async function updateRider(
  riderId: string,
  updates: Partial<Omit<RiderRecord, '_id'>>,
) {
  if (isDatabaseConnected()) {
    await RiderModel.updateOne({ _id: riderId }, updates);
    return (await RiderModel.findById(riderId).lean()) as RiderRecord | null;
  }

  const targetRider = memory.riders.find((rider) => rider._id === riderId);

  if (!targetRider) {
    return null;
  }

  Object.assign(targetRider, updates);
  return targetRider;
}

export async function updateRiderApprovalStatus(
  riderId: string,
  approvalStatus: ApprovalStatus,
) {
  return updateRider(riderId, { approvalStatus });
}

export async function updateRiderLocation(riderId: string, currentLocation: Coordinates) {
  if (isDatabaseConnected()) {
    await RiderModel.updateOne({ _id: riderId }, { currentLocation });
    return (await RiderModel.findById(riderId).lean()) as RiderRecord | null;
  }

  const targetRider = memory.riders.find((rider) => rider._id === riderId);

  if (!targetRider) {
    return null;
  }

  targetRider.currentLocation = currentLocation;
  return targetRider;
}

export async function registerDeviceToken(
  role: 'customer' | 'shop_owner' | 'rider',
  entityId: string,
  deviceToken: string,
) {
  if (isDatabaseConnected()) {
    if (role === 'customer') {
      await UserModel.updateOne({ _id: entityId }, { $addToSet: { deviceTokens: deviceToken } });
      return (await UserModel.findById(entityId).lean()) as UserRecord | null;
    }

    if (role === 'shop_owner') {
      await ShopModel.updateOne({ _id: entityId }, { $addToSet: { deviceTokens: deviceToken } });
      return (await ShopModel.findById(entityId).lean()) as ShopRecord | null;
    }

    await RiderModel.updateOne({ _id: entityId }, { $addToSet: { deviceTokens: deviceToken } });
    return (await RiderModel.findById(entityId).lean()) as RiderRecord | null;
  }

  if (role === 'customer') {
    const user = memory.users.find((candidate) => candidate._id === entityId) ?? null;

    if (!user) {
      return null;
    }

    user.deviceTokens = Array.from(new Set([...(user.deviceTokens ?? []), deviceToken]));
    return user;
  }

  if (role === 'shop_owner') {
    const shop = memory.shops.find((candidate) => candidate._id === entityId) ?? null;

    if (!shop) {
      return null;
    }

    shop.deviceTokens = Array.from(new Set([...(shop.deviceTokens ?? []), deviceToken]));
    return shop;
  }

  const rider = memory.riders.find((candidate) => candidate._id === entityId) ?? null;

  if (!rider) {
    return null;
  }

  rider.deviceTokens = Array.from(new Set([...(rider.deviceTokens ?? []), deviceToken]));
  return rider;
}

export async function getRiderSummary(riderId: string) {
  const orders = await listOrdersByRider(riderId);
  const deliveredOrders = orders.filter((order) => order.status === 'delivered');
  const inFlightOrders = orders.filter(
    (order) => order.status === 'packed' || order.status === 'out_for_delivery',
  );

  return {
    assignedOrders: orders.length,
    activeDeliveries: inFlightOrders.length,
    completedDeliveries: deliveredOrders.length,
    totalEarnings: deliveredOrders.reduce((sum, order) => sum + order.deliveryFee, 0),
  };
}

export async function createAgentLog(
  payload: Omit<AgentLogRecord, '_id' | 'createdAt'> & { _id?: string; createdAt?: string },
) {
  const log: AgentLogRecord = {
    _id: payload._id ?? `agent-log-${randomUUID()}`,
    createdAt: payload.createdAt ?? new Date().toISOString(),
    agent: payload.agent,
    action: payload.action,
    confidence: payload.confidence,
    escalated: payload.escalated,
    input: payload.input,
    output: payload.output,
  };

  if (isDatabaseConnected()) {
    await AgentLogModel.create(log);
    return (await AgentLogModel.findById(log._id).lean()) as AgentLogRecord;
  }

  memory.agentLogs.unshift(log);
  return log;
}

export async function listAgentLogs() {
  if (isDatabaseConnected()) {
    return (await AgentLogModel.find().sort({ createdAt: -1 }).lean()) as AgentLogRecord[];
  }

  return cloneRecords(memory.agentLogs).sort((left, right) =>
    right.createdAt.localeCompare(left.createdAt),
  );
}
