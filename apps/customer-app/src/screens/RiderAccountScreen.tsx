import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Switch } from 'react-native-paper';

import { AppHeader } from '../components/AppHeader';
import { updateRiderAvailability } from '../services/api';
import { useSessionStore } from '../store/sessionStore';
import { appTheme, palette } from '../theme';

export function RiderAccountScreen() {
  const riderProfile = useSessionStore((state) => state.riderProfile);
  const updateRiderProfile = useSessionStore((state) => state.updateRiderProfile);
  const clearSession = useSessionStore((state) => state.clearSession);

  async function handleAvailabilityChange(value: boolean) {
    if (!riderProfile) {
      return;
    }

    const updated = await updateRiderAvailability(riderProfile.id, value);
    updateRiderProfile(updated);
  }

  return (
    <View style={styles.container}>
      <AppHeader subtitle="Rider profile" title={riderProfile?.name ?? 'Rider'} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.name}>{riderProfile?.name}</Text>
          <Text style={styles.meta}>Phone: {riderProfile?.phone}</Text>
          <Text style={styles.meta}>Age: {riderProfile?.age}</Text>
          <Text style={styles.meta}>Vehicle: {riderProfile?.vehicleType}</Text>
          <Text style={styles.meta}>Approval: {riderProfile?.approvalStatus}</Text>
          <Text style={styles.meta}>Current radius: {riderProfile?.serviceRadiusKm} km</Text>
          <Text style={styles.meta}>Expanded radius limit: {riderProfile?.maxServiceRadiusKm} km</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Available for dispatch</Text>
            <Switch
              value={riderProfile?.isActive ?? false}
              onValueChange={(value) => void handleAvailabilityChange(value)}
            />
          </View>
          <Text style={styles.meta}>
            Customers and shops will see rider tracking only after a trip is accepted.
          </Text>
        </View>

        <Text onPress={() => clearSession()} style={styles.signOut}>
          Sign out
        </Text>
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
  card: {
    backgroundColor: palette.card,
    borderRadius: 22,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: palette.border,
  },
  name: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 20,
  },
  meta: {
    marginTop: 8,
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    lineHeight: 20,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabel: {
    color: palette.text,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 14,
  },
  signOut: {
    textAlign: 'center',
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 14,
    marginTop: 6,
  },
});
