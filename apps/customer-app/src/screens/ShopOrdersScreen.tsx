import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from 'react-native-paper';

import { AppHeader } from '../components/AppHeader';
import { fetchShopOrders, updateOrderStatus } from '../services/api';
import { useSessionStore } from '../store/sessionStore';
import { appTheme, palette } from '../theme';
import type { Order } from '../types/models';

export function ShopOrdersScreen() {
  const shopProfile = useSessionStore((state) => state.shopProfile);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadOrders() {
      if (!shopProfile) {
        return;
      }

      try {
        const response = await fetchShopOrders(shopProfile.id);

        if (mounted) {
          setOrders(response);
          setErrorMessage(null);
        }
      } catch (error) {
        if (mounted) {
          setErrorMessage(error instanceof Error ? error.message : 'Unable to load shop orders.');
        }
      }
    }

    void loadOrders();

    return () => {
      mounted = false;
    };
  }, [shopProfile]);

  async function handleStatusUpdate(orderId: string, nextStatus: 'confirmed' | 'packed') {
    try {
      setLoadingId(orderId);
      await updateOrderStatus(orderId, nextStatus);

      if (shopProfile) {
        const response = await fetchShopOrders(shopProfile.id);
        setOrders(response);
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to update shop order.');
    } finally {
      setLoadingId(null);
    }
  }

  const actionableOrders = orders.filter((order) =>
    ['pending', 'confirmed'].includes(order.status),
  );
  const completedOrders = orders.filter((order) =>
    ['packed', 'out_for_delivery', 'delivered'].includes(order.status),
  );

  return (
    <View style={styles.container}>
      <AppHeader subtitle={shopProfile?.approvalStatus ?? 'pending'} title={shopProfile?.name ?? 'Shop'} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.statusBanner}>
          <Text style={styles.statusBannerTitle}>Approval status: {shopProfile?.approvalStatus ?? 'pending'}</Text>
          <Text style={styles.statusBannerText}>
            Pending shops can prepare catalog and review orders, but they are listed to customers only after admin approval.
          </Text>
        </View>

        {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

        <Text style={styles.sectionTitle}>Incoming orders</Text>
        {actionableOrders.map((order) => (
          <View key={order.id} style={styles.card}>
            <Text style={styles.cardTitle}>{order.id}</Text>
            <Text style={styles.cardMeta}>{order.items.map((item) => `${item.qty}x ${item.name}`).join(', ')}</Text>
            <Text style={styles.cardMeta}>Status: {order.status.replace(/_/g, ' ')}</Text>
            <Text style={styles.cardAmount}>Rs. {order.totalAmount}</Text>
            <View style={styles.buttonRow}>
              {order.status === 'pending' ? (
                <Button
                  mode="contained"
                  onPress={() => void handleStatusUpdate(order.id, 'confirmed')}
                  loading={loadingId === order.id}
                >
                  Accept order
                </Button>
              ) : (
                <Button
                  mode="contained"
                  onPress={() => void handleStatusUpdate(order.id, 'packed')}
                  loading={loadingId === order.id}
                >
                  Mark ready
                </Button>
              )}
            </View>
          </View>
        ))}

        <Text style={styles.sectionTitle}>Active and completed</Text>
        {completedOrders.map((order) => (
          <View key={order.id} style={styles.card}>
            <Text style={styles.cardTitle}>{order.id}</Text>
            <Text style={styles.cardMeta}>{order.items.map((item) => item.name).join(', ')}</Text>
            <Text style={styles.cardMeta}>Status: {order.status.replace(/_/g, ' ')}</Text>
            <Text style={styles.cardMeta}>Total: Rs. {order.totalAmount}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 120,
  },
  statusBanner: {
    backgroundColor: palette.accentSaffron,
    borderRadius: 24,
    padding: 18,
    marginBottom: 20,
  },
  statusBannerTitle: {
    color: palette.primary,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 16,
  },
  statusBannerText: {
    marginTop: 8,
    color: palette.text,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    lineHeight: 20,
  },
  errorText: {
    color: palette.danger,
    fontFamily: appTheme.fonts.bodyMedium,
    marginBottom: 12,
  },
  sectionTitle: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 18,
    marginBottom: 12,
    marginTop: 6,
  },
  card: {
    backgroundColor: palette.card,
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: palette.border,
  },
  cardTitle: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 16,
  },
  cardMeta: {
    marginTop: 6,
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
  },
  cardAmount: {
    marginTop: 10,
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 14,
  },
  buttonRow: {
    marginTop: 14,
  },
});
