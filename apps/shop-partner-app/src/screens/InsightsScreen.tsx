import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { fetchShopInsights } from '../services/api';
import { useSessionStore } from '../store/sessionStore';
import { palette } from '../theme';

type Insights = {
  totalOrders: number;
  totalRevenue: number;
  averageOrderValue: number;
  topProducts: Array<{ productId: string; name: string; unitsSold: number }>;
};

export function InsightsScreen() {
  const shop = useSessionStore((state) => state.shop);
  const [insights, setInsights] = useState<Insights | null>(null);

  const loadInsights = useCallback(async () => {
    if (!shop) {
      return;
    }

    const response = await fetchShopInsights(shop.id);
    setInsights(response.insights);
  }, [shop]);

  useFocusEffect(
    useCallback(() => {
      void loadInsights();
    }, [loadInsights]),
  );

  return (
    <ScrollView contentContainerStyle={styles.content} style={styles.container}>
      <Text style={styles.heading}>Demand Insights</Text>
      <Text style={styles.subheading}>Weekly-style snapshot for {shop?.name}</Text>

      <View style={styles.metricsRow}>
        <View style={[styles.metricCard, { backgroundColor: '#FCE7DA' }]}>
          <Text style={styles.metricValue}>{insights?.totalOrders ?? 0}</Text>
          <Text style={styles.metricLabel}>Orders</Text>
        </View>
        <View style={[styles.metricCard, { backgroundColor: '#DFF3E5' }]}>
          <Text style={styles.metricValue}>Rs. {insights?.totalRevenue ?? 0}</Text>
          <Text style={styles.metricLabel}>Revenue</Text>
        </View>
      </View>

      <View style={styles.metricWide}>
        <Text style={styles.metricWideValue}>Rs. {insights?.averageOrderValue ?? 0}</Text>
        <Text style={styles.metricLabel}>Average order value</Text>
      </View>

      <View style={styles.listCard}>
        <Text style={styles.listTitle}>Top Products</Text>
        {insights?.topProducts.map((product) => (
          <View key={product.productId} style={styles.productRow}>
            <Text style={styles.productName}>{product.name}</Text>
            <Text style={styles.productQty}>{product.unitsSold} sold</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: palette.background, flex: 1 },
  content: { padding: 20, paddingBottom: 120 },
  heading: { color: palette.text, fontSize: 28, fontWeight: '700' },
  subheading: { color: palette.textSecondary, marginTop: 6, marginBottom: 18 },
  metricsRow: { flexDirection: 'row', gap: 12 },
  metricCard: { borderRadius: 20, flex: 1, padding: 18 },
  metricWide: {
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 12,
    padding: 18,
  },
  metricValue: { color: palette.text, fontSize: 22, fontWeight: '700' },
  metricWideValue: { color: palette.text, fontSize: 26, fontWeight: '700' },
  metricLabel: { color: palette.textSecondary, fontSize: 12, marginTop: 6 },
  listCard: {
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 18,
    padding: 18,
  },
  listTitle: { color: palette.text, fontSize: 18, fontWeight: '700', marginBottom: 12 },
  productRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  productName: { color: palette.text, fontSize: 14 },
  productQty: { color: palette.secondary, fontWeight: '600' },
});
