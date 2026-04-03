import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppHeader } from '../components/AppHeader';
import { StatusTimeline } from '../components/StatusTimeline';
import { getCopy } from '../i18n';
import type { RootStackParamList } from '../navigation/types';
import { connectOrderSocket, fetchOrder } from '../services/api';
import { usePreferencesStore } from '../store/preferencesStore';
import { appTheme, palette } from '../theme';
import type { Order, Rider, Shop, TrackingStep } from '../types/models';

type Props = NativeStackScreenProps<RootStackParamList, 'OrderTracking'>;

function buildTrackingSteps(copy: ReturnType<typeof getCopy>, orderId: string, riderName: string): TrackingStep[] {
  return [
    {
      id: 'confirmed',
      title: copy.tracking.steps.confirmed.title,
      description: `Order ${orderId} confirmed successfully.`,
      status: 'done',
    },
    {
      id: 'packing',
      title: copy.tracking.steps.packing.title,
      description: 'The shop is packing your order.',
      status: 'done',
    },
    {
      id: 'pickup',
      title: copy.tracking.steps.pickup.title,
      description: `${riderName} is handling the delivery.`,
      status: 'live',
    },
    {
      id: 'arriving',
      title: copy.tracking.steps.arriving.title,
      description: 'Delivery is moving toward your saved address.',
      status: 'pending',
    },
  ];
}

function applyOrderStatus(order: Order, steps: TrackingStep[]) {
  const statusToIndex: Record<Order['status'], number> = {
    pending: 0,
    confirmed: 0,
    packed: 1,
    out_for_delivery: 2,
    delivered: 3,
    cancelled: 0,
  };

  const liveIndex = statusToIndex[order.status];

  return steps.map((step, index) => {
    if (order.status === 'delivered') {
      return { ...step, status: 'done' as const };
    }

    if (index < liveIndex) {
      return { ...step, status: 'done' as const };
    }

    if (index === liveIndex) {
      return { ...step, status: 'live' as const };
    }

    return { ...step, status: 'pending' as const };
  });
}

