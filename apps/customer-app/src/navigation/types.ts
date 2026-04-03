export type RootStackParamList = {
  Auth: undefined;
  CustomerMain: undefined;
  ShopMain: undefined;
  RiderMain: undefined;
  ShopDetail: { shopId: string };
  Cart: undefined;
  OrderTracking: { orderId?: string };
  SupportChat: undefined;
};

export type CustomerTabParamList = {
  Home: undefined;
  Search: undefined;
  Orders: undefined;
  Profile: undefined;
};

export type ShopTabParamList = {
  ShopOrders: undefined;
  ShopCatalog: undefined;
  ShopAccount: undefined;
};

export type RiderTabParamList = {
  RiderTrips: undefined;
  RiderAccount: undefined;
};
