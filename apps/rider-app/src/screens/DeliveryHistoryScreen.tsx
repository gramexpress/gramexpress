import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Surface, Text } from 'react-native-paper';

import { fetchRiderOrders, fetchRiderSummary } from '../services/api';
import { useSessionStore } from '../store/sessionStore';
import { palette } from '../theme';

type RiderOrder = {
  _id: string;
  status: string;
  deliveryFee: number;
  createdAt: string;
  shop: { name: string; area: string } | null;
};

type RiderSummary = {
  assignedOrders: number;
  activeDeliveries: number;
  completedDeliveries: number;
  totalEarnings: number;
};

export function DeliveryHistoryScreen() {
  const rider = useSessionStore((state) => state.rider);
  const [orders, setOrders] = useState<RiderOrder[]>([]);
  const [summary, setSummary] = useState<RiderSummary | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!rider) {
      return;
    }

    const riderId = rider.id;
    let mounted = true;

    async function loadHistory() {
      try {
        const [ordersPayload, summaryPayload] = await Promise.all([
          fetchRiderOrders(riderId),
          fetchRiderSummary(riderId),
        ]);

        if (mounted) {
          setOrders(ordersPayload.orders);
          setSummary(summaryPayload.summary);
          setErrorMessage(null);
        }
      } catch (error) {
        if (mounted) {
          setErrorMessage(error instanceof Error ? error.message : 'Unable to load rider history.');
        }
      } finally {
        if (mounted) {
          setRefreshing(false);
        }
      }
    }

    void loadHistory();

    return () => {
      mounted = false;
    };
  }, [rider]);

  async function handleRefresh() {
    setRefreshing(true);

    if (!rider) {
      setRefreshing(false);
      return;
    }

    try {
      const [ordersPayload, summaryPayload] = await Promise.all([
        fetchRiderOrders(rider.id),
        fetchRiderSummary(rider.id),
      ]);
      setOrders(ordersPayload.orders);
      setSummary(summaryPayload.summary);
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to refresh rider history.');
    } finally {
      setRefreshing(false);
    }
  }

  const completedOrders = orders.filter((order) =>
    ['delivered', 'cancelled'].includes(order.status),
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void handleRefresh()} />}
    >
      <View style={styles.metricsRow}>
        <Surface style={styles.metricCard} elevation={1}>
          <Text variant="labelMedium" style={styles.metricLabel}>
            Completed
          </Text>
          <Text variant="headlineSmall" style={styles.metricValue}>
            {summary?.completedDeliveries ?? 0}
          </Text>
        </Surface>
        <Surface style={styles.metricCard} elevation={1}>
          <Text variant="labelMedium" style={styles.metricLabel}>
            Earnings
          </Text>
          <Text variant="headlineSmall" style={styles.metricValue}>
            Rs. {summary?.totalEarnings ?? 0}
          </Text>
        </Surface>
      </View>

      {errorMessage ? (
        <Surface style={styles.errorCard} elevation={1}>
          <Text variant="bodyMedium" style={styles.errorText}>
            {errorMessage}
          </Text>
        </Surface>
      ) : null}

      {completedOrders.length ? (
        completedOrders.map((order) => (
          <Surface key={order._id} style={styles.historyCard} elevation={1}>
            <View style={styles.historyHeader}>
              <Text variant="titleMedium" style={styles.orderId}>
                {order._id}
              </Text>
              <Text variant="labelMedium" style={styles.statusText}>
                {order.status.replace(/_/g, ' ')}
              </Text>
            </View>
            <Text variant="bodyMedium" style={styles.shopText}>
              {order.shop?.name ?? 'Shop unavailable'} | {order.shop?.area ?? 'Area unavailable'}
            </Text>
            <Text variant="bodySmall" style={styles.metaText}>
              {new Date(order.createdAt).toLocaleString()}
            </Text>
            <Text variant="bodyMedium" style={styles.earningText}>
              Delivery earning: Rs. {order.deliveryFee}
            </Text>
          </Surface>
        ))
      ) : (
        <Surface style={styles.emptyCard} elevation={1}>
          <Text variant="titleMedium" style={styles.emptyTitle}>
            Delivery history is empty
          </Text>
          <Text variant="bodyMedium" style={styles.metaText}>
            Completed or cancelled orders will appear here along with rider earnings.
          </Text>
        </Surface>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
  },
  content: {
    padding: 16,
    paddingBottom: 120,
    gap: 16,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  metricCard: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: palette.card,
    padding: 18,
  },
  metricLabel: {
    color: palette.textSecondary,
  },
  metricValue: {
    marginTop: 10,
    color: palette.text,
    fontWeight: '700',
  },
  errorCard: {
    borderRadius: 18,
    backgroundColor: palette.danger,
    padding: 14,
  },
  errorText: {
    color: '#8B2F1D',
  },
  historyCard: {
    borderRadius: 24,
    backgroundColor: palette.card,
    padding: 18,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderId: {
    color: palette.text,
    fontWeight: '700',
  },
  statusText: {
    color: palette.secondary,
    textTransform: 'capitalize',
  },
  shopText: {
    marginTop: 12,
    color: palette.text,
  },
  metaText: {
    marginTop: 6,
    color: palette.textSecondary,
  },
  earningText: {
    marginTop: 12,
    color: palette.primary,
    fontWeight: '700',
  },
  emptyCard: {
    borderRadius: 24,
    backgroundColor: palette.card,
    padding: 20,
  },
  emptyTitle: {
    color: palette.text,
    fontWeight: '700',
    marginBottom: 8,
  },
});
