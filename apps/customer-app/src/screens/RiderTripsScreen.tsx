import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { Button } from 'react-native-paper';

import { AppHeader } from '../components/AppHeader';
import { fetchRiderOrders, updateOrderStatus, updateRiderLocation } from '../services/api';
import { useSessionStore } from '../store/sessionStore';
import { appTheme, palette } from '../theme';
import type { Order } from '../types/models';

export function RiderTripsScreen() {
  const riderProfile = useSessionStore((state) => state.riderProfile);
  const updateRiderProfile = useSessionStore((state) => state.updateRiderProfile);
  const [orders, setOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  async function loadOrders() {
    if (!riderProfile) {
      return;
    }

    const response = await fetchRiderOrders(riderProfile.id);
    setOrders(response);
  }

  useEffect(() => {
    void loadOrders();
  }, [riderProfile?.id]);

  async function handleSyncLocation() {
    if (!riderProfile) {
      return;
    }

    const permission = await Location.requestForegroundPermissionsAsync();

    if (permission.status !== 'granted') {
      setMessage('Allow exact location to receive and complete nearby deliveries.');
      return;
    }

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });

    const updated = await updateRiderLocation(riderProfile.id, {
      lat: Number(position.coords.latitude.toFixed(6)),
      lng: Number(position.coords.longitude.toFixed(6)),
    });

    updateRiderProfile(updated);
    setMessage('Exact rider location synced.');
  }

  async function handleTripUpdate(orderId: string, status: 'out_for_delivery' | 'delivered') {
    await updateOrderStatus(orderId, status);
    await loadOrders();
  }

  const activeOrders = orders.filter((order) =>
    ['packed', 'out_for_delivery', 'confirmed'].includes(order.status),
  );
  const historyOrders = orders.filter((order) =>
    ['delivered', 'cancelled'].includes(order.status),
  );

  return (
    <View style={styles.container}>
      <AppHeader subtitle={`${riderProfile?.serviceRadiusKm ?? 10} km active radius`} title="Rider Trips" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <Text style={styles.heroTitle}>Delivery partner status: {riderProfile?.approvalStatus ?? 'pending'}</Text>
          <Text style={styles.heroText}>
            Riders are auto-assigned within the live dispatch radius. Exact location is used for pickup and delivery tracking.
          </Text>
          <Button mode="contained" onPress={() => void handleSyncLocation()} style={styles.heroButton}>
            Sync exact location
          </Button>
          {message ? <Text style={styles.heroText}>{message}</Text> : null}
        </View>

        <Text style={styles.sectionTitle}>Active trips</Text>
        {activeOrders.map((order) => (
          <View key={order.id} style={styles.card}>
            <Text style={styles.cardTitle}>{order.id}</Text>
            <Text style={styles.cardMeta}>Pickup: {order.shop?.name ?? 'Shop pending'}</Text>
            <Text style={styles.cardMeta}>Status: {order.status.replace(/_/g, ' ')}</Text>
            <Text style={styles.cardMeta}>Amount: Rs. {order.totalAmount}</Text>
            <View style={styles.buttonRow}>
              {order.status === 'packed' ? (
                <Button mode="contained" onPress={() => void handleTripUpdate(order.id, 'out_for_delivery')}>
                  Picked up
                </Button>
              ) : order.status === 'out_for_delivery' ? (
                <Button mode="contained" onPress={() => void handleTripUpdate(order.id, 'delivered')}>
                  Complete with OTP
                </Button>
              ) : (
                <Text style={styles.waitText}>Waiting for shop readiness</Text>
              )}
            </View>
          </View>
        ))}

        <Text style={styles.sectionTitle}>Trip history</Text>
        {historyOrders.map((order) => (
          <View key={order.id} style={styles.card}>
            <Text style={styles.cardTitle}>{order.id}</Text>
            <Text style={styles.cardMeta}>Status: {order.status.replace(/_/g, ' ')}</Text>
            <Text style={styles.cardMeta}>Earnings: Rs. {order.deliveryFee}</Text>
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
  heroCard: {
    backgroundColor: palette.secondary,
    borderRadius: 24,
    padding: 18,
    marginBottom: 20,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 18,
  },
  heroText: {
    color: '#E8F6EF',
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    lineHeight: 20,
    marginTop: 8,
  },
  heroButton: {
    marginTop: 16,
  },
  sectionTitle: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 18,
    marginBottom: 12,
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
  buttonRow: {
    marginTop: 14,
  },
  waitText: {
    color: palette.primary,
    fontFamily: appTheme.fonts.bodyMedium,
  },
});
