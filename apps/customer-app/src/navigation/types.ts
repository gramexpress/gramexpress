export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  ShopDetail: { shopId: string };
  Cart: undefined;
  OrderTracking: { orderId?: string };
  SupportChat: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Search: undefined;
  Orders: undefined;
  Profile: undefined;
};
