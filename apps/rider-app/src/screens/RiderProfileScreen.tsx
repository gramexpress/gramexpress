import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as Location from 'expo-location';
import { Button, Surface, Switch, Text } from 'react-native-paper';

import { fetchRiderSummary, updateRiderAvailability, updateRiderLocation } from '../services/api';
import { useSessionStore } from '../store/sessionStore';
import { palette } from '../theme';

type RiderSummary = {
  assignedOrders: number;
  activeDeliveries: number;
  completedDeliveries: number;
  totalEarnings: number;
};

export function RiderProfileScreen() {
  const rider = useSessionStore((state) => state.rider);
  const updateSessionRider = useSessionStore((state) => state.updateRider);
  const clearSession = useSessionStore((state) => state.clearSession);
  const [summary, setSummary] = useState<RiderSummary | null>(null);
  const [updatingAvailability, setUpdatingAvailability] = useState(false);
  const [syncingLocation, setSyncingLocation] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!rider) {
      return;
    }

    const riderId = rider.id;
    let mounted = true;

    async function loadSummary() {
      try {
        const payload = await fetchRiderSummary(riderId);

        if (mounted) {
          setSummary(payload.summary);
        }
      } catch (error) {
        if (mounted) {
          setMessage(error instanceof Error ? error.message : 'Unable to load rider profile.');
        }
      }
    }

    void loadSummary();

    return () => {
      mounted = false;
    };
  }, [rider]);

  async function handleAvailabilityToggle(nextValue: boolean) {
    if (!rider) {
      return;
    }

    try {
      setUpdatingAvailability(true);
      const payload = await updateRiderAvailability(rider.id, nextValue);
      updateSessionRider({ isActive: payload.rider.isActive });
      setMessage(nextValue ? 'Rider is now available for dispatch.' : 'Rider is paused for dispatch.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to update rider availability.');
    } finally {
      setUpdatingAvailability(false);
    }
  }

  async function handleLocationSync() {
    if (!rider) {
      return;
    }

    try {
      setSyncingLocation(true);
      setMessage(null);
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        setMessage('Enable location permission to push rider coordinates.');
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const currentLocation = {
        lat: Number(position.coords.latitude.toFixed(6)),
        lng: Number(position.coords.longitude.toFixed(6)),
      };

      const payload = await updateRiderLocation(rider.id, currentLocation);
      updateSessionRider({ currentLocation: payload.rider.currentLocation });
      setMessage('Current rider position synced successfully.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to sync rider location.');
    } finally {
      setSyncingLocation(false);
    }
  }

  return (
    <View style={styles.screen}>
      <Surface style={styles.profileCard} elevation={1}>
        <Text variant="headlineSmall" style={styles.name}>
          {rider?.name ?? 'Rider'}
        </Text>
        <Text variant="bodyMedium" style={styles.metaText}>
          {rider?.phone}
        </Text>
        <Text variant="bodySmall" style={styles.metaText}>
          Last location: {rider?.currentLocation.lat ?? '-'}, {rider?.currentLocation.lng ?? '-'}
        </Text>
      </Surface>

      <Surface style={styles.statusCard} elevation={1}>
        <View style={styles.statusRow}>
          <View style={styles.statusTextBlock}>
            <Text variant="titleMedium" style={styles.cardTitle}>
              Accept new orders
            </Text>
            <Text variant="bodySmall" style={styles.metaText}>
              Toggle rider availability for dispatch assignments.
            </Text>
          </View>
          <Switch
            value={rider?.isActive ?? false}
            onValueChange={(nextValue) => void handleAvailabilityToggle(nextValue)}
            disabled={updatingAvailability}
          />
        </View>
      </Surface>

      <Surface style={styles.summaryCard} elevation={1}>
        <Text variant="titleMedium" style={styles.cardTitle}>
          Rider summary
        </Text>
        <Text variant="bodyMedium" style={styles.metricText}>
          Assigned orders: {summary?.assignedOrders ?? 0}
        </Text>
        <Text variant="bodyMedium" style={styles.metricText}>
          Active deliveries: {summary?.activeDeliveries ?? 0}
        </Text>
        <Text variant="bodyMedium" style={styles.metricText}>
          Completed deliveries: {summary?.completedDeliveries ?? 0}
        </Text>
        <Text variant="bodyMedium" style={styles.metricText}>
          Total earnings: Rs. {summary?.totalEarnings ?? 0}
        </Text>
      </Surface>

      <Button
        mode="contained"
        onPress={() => void handleLocationSync()}
        loading={syncingLocation}
        disabled={syncingLocation}
        style={styles.primaryButton}
      >
        Sync current location
      </Button>

      <Button mode="outlined" onPress={() => clearSession()} style={styles.secondaryButton}>
        Sign out
      </Button>

      {message ? (
        <Surface style={styles.messageCard} elevation={1}>
          <Text variant="bodySmall" style={styles.messageText}>
            {message}
          </Text>
        </Surface>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
    padding: 16,
    gap: 16,
  },
  profileCard: {
    borderRadius: 24,
    backgroundColor: palette.card,
    padding: 20,
  },
  name: {
    color: palette.text,
    fontWeight: '700',
  },
  metaText: {
    marginTop: 8,
    color: palette.textSecondary,
  },
  statusCard: {
    borderRadius: 24,
    backgroundColor: palette.card,
    padding: 18,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  statusTextBlock: {
    flex: 1,
  },
  summaryCard: {
    borderRadius: 24,
    backgroundColor: palette.card,
    padding: 18,
  },
  cardTitle: {
    color: palette.text,
    fontWeight: '700',
  },
  metricText: {
    marginTop: 10,
    color: palette.text,
  },
  primaryButton: {
    borderRadius: 16,
  },
  secondaryButton: {
    borderRadius: 16,
    borderColor: palette.secondary,
  },
  messageCard: {
    borderRadius: 18,
    backgroundColor: palette.success,
    padding: 14,
  },
  messageText: {
    color: palette.secondary,
  },
});
