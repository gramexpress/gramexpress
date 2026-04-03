import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import * as Location from 'expo-location';
import { Button, Chip, Surface, Text } from 'react-native-paper';

import { fetchRiderOrders, updateOrderStatus, updateRiderLocation } from '../services/api';
import { useSessionStore } from '../store/sessionStore';
import { palette } from '../theme';

type RiderOrder = {
  _id: string;
  status: string;
  totalAmount: number;
  deliveryFee: number;
  customerLocation: { lat: number; lng: number };
  createdAt: string;
  items: Array<{ name: string; qty: number; price: number }>;
  shop: {
    id: string;
    name: string;
    area: string;
    location: { lat: number; lng: number };
  } | null;
};

export function ActiveDeliveriesScreen() {
  const rider = useSessionStore((state) => state.rider);
  const updateSessionRider = useSessionStore((state) => state.updateRider);
  const [orders, setOrders] = useState<RiderOrder[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingActionId, setLoadingActionId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [locationMessage, setLocationMessage] = useState<string | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function requestPermission() {
      const permission = await Location.requestForegroundPermissionsAsync();

      if (mounted) {
        setPermissionGranted(permission.status === 'granted');
        if (permission.status !== 'granted') {
          setLocationMessage('Location permission is disabled. Delivery map updates are paused.');
        }
      }
    }

    void requestPermission();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!rider) {
      return;
    }

    const riderId = rider.id;
    let mounted = true;

    async function loadData() {
      try {
        const payload = await fetchRiderOrders(riderId);

        if (mounted) {
          setOrders(payload.orders);
          setErrorMessage(null);
        }
      } catch (error) {
        if (mounted) {
          setErrorMessage(error instanceof Error ? error.message : 'Unable to load rider orders.');
        }
      } finally {
        if (mounted) {
          setRefreshing(false);
        }
      }
    }

    async function syncLocation() {
      if (!permissionGranted) {
        return;
      }

      try {
        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        const currentLocation = {
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
        };

        const payload = await updateRiderLocation(riderId, currentLocation);

        if (mounted) {
          updateSessionRider({
            currentLocation: payload.rider.currentLocation,
          });
          setLocationMessage('Live rider location synced to backend.');
        }
      } catch (error) {
        if (mounted) {
          setLocationMessage(
            error instanceof Error ? error.message : 'Unable to sync rider location right now.',
          );
        }
      }
    }

    void loadData();
    void syncLocation();

    const interval = setInterval(() => {
      void loadData();
      void syncLocation();
    }, 25000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [permissionGranted, rider, updateSessionRider]);

  async function handleRefresh() {
    setRefreshing(true);

    if (!rider) {
      setRefreshing(false);
      return;
    }

    try {
      const payload = await fetchRiderOrders(rider.id);
      setOrders(payload.orders);
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to refresh rider orders.');
    } finally {
      setRefreshing(false);
    }
  }

  async function handleStatusUpdate(orderId: string, status: 'out_for_delivery' | 'delivered') {
    try {
      setLoadingActionId(orderId);
      await updateOrderStatus(orderId, status);

      if (rider) {
        const payload = await fetchRiderOrders(rider.id);
        setOrders(payload.orders);
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to update delivery status.');
    } finally {
      setLoadingActionId(null);
    }
  }

  const activeOrders = orders.filter((order) =>
    ['confirmed', 'packed', 'out_for_delivery'].includes(order.status),
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void handleRefresh()} />}
    >
      <Surface style={styles.hero} elevation={1}>
        <Text variant="labelLarge" style={styles.heroLabel}>
          LIVE RIDER FEED
        </Text>
        <Text variant="headlineMedium" style={styles.heroTitle}>
          Assigned deliveries
        </Text>
        <Text variant="bodyMedium" style={styles.heroSubtitle}>
          Track pickup readiness, start each trip, and close deliveries from one place.
        </Text>
        {errorMessage ? (
          <Text variant="bodySmall" style={styles.errorText}>
            {errorMessage}
          </Text>
        ) : null}
        {locationMessage ? (
          <Text variant="bodySmall" style={styles.locationText}>
            {locationMessage}
          </Text>
        ) : null}
      </Surface>

      {activeOrders.length ? (
        activeOrders.map((order) => {
          const totalItems = order.items.reduce((sum, item) => sum + item.qty, 0);
          const actionLabel =
            order.status === 'packed'
              ? 'Start trip'
              : order.status === 'out_for_delivery'
                ? 'Mark delivered'
                : null;

          return (
            <Surface key={order._id} style={styles.card} elevation={1}>
              <View style={styles.cardHeader}>
                <View>
                  <Text variant="titleMedium" style={styles.orderId}>
                    {order._id}
                  </Text>
                  <Text variant="bodySmall" style={styles.metaText}>
                    {new Date(order.createdAt).toLocaleString()}
                  </Text>
                </View>
                <Chip compact style={styles.statusChip}>
                  {order.status.replace(/_/g, ' ')}
                </Chip>
              </View>

              <Text variant="titleSmall" style={styles.shopName}>
                {order.shop?.name ?? 'Awaiting shop assignment'}
              </Text>
              <Text variant="bodySmall" style={styles.metaText}>
                {order.shop?.area ?? 'Shop area pending'} | {totalItems} items | Rs. {order.totalAmount}
              </Text>

              <View style={styles.itemsBlock}>
                {order.items.map((item) => (
                  <Text key={`${order._id}-${item.name}`} variant="bodyMedium" style={styles.itemText}>
                    {item.qty} x {item.name}
                  </Text>
                ))}
              </View>

              <View style={styles.coordinateCard}>
                <Text variant="labelMedium" style={styles.coordinateLabel}>
                  Pickup
                </Text>
                <Text variant="bodySmall" style={styles.metaText}>
                  {order.shop?.location.lat ?? '-'}, {order.shop?.location.lng ?? '-'}
                </Text>
                <Text variant="labelMedium" style={[styles.coordinateLabel, styles.dropLabel]}>
                  Drop
                </Text>
                <Text variant="bodySmall" style={styles.metaText}>
                  {order.customerLocation.lat}, {order.customerLocation.lng}
                </Text>
              </View>

              {actionLabel ? (
                <Button
                  mode="contained"
                  onPress={() =>
                    void handleStatusUpdate(
                      order._id,
                      order.status === 'packed' ? 'out_for_delivery' : 'delivered',
                    )
                  }
                  loading={loadingActionId === order._id}
                  disabled={loadingActionId === order._id}
                  style={styles.actionButton}
                >
                  {actionLabel}
                </Button>
              ) : (
                <View style={styles.waitingBanner}>
                  <Text variant="bodySmall" style={styles.waitingText}>
                    Waiting for shop to mark this order ready for pickup.
                  </Text>
                </View>
              )}
            </Surface>
          );
        })
      ) : (
        <Surface style={styles.emptyCard} elevation={1}>
          <Text variant="titleMedium" style={styles.emptyTitle}>
            No active deliveries
          </Text>
          <Text variant="bodyMedium" style={styles.metaText}>
            Once a shop packs an assigned order, it will appear here for trip start and delivery updates.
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
  hero: {
    borderRadius: 28,
    backgroundColor: palette.secondary,
    padding: 20,
  },
  heroLabel: {
    color: '#DDF6E5',
    letterSpacing: 2,
  },
  heroTitle: {
    marginTop: 10,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  heroSubtitle: {
    marginTop: 8,
    color: '#EAF8EF',
    lineHeight: 22,
  },
  errorText: {
    marginTop: 10,
    color: '#FFE1D9',
  },
  locationText: {
    marginTop: 8,
    color: '#EAF8EF',
  },
  card: {
    borderRadius: 24,
    backgroundColor: palette.card,
    padding: 18,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderId: {
    color: palette.text,
    fontWeight: '700',
  },
  metaText: {
    color: palette.textSecondary,
    lineHeight: 20,
  },
  statusChip: {
    backgroundColor: palette.warning,
  },
  shopName: {
    marginTop: 16,
    color: palette.text,
    fontWeight: '700',
  },
  itemsBlock: {
    marginTop: 14,
    gap: 6,
  },
  itemText: {
    color: palette.text,
  },
  coordinateCard: {
    marginTop: 16,
    borderRadius: 18,
    backgroundColor: palette.info,
    padding: 14,
  },
  coordinateLabel: {
    color: palette.secondary,
  },
  dropLabel: {
    marginTop: 10,
  },
  actionButton: {
    marginTop: 18,
    borderRadius: 16,
  },
  waitingBanner: {
    marginTop: 18,
    borderRadius: 16,
    backgroundColor: palette.success,
    padding: 12,
  },
  waitingText: {
    color: palette.secondary,
  },
  emptyCard: {
    borderRadius: 24,
    backgroundColor: palette.card,
    padding: 22,
  },
  emptyTitle: {
    color: palette.text,
    fontWeight: '700',
    marginBottom: 8,
  },
});
