import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from 'react-native-paper';

import { fetchShopOrders, updateOrderStatus } from '../services/api';
import { useSessionStore } from '../store/sessionStore';
import { palette } from '../theme';

type ShopOrder = {
  _id: string;
  items: Array<{ name: string; qty: number; price: number }>;
  status: string;
  totalAmount: number;
  createdAt: string;
};

export function IncomingOrdersScreen() {
  const shop = useSessionStore((state) => state.shop);
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadOrders = useCallback(async () => {
    if (!shop) {
      return;
    }

    setRefreshing(true);
    try {
      const response = await fetchShopOrders(shop.id);
      setOrders(
        response.orders.filter((order) => ['pending', 'confirmed'].includes(order.status)),
      );
    } finally {
      setRefreshing(false);
    }
  }, [shop]);

  useFocusEffect(
    useCallback(() => {
      void loadOrders();
    }, [loadOrders]),
  );

  async function update(orderId: string, status: string) {
    await updateOrderStatus(orderId, status);
    await loadOrders();
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadOrders()} />}
      style={styles.container}
    >
      <Text style={styles.heading}>Incoming Orders</Text>
      <Text style={styles.subheading}>{shop?.name} | {shop?.area}</Text>

      {orders.map((order) => (
        <View key={order._id} style={styles.card}>
          <Text style={styles.orderId}>{order._id}</Text>
          <Text style={styles.meta}>{order.items.map((item) => `${item.name} x${item.qty}`).join(', ')}</Text>
          <Text style={styles.amount}>Rs. {order.totalAmount}</Text>
          <View style={styles.actions}>
            <Button mode="contained" onPress={() => void update(order._id, 'packed')}>
              Accept
            </Button>
            <Button mode="outlined" onPress={() => void update(order._id, 'cancelled')}>
              Reject
            </Button>
          </View>
        </View>
      ))}

      {orders.length === 0 ? <Text style={styles.empty}>No incoming orders right now.</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: palette.background, flex: 1 },
  content: { padding: 20, paddingBottom: 120 },
  heading: { color: palette.text, fontSize: 28, fontWeight: '700' },
  subheading: { color: palette.textSecondary, marginTop: 6, marginBottom: 18 },
  card: {
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 14,
    padding: 16,
  },
  orderId: { color: palette.secondary, fontSize: 13, fontWeight: '700' },
  meta: { color: palette.text, fontSize: 14, lineHeight: 22, marginTop: 10 },
  amount: { color: palette.text, fontSize: 18, fontWeight: '700', marginTop: 12 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  empty: { color: palette.textSecondary, marginTop: 12 },
});
