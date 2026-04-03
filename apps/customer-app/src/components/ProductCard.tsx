import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { appTheme, palette } from '../theme';
import type { Product } from '../types/models';

type Props = {
  product: Product;
  quantity: number;
  onAdd: () => void;
  onRemove: () => void;
};

export function ProductCard({ product, quantity, onAdd, onRemove }: Props) {
  const initials = product.name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('');

  return (
    <View style={styles.card}>
      <View style={[styles.thumbnail, { backgroundColor: product.color }]}>
        <Text style={styles.thumbnailText}>{initials}</Text>
      </View>
      <View style={styles.copy}>
        <View style={styles.topRow}>
          <Text style={styles.name}>{product.name}</Text>
          {product.tag ? <Text style={styles.tag}>{product.tag}</Text> : null}
        </View>
        <Text style={styles.subtitle}>{product.subtitle}</Text>
        <Text style={styles.price}>Rs. {product.price}</Text>
      </View>
      <View style={styles.stepper}>
        <Pressable onPress={onRemove} style={styles.stepperButton}>
          <MaterialCommunityIcons color={palette.text} name="minus" size={16} />
        </Pressable>
        <Text style={styles.quantity}>{quantity}</Text>
        <Pressable onPress={onAdd} style={styles.stepperButton}>
          <MaterialCommunityIcons color={palette.text} name="plus" size={16} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 14,
    marginBottom: 12,
    padding: 14,
  },
  thumbnail: {
    alignItems: 'center',
    borderRadius: 16,
    height: 62,
    justifyContent: 'center',
    width: 62,
  },
  thumbnailText: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 16,
  },
  copy: {
    flex: 1,
  },
  topRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  name: {
    color: palette.text,
    flex: 1,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 15,
    marginRight: 8,
  },
  subtitle: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
  price: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 16,
    marginTop: 8,
  },
  tag: {
    backgroundColor: palette.accentSaffron,
    borderRadius: 999,
    color: palette.primary,
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 10,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  stepper: {
    alignItems: 'center',
    backgroundColor: '#F9F5EE',
    borderRadius: 999,
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  stepperButton: {
    alignItems: 'center',
    backgroundColor: palette.card,
    borderRadius: 999,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  quantity: {
    color: palette.text,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 14,
    minWidth: 14,
    textAlign: 'center',
  },
});
