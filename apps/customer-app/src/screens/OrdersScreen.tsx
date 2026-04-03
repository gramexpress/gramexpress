import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppHeader } from '../components/AppHeader';
import { SectionHeader } from '../components/SectionHeader';
import { getCopy } from '../i18n';
import type { RootStackParamList } from '../navigation/types';
import { fetchOrder, fetchOrders } from '../services/api';
import { usePreferencesStore } from '../store/preferencesStore';
import { useSessionStore } from '../store/sessionStore';
import { appTheme, palette } from '../theme';
import type { Order } from '../types/models';

function getOrderStatusLabel(copy: ReturnType<typeof getCopy>, status: string) {
  if (status === 'delivered') {
    return copy.orders.status.delivered;
  }

  if (status === 'out_for_delivery' || status === 'packed' || status === 'confirmed') {
    return copy.orders.status.transit;
  }

  return copy.orders.status.reorder;
}

export function OrdersScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isFocused = useIsFocused();
  const user = useSessionStore((state) => state.user);
  const language = usePreferencesStore((state) => state.language);
  const copy = getCopy(language);
  const [orders, setOrders] = useState<Order[]>([]);
  const [shopNames, setShopNames] = useState<Record<string, string>>({});

  useEffect(() => {
    let mounted = true;

    async function loadOrders() {
      if (!user) {
        return;
      }

      const response = await fetchOrders(user.id);
      const shopEntries = await Promise.all(
        response.map(async (order) => {
          const detail = await fetchOrder(order.id);
          return [order.id, detail.shop?.name ?? 'Local Shop'] as const;
        }),
      );

      if (mounted) {
        setOrders(response);
        setShopNames(Object.fromEntries(shopEntries));
      }
    }

    if (isFocused) {
      void loadOrders();
    }

    return () => {
      mounted = false;
    };
  }, [isFocused, user]);

  const liveOrder = orders.find(
    (order) => order.status !== 'delivered' && order.status !== 'cancelled',
  );
  const pastOrders = orders.filter((order) => order.id !== liveOrder?.id);

  return (
    <View style={styles.container}>
      <AppHeader subtitle={copy.orders.subtitle} title={copy.orders.title} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {liveOrder ? (
          <Pressable
            onPress={() => navigation.navigate('OrderTracking', { orderId: liveOrder.id })}
            style={styles.liveCard}
          >
            <View>
              <Text style={styles.liveLabel}>{copy.orders.live}</Text>
              <Text style={styles.liveTitle}>{copy.orders.arriving}</Text>
              <Text style={styles.liveSubtitle}>
                {shopNames[liveOrder.id] ?? 'Your shop'} is processing your order.
              </Text>
            </View>
            <MaterialCommunityIcons color="#FFFFFF" name="bike-fast" size={28} />
          </Pressable>
        ) : null}

        <View style={styles.sectionSpacing}>
          <SectionHeader
            subtitle={copy.orders.pastOrdersSubtitle}
            title={copy.orders.pastOrdersTitle}
          />
        </View>

        {pastOrders.map((order) => (
          <View key={order.id} style={styles.orderCard}>
            <View style={styles.orderTopRow}>
              <View style={styles.orderIcon}>
                <MaterialCommunityIcons
                  color={palette.secondary}
                  name="package-variant-closed"
                  size={20}
                />
              </View>
              <View style={styles.orderCopy}>
                <Text style={styles.orderTitle}>{order.items.map((item) => item.name).join(', ')}</Text>
                <Text style={styles.orderMeta}>{shopNames[order.id] ?? 'Local Shop'}</Text>
              </View>
              <Text style={styles.orderStatus}>{getOrderStatusLabel(copy, order.status)}</Text>
            </View>

            <View style={styles.orderBottomRow}>
              <Text style={styles.orderPrice}>
                {copy.common.rupee}
                {order.totalAmount.toFixed(2)}
              </Text>
              <Pressable
                onPress={() => navigation.navigate('OrderTracking', { orderId: order.id })}
                style={styles.smallButton}
              >
                <Text style={styles.smallButtonText}>
                  {order.status === 'delivered' ? copy.orders.reorder : copy.orders.track}
                </Text>
              </Pressable>
            </View>
          </View>
        ))}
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
  liveCard: {
    alignItems: 'center',
    backgroundColor: palette.secondary,
    borderRadius: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
  },
  liveLabel: {
    color: '#D6F0E1',
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 1,
  },
  liveTitle: {
    color: '#FFFFFF',
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 20,
    marginTop: 8,
  },
  liveSubtitle: {
    color: '#E8F6EF',
    fontFamily: appTheme.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
    maxWidth: 220,
  },
  sectionSpacing: {
    marginBottom: 14,
    marginTop: 26,
  },
  orderCard: {
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 22,
    borderWidth: 1,
    marginBottom: 14,
    padding: 16,
  },
  orderTopRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  orderIcon: {
    alignItems: 'center',
    backgroundColor: '#EEF6F0',
    borderRadius: 16,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  orderCopy: {
    flex: 1,
  },
  orderTitle: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 15,
  },
  orderMeta: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    marginTop: 4,
  },
  orderStatus: {
    backgroundColor: palette.accentSaffron,
    borderRadius: 999,
    color: palette.primary,
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 11,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  orderBottomRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  orderPrice: {
    color: palette.text,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 16,
  },
  smallButton: {
    backgroundColor: palette.secondary,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  smallButtonText: {
    color: '#FFFFFF',
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 12,
  },
});