export function OrderTrackingScreen({ navigation, route }: Props) {
  const language = usePreferencesStore((state) => state.language);
  const copy = getCopy(language);
  const [order, setOrder] = useState<Order | null>(null);
  const [shop, setShop] = useState<Shop | null>(null);
  const [rider, setRider] = useState<Rider | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const orderId = route.params.orderId;

  useEffect(() => {
    if (!orderId) {
      return;
    }

    const activeOrderId = orderId;
    let mounted = true;

    async function loadOrder() {
      try {
        const detail = await fetchOrder(activeOrderId);

        if (mounted) {
          setOrder(detail.order);
          setShop(detail.shop);
          setRider(detail.rider);
          setErrorMessage(null);
        }
      } catch (error) {
        if (mounted) {
          setErrorMessage(error instanceof Error ? error.message : 'Unable to load order.');
        }
      }
    }

    void loadOrder();
    const disconnect = connectOrderSocket(activeOrderId, () => {
      void loadOrder();
    });

    return () => {
      mounted = false;
      disconnect();
    };
  }, [orderId]);

  if (!order || !orderId) {
    return (
      <View style={styles.container}>
        <AppHeader
          onBackPress={() => navigation.goBack()}
          showBack
          subtitle={copy.tracking.subtitle}
          title={copy.tracking.title}
        />
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>{errorMessage ?? 'Loading order tracking...'}</Text>
        </View>
      </View>
    );
  }

  const riderName = rider?.name ?? 'Assigned rider';
  const localizedSteps = applyOrderStatus(order, buildTrackingSteps(copy, order.id, riderName));

  return (
    <View style={styles.container}>
      <AppHeader
        onBackPress={() => navigation.goBack()}
        showBack
        subtitle={copy.tracking.subtitle}
        title={copy.tracking.title}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.mapCard}>
          <View style={styles.mapBackdrop}>
            <View style={styles.mapHillLarge} />
            <View style={styles.mapHillSmall} />
            <View style={styles.route} />
            <View style={styles.shopMarker}>
              <Text style={styles.markerLabel}>{copy.tracking.shopMarker}</Text>
            </View>
            <View style={styles.riderMarker}>
              <Text style={styles.markerLabel}>{copy.tracking.riderMarker}</Text>
            </View>
          </View>

          <View style={styles.metricsRow}>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>{copy.tracking.estimatedArrival}</Text>
              <Text style={styles.metricValue}>15 {copy.common.minutesShort}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>{copy.tracking.distance}</Text>
              <Text style={styles.metricValue}>1.8 {copy.common.distanceShort}</Text>
            </View>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.sectionTopRow}>
            <Text style={styles.sectionTitle}>{copy.tracking.orderStatus}</Text>
            <View style={styles.liveBadge}>
              <Text style={styles.liveBadgeText}>{copy.tracking.live}</Text>
            </View>
          </View>
          <StatusTimeline steps={localizedSteps} />
        </View>

        <View style={styles.actionsRow}>
          <Pressable onPress={() => undefined} style={styles.contactCard}>
            <MaterialCommunityIcons color={palette.secondary} name="bike-fast" size={22} />
            <Text style={styles.contactTitle}>{copy.tracking.riderTitle}</Text>
            <Text style={styles.contactName}>{rider?.name ?? 'Pending assignment'}</Text>
            <Text style={styles.contactAction}>{copy.tracking.callRider}</Text>
          </Pressable>
          <Pressable onPress={() => undefined} style={styles.contactCard}>
            <MaterialCommunityIcons color={palette.secondary} name="storefront-outline" size={22} />
            <Text style={styles.contactTitle}>{copy.tracking.vendorTitle}</Text>
            <Text style={styles.contactName}>{shop?.name ?? 'Local Shop'}</Text>
            <Text style={styles.contactAction}>{copy.tracking.callShop}</Text>
          </Pressable>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{copy.tracking.orderSummary}</Text>
          {order.items.map((item) => (
            <View key={item.productId} style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                {item.name} x {item.qty}
              </Text>
              <Text style={styles.summaryValue}>
                {copy.common.rupee}
                {item.price * item.qty}
              </Text>
            </View>
          ))}
          <View style={styles.summaryTotalRow}>
            <Text style={styles.summaryTotalLabel}>{copy.tracking.totalPaid}</Text>
            <Text style={styles.summaryTotalValue}>
              {copy.common.rupee}
              {order.totalAmount}
            </Text>
          </View>
        </View>

        <Pressable onPress={() => navigation.navigate('SupportChat')} style={styles.supportButton}>
          <MaterialCommunityIcons color="#FFFFFF" name="message-text-outline" size={20} />
          <Text style={styles.supportButtonText}>{copy.tracking.openSupportChat}</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: palette.background,
    flex: 1,
  },
  content: {
    paddingBottom: 120,
    paddingHorizontal: 20,
  },
  mapCard: {
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  mapBackdrop: {
    backgroundColor: '#D6EEF7',
    height: 220,
    overflow: 'hidden',
    position: 'relative',
  },
  mapHillLarge: {
    backgroundColor: '#99C49A',
    borderRadius: 100,
    bottom: -40,
    height: 140,
    left: -10,
    position: 'absolute',
    width: 220,
  },
  mapHillSmall: {
    backgroundColor: '#7CB17E',
    borderRadius: 100,
    bottom: -50,
    height: 120,
    position: 'absolute',
    right: -20,
    width: 180,
  },
  route: {
    backgroundColor: '#F6F5ED',
    borderRadius: 90,
    height: 18,
    left: 34,
    position: 'absolute',
    top: 96,
    transform: [{ rotate: '18deg' }],
    width: 250,
  },
  shopMarker: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    elevation: 4,
    left: 88,
    paddingHorizontal: 10,
    paddingVertical: 8,
    position: 'absolute',
    top: 58,
  },
  riderMarker: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    elevation: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    position: 'absolute',
    right: 46,
    top: 116,
  },
  markerLabel: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 11,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: -20,
    padding: 16,
  },
  metricCard: {
    backgroundColor: palette.background,
    borderRadius: 18,
    flex: 1,
    padding: 14,
  },
  metricLabel: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
  },
  metricValue: {
    color: palette.primary,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 20,
    marginTop: 6,
  },
  sectionCard: {
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 24,
    borderWidth: 1,
    marginTop: 18,
    padding: 18,
  },
  sectionTopRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 18,
  },
  liveBadge: {
    backgroundColor: palette.accentGreen,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  liveBadgeText: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 11,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  contactCard: {
    alignItems: 'center',
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 22,
    borderWidth: 1,
    flex: 1,
    padding: 18,
  },
  contactTitle: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    marginTop: 10,
  },
  contactName: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 16,
    marginTop: 4,
    textAlign: 'center',
  },
  contactAction: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 12,
    marginTop: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  summaryLabel: {
    color: palette.text,
    fontFamily: appTheme.fonts.body,
    fontSize: 13,
  },
  summaryValue: {
    color: palette.text,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 13,
  },
  summaryTotalRow: {
    borderTopColor: palette.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
    paddingTop: 18,
  },
  summaryTotalLabel: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 16,
  },
  summaryTotalValue: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 22,
  },
  supportButton: {
    alignItems: 'center',
    backgroundColor: palette.primary,
    borderRadius: 999,
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
    paddingVertical: 16,
  },
  supportButtonText: {
    color: '#FFFFFF',
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 14,
    marginLeft: 8,
  },
  emptyState: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyStateText: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 14,
    textAlign: 'center',
  },
});
