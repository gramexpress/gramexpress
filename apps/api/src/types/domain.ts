export type UserRole = 'customer' | 'shop_owner' | 'rider' | 'admin';
export type ShopType = 'kirana' | 'medical' | 'bakery';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type VehicleType = 'electric' | 'petrol';
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'packed'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';
export type PaymentMethod = 'upi' | 'cod';
export type PaymentStatus = 'paid' | 'pending' | 'failed';
export type AgentName =
  | 'intent-parser'
  | 'smart-routing'
  | 'support-agent'
  | 'demand-forecasting';

export type Coordinates = {
  lat: number;
  lng: number;
};

export type Address = {
  label: string;
  line1: string;
  line2: string;
  district: string;
  pincode: string;
};

export type UserRecord = {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  role: UserRole;
  preferredLanguage: 'en' | 'kn';
  authProvider?: 'phone' | 'email' | 'google' | 'firebase';
  firebaseUid?: string;
  deviceTokens?: string[];
  addresses: Address[];
};

export type ShopRecord = {
  _id: string;
  name: string;
  ownerName: string;
  phone: string;
  type: ShopType;
  area: string;
  addressLine1: string;
  addressLine2: string;
  district: string;
  pincode: string;
  location: Coordinates;
  isOpen: boolean;
  rating: number;
  onboardedVia: 'whatsapp' | 'dashboard';
  accentColor: string;
  description: string;
  offer: string;
  imageUrl?: string;
  approvalStatus: ApprovalStatus;
  ownerUserId?: string;
  deviceTokens?: string[];
};

export type ProductRecord = {
  _id: string;
  shopId: string;
  name: string;
  subtitle: string;
  category: string;
  unit: string;
  price: number;
  stock: number;
  color: string;
  tag?: string;
  imageUrl?: string;
};

export type RiderRecord = {
  _id: string;
  name: string;
  phone: string;
  age: number;
  vehicleType: VehicleType;
  photoUrl?: string;
  isActive: boolean;
  currentLocation: Coordinates;
  approvalStatus: ApprovalStatus;
  serviceRadiusKm: number;
  maxServiceRadiusKm: number;
  deviceTokens?: string[];
};

export type OrderItemRecord = {
  productId: string;
  name: string;
  qty: number;
  price: number;
};

export type OrderRecord = {
  _id: string;
  customerId: string;
  shopId: string;
  riderId: string | null;
  items: OrderItemRecord[];
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  totalAmount: number;
  deliveryFee: number;
  customerLocation: Coordinates;
  agentRoutingLog: {
    candidatesConsidered: number;
    selectedShopReason: string;
    confidence: number;
  };
  createdAt: string;
  deliveredAt: string | null;
};

export type AgentLogRecord = {
  _id: string;
  agent: AgentName;
  action: string;
  confidence: number;
  escalated: boolean;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  createdAt: string;
};
