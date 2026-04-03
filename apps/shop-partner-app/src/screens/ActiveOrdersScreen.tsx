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
};

export function ActiveOrdersScreen() {
  const shop = useSessionStore((state) => state.shop);
  const clearSession = useSessionStore((state) => state.clearSession);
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
        response.orders.filter((order) => ['packed', 'out_for_delivery'].includes(order.status)),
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

  async function advance(orderId: string, currentStatus: string) {
    const nextStatus = currentStatus === 'packed' ? 'out_for_delivery' : 'delivered';
    await updateOrderStatus(orderId, nextStatus);
    await loadOrders();
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadOrders()} />}
      style={styles.container}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.heading}>Active Orders</Text>
          <Text style={styles.subheading}>{shop?.name}</Text>
        </View>
        <Button mode="outlined" onPress={clearSession}>
          Logout
        </Button>
      </View>

      {orders.map((order) => (
        <View key={order._id} style={styles.card}>
          <Text style={styles.orderId}>{order._id}</Text>
          <Text style={styles.status}>{order.status.replace(/_/g, ' ')}</Text>
          <Text style={styles.meta}>{order.items.map((item) => `${item.name} x${item.qty}`).join(', ')}</Text>
          <Text style={styles.amount}>Rs. {order.totalAmount}</Text>
          <Button mode="contained" onPress={() => void advance(order._id, order.status)} style={styles.button}>
            {order.status === 'packed' ? 'Mark Out for Delivery' : 'Mark Delivered'}
          </Button>
        </View>
      ))}

      {orders.length === 0 ? <Text style={styles.empty}>No active orders right now.</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: palette.background, flex: 1 },
  content: { padding: 20, paddingBottom: 120 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 18 },
  heading: { color: palette.text, fontSize: 28, fontWeight: '700' },
  subheading: { color: palette.textSecondary, marginTop: 6 },
  card: {
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 14,
    padding: 16,
  },
  orderId: { color: palette.secondary, fontSize: 13, fontWeight: '700' },
  status: {
    backgroundColor: palette.warning,
    borderRadius: 999,
    color: '#8C5A12',
    marginTop: 10,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 6,
    textTransform: 'capitalize',
    alignSelf: 'flex-start',
  },
  meta: { color: palette.text, fontSize: 14, lineHeight: 22, marginTop: 10 },
  amount: { color: palette.text, fontSize: 18, fontWeight: '700', marginTop: 12 },
  button: { marginTop: 14 },
  empty: { color: palette.textSecondary, marginTop: 12 },
});
