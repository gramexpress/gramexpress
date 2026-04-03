import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { appTheme, palette } from '../theme';
import type { Shop } from '../types/models';

type Props = {
  shop: Shop;
  onPress: () => void;
};

export function ShopCard({ shop, onPress }: Props) {
  return (
    <Pressable onPress={onPress} style={styles.card}>
      <LinearGradient
        colors={['#FFFFFF', '#FFF8F1']}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={styles.gradient}
      >
        <View style={styles.topRow}>
          <View style={styles.iconWrap}>
            <MaterialCommunityIcons color={shop.accentColor} name="storefront-outline" size={26} />
          </View>
          <View style={styles.meta}>
            <Text style={styles.name}>{shop.name}</Text>
            <Text style={styles.description}>{shop.type} | {shop.area}</Text>
          </View>
          <View style={styles.ratingBadge}>
            <MaterialCommunityIcons color={palette.warning} name="star" size={14} />
            <Text style={styles.rating}>{shop.rating}</Text>
          </View>
        </View>

        <View style={styles.tagsRow}>
          <View style={styles.pill}>
            <MaterialCommunityIcons color={palette.secondary} name="clock-outline" size={14} />
            <Text style={styles.pillText}>{shop.etaMinutes} mins</Text>
          </View>
          <View style={styles.pill}>
            <MaterialCommunityIcons color={palette.primary} name="map-marker-distance" size={14} />
            <Text style={styles.pillText}>{shop.distanceKm} km</Text>
          </View>
        </View>

        <Text style={styles.offer}>{shop.offer}</Text>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 14,
  },
  gradient: {
    borderColor: palette.border,
    borderRadius: appTheme.radius.card,
    borderWidth: 1,
    padding: 16,
  },
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  iconWrap: {
    alignItems: 'center',
    backgroundColor: palette.accentGreen,
    borderRadius: 16,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  meta: {
    flex: 1,
  },
  name: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 16,
  },
  description: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
  ratingBadge: {
    alignItems: 'center',
    backgroundColor: '#FFF4D8',
    borderRadius: 999,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  rating: {
    color: palette.text,
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 12,
  },
  tagsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  pill: {
    alignItems: 'center',
    backgroundColor: palette.surfaceMuted,
    borderRadius: appTheme.radius.pill,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  pillText: {
    color: palette.text,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
  },
  offer: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 12,
    marginTop: 14,
  },
});
