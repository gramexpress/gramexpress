export type Category = {
  id: string;
  label: string;
  kannadaLabel: string;
  icon: string;
  color: string;
};

export type Product = {
  id: string;
  shopId: string;
  name: string;
  subtitle: string;
  category?: string;
  price: number;
  unit: string;
  stock?: number;
  tag?: string;
  color: string;
};

export type Shop = {
  id: string;
  name: string;
  type: string;
  area: string;
  etaMinutes: number;
  distanceKm: number;
  rating: number;
  accentColor: string;
  description: string;
  offer: string;
  products: Product[];
};

export type Address = {
  label: string;
  line1: string;
  line2: string;
  district: string;
  pincode: string;
};

export type AppUser = {
  id: string;
  name: string;
  phone: string;
  email?: string;
  preferredLanguage: 'en' | 'kn';
  authProvider?: 'phone' | 'email' | 'google';
  addresses: Address[];
};

export type CartItem = Product & {
  quantity: number;
};

export type DeliveryAddress = {
  name: string;
  line1: string;
  line2: string;
  district: string;
  pincode: string;
};

export type PaymentMethod = 'upi' | 'cod';
export type PaymentStatus = 'paid' | 'pending' | 'failed';
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'packed'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type TrackingStep = {
  id: string;
  title: string;
  description: string;
  status: 'done' | 'live' | 'pending';
};

export type ChatMessage = {
  id: string;
  sender: 'agent' | 'user';
  text: string;
  timestamp: string;
};

export type PastOrder = {
  id: string;
  title: string;
  price: number;
  status: string;
  shopName: string;
};

export type Rider = {
  id: string;
  name: string;
  phone: string;
};

export type OrderItem = {
  productId: string;
  name: string;
  qty: number;
  price: number;
};

export type Order = {
  id: string;
  customerId: string;
  shopId: string;
  riderId: string | null;
  items: OrderItem[];
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  totalAmount: number;
  deliveryFee: number;
  createdAt: string;
  deliveredAt: string | null;
  agentRoutingLog: {
    candidatesConsidered: number;
    selectedShopReason: string;
    confidence: number;
  };
};

export type IntentPreview = {
  items: Array<{
    productId: string;
    name: string;
    qty: number;
    unit: string;
    category: string;
  }>;
  urgency: 'normal' | 'urgent';
  detected_language: 'en' | 'kn';
  needs_clarification: boolean;
  clarification_question: string | null;
  confidence: number;
};
