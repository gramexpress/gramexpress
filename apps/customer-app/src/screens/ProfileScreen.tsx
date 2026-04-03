import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppHeader } from '../components/AppHeader';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { profileStatCards } from '../data/mockData';
import { getCopy } from '../i18n';
import { fetchOrders } from '../services/api';
import { usePreferencesStore } from '../store/preferencesStore';
import { useSessionStore } from '../store/sessionStore';
import { appTheme, palette } from '../theme';
import type { Order } from '../types/models';

export function ProfileScreen() {
  const { language, setLanguage } = usePreferencesStore();
  const user = useSessionStore((state) => state.user);
  const clearSession = useSessionStore((state) => state.clearSession);
  const copy = getCopy(language);
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    let mounted = true;

    async function loadOrders() {
      if (!user) {
        return;
      }

      const response = await fetchOrders(user.id);

      if (mounted) {
        setOrders(response);
      }
    }

    void loadOrders();

    return () => {
      mounted = false;
    };
  }, [user]);

  const deliveredOrders = orders.filter((order) => order.status === 'delivered').length;
  const totalSaved = orders.reduce((sum, order) => sum + order.deliveryFee, 0);

  return (
    <View style={styles.container}>
      <AppHeader
        subtitle={copy.profile.subtitle}
        title={copy.common.appName}
        rightIcon="account-circle-outline"
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <MaterialCommunityIcons color={palette.secondary} name="account" size={34} />
          </View>
          <Text style={styles.name}>{user?.name ?? 'GramExpress User'}</Text>
          <Text style={styles.role}>{copy.profile.premiumMember} | Hassan</Text>
          <View style={styles.contactPill}>
            <MaterialCommunityIcons color={palette.secondary} name="phone-outline" size={16} />
            <Text style={styles.contactText}>{user?.phone ?? '+91 91888-43299'}</Text>
          </View>
        </View>

        <View style={styles.pointsCard}>
          <View>
            <Text style={styles.pointsLabel}>{copy.profile.loyaltyTitle}</Text>
            <Text style={styles.pointsValue}>{deliveredOrders * 120 + 1080} / 3000 Points</Text>
          </View>
          <MaterialCommunityIcons color="#FFFFFF" name="wallet-giftcard" size={24} />
        </View>

        <View style={styles.languageCard}>
          <Text style={styles.languageTitle}>{copy.profile.languageTitle}</Text>
          <Text style={styles.languageSubtitle}>{copy.profile.languageSubtitle}</Text>
          <LanguageSwitcher
            englishLabel={copy.common.english}
            kannadaLabel={copy.common.kannada}
            language={language}
            onChange={setLanguage}
          />
        </View>

        <View style={styles.statsRow}>
          {profileStatCards.map((stat) => (
            <View key={stat.label} style={[styles.statCard, { backgroundColor: stat.color }]}>
              <Text style={styles.statValue}>
                {stat.label === 'Orders'
                  ? String(orders.length)
                  : stat.label === 'Saved'
                    ? `${copy.common.rupee}${totalSaved}`
                    : '4.9'}
              </Text>
              <Text style={styles.statLabel}>
                {stat.label === 'Orders'
                  ? copy.profile.stats.orders
                  : stat.label === 'Saved'
                    ? copy.profile.stats.saved
                    : copy.profile.stats.rating}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{copy.profile.pastOrdersTitle}</Text>
          {orders.map((order) => (
            <View key={order.id} style={styles.historyCard}>
              <View style={styles.historyCopy}>
                <Text style={styles.historyTitle}>{order.items.map((item) => item.name).join(', ')}</Text>
                <Text style={styles.historyMeta}>{order.status}</Text>
              </View>
              <Text style={styles.historyPrice}>
                {copy.common.rupee}
                {order.totalAmount.toFixed(2)}
              </Text>
            </View>
          ))}
        </View>

        <Pressable onPress={clearSession} style={styles.logoutButton}>
          <Text style={styles.logoutText}>Sign out</Text>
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
  profileCard: {
    alignItems: 'center',
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 26,
    borderWidth: 1,
    padding: 22,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#DCEFFF',
    borderRadius: 24,
    height: 72,
    justifyContent: 'center',
    width: 72,
  },
  name: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 22,
    marginTop: 14,
  },
  role: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 13,
    marginTop: 4,
  },
  contactPill: {
    alignItems: 'center',
    backgroundColor: palette.surfaceMuted,
    borderRadius: 999,
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  contactText: {
    color: palette.text,
    fontFamily: appTheme.fonts.body,
    fontSize: 13,
  },
  pointsCard: {
    alignItems: 'center',
    backgroundColor: palette.secondary,
    borderRadius: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
    padding: 20,
  },
  pointsLabel: {
    color: '#DDF2E3',
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 12,
  },
  pointsValue: {
    color: '#FFFFFF',
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 18,
    marginTop: 8,
  },
  languageCard: {
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 24,
    borderWidth: 1,
    marginTop: 18,
    padding: 18,
  },
  languageTitle: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 18,
  },
  languageSubtitle: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    lineHeight: 20,
    marginBottom: 14,
    marginTop: 6,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  statCard: {
    borderRadius: 22,
    flex: 1,
    padding: 16,
  },
  statValue: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 22,
  },
  statLabel: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    marginTop: 6,
  },
  section: {
    marginTop: 26,
  },
  sectionTitle: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 18,
    marginBottom: 12,
  },
  historyCard: {
    alignItems: 'center',
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    padding: 16,
  },
  historyCopy: {
    flex: 1,
  },
  historyTitle: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 15,
  },
  historyMeta: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    marginTop: 4,
  },
  historyPrice: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 14,
  },
  logoutButton: {
    alignItems: 'center',
    backgroundColor: palette.primary,
    borderRadius: 999,
    marginTop: 16,
    paddingVertical: 14,
  },
  logoutText: {
    color: '#FFFFFF',
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 14,
  },
});
