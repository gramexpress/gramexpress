import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppHeader } from '../components/AppHeader';
import { selectedAddress } from '../data/mockData';
import { getCopy } from '../i18n';
import type { RootStackParamList } from '../navigation/types';
import { createCustomerOrder } from '../services/api';
import { useCartStore } from '../store/cartStore';
import { usePreferencesStore } from '../store/preferencesStore';
import { useSessionStore } from '../store/sessionStore';
import { appTheme, palette } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Cart'>;

export function CartScreen({ navigation }: Props) {
  const {
    cartItems,
    paymentMethod,
    addProduct,
    clearCart,
    decrementItem,
    setPaymentMethod,
  } = useCartStore();
  const user = useSessionStore((state) => state.user);
  const language = usePreferencesStore((state) => state.language);
  const copy = getCopy(language);
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const deliveryFee = 20;
  const total = subtotal + deliveryFee;
  const primaryAddress = user?.addresses[0];
  const address = primaryAddress
    ? {
        name: user?.name ?? selectedAddress.name,
        line1: primaryAddress.line1,
        line2: primaryAddress.line2,
        district: primaryAddress.district,
        pincode: primaryAddress.pincode,
      }
    : selectedAddress;

  const groupedCartItems = Object.values(
    cartItems.reduce<Record<string, typeof cartItems>>((accumulator, item) => {
      const key = item.shopId;

      if (!accumulator[key]) {
        accumulator[key] = [];
      }

      accumulator[key].push(item);
      return accumulator;
    }, {}),
  );

  async function placeOrder() {
    if (!user || cartItems.length === 0) {
      return;
    }

    try {
      let customerLocation = user.currentLocation;

      if (!customerLocation) {
        const permission = await Location.requestForegroundPermissionsAsync();

        if (permission.status !== 'granted') {
          throw new Error('Allow current location to place delivery orders near you.');
        }

        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        customerLocation = {
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
        };
      }

      const orders = await Promise.all(
        groupedCartItems.map((items) =>
          createCustomerOrder({
            customerId: user.id,
            paymentMethod,
            customerLocation,
            items: items.map((item) => ({
              productId: item.id,
              qty: item.quantity,
            })),
          }),
        ),
      );

      clearCart();
      navigation.replace('OrderTracking', { orderId: orders[0]?.id });
    } catch (error) {
      console.error('Failed to place order', error);
    }
  }

  return (
    <View style={styles.container}>
      <AppHeader
        onBackPress={() => navigation.goBack()}
        showBack
        subtitle={`${cartItems.length} ${copy.cart.subtitleSuffix}`}
        title={copy.cart.title}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {cartItems.map((item) => (
          <View key={item.id} style={styles.itemCard}>
            <View style={[styles.thumbnail, { backgroundColor: item.color }]}>
              <Text style={styles.thumbnailText}>{item.name.slice(0, 2).toUpperCase()}</Text>
            </View>
            <View style={styles.itemCopy}>
              <Text style={styles.itemName}>{item.name}</Text>
              <Text style={styles.itemSubtitle}>{item.subtitle}</Text>
              <Text style={styles.itemPrice}>
                {copy.common.rupee}
                {item.price}
              </Text>
            </View>
            <View style={styles.stepper}>
              <Pressable onPress={() => decrementItem(item.id)} style={styles.stepperButton}>
                <MaterialCommunityIcons color={palette.text} name="minus" size={16} />
              </Pressable>
              <Text style={styles.stepperValue}>{item.quantity}</Text>
              <Pressable onPress={() => addProduct(item)} style={styles.stepperButton}>
                <MaterialCommunityIcons color={palette.text} name="plus" size={16} />
              </Pressable>
            </View>
          </View>
        ))}

        <View style={styles.sectionCard}>
          <View style={styles.sectionTopRow}>
            <Text style={styles.sectionTitle}>{copy.cart.deliveryAddress}</Text>
            <Text style={styles.sectionAction}>{copy.cart.change}</Text>
          </View>
          <Text style={styles.addressName}>{address.name}</Text>
          <Text style={styles.addressText}>{address.line1}</Text>
          <Text style={styles.addressText}>{address.line2}</Text>
          <Text style={styles.addressText}>{address.district}</Text>
          <Text style={styles.addressText}>{address.pincode}</Text>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{copy.cart.paymentMethod}</Text>

          <Pressable
            onPress={() => setPaymentMethod('upi')}
            style={[styles.paymentCard, paymentMethod === 'upi' && styles.paymentCardSelected]}
          >
            <View style={styles.paymentIcon}>
              <MaterialCommunityIcons color={palette.secondary} name="cellphone-nfc" size={18} />
            </View>
            <View style={styles.paymentCopy}>
              <Text style={styles.paymentTitle}>{copy.cart.upiTitle}</Text>
              <Text style={styles.paymentSubtitle}>{copy.cart.upiSubtitle}</Text>
            </View>
            <MaterialCommunityIcons
              color={paymentMethod === 'upi' ? palette.secondary : '#C6C6C6'}
              name={paymentMethod === 'upi' ? 'check-circle' : 'radiobox-blank'}
              size={22}
            />
          </Pressable>

          <Pressable
            onPress={() => setPaymentMethod('cod')}
            style={[styles.paymentCard, paymentMethod === 'cod' && styles.paymentCardSelected]}
          >
            <View style={styles.paymentIcon}>
              <MaterialCommunityIcons color={palette.primary} name="cash" size={18} />
            </View>
            <View style={styles.paymentCopy}>
              <Text style={styles.paymentTitle}>{copy.cart.codTitle}</Text>
              <Text style={styles.paymentSubtitle}>{copy.cart.codSubtitle}</Text>
            </View>
            <MaterialCommunityIcons
              color={paymentMethod === 'cod' ? palette.secondary : '#C6C6C6'}
              name={paymentMethod === 'cod' ? 'check-circle' : 'radiobox-blank'}
              size={22}
            />
          </Pressable>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{copy.cart.billSummary}</Text>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Stores in this cart</Text>
            <Text style={styles.billValue}>{groupedCartItems.length}</Text>
          </View>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>{copy.cart.itemsTotal}</Text>
            <Text style={styles.billValue}>
              {copy.common.rupee}
              {subtotal}
            </Text>
          </View>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>{copy.cart.deliveryFee}</Text>
            <Text style={styles.billValue}>
              {copy.common.rupee}
              {deliveryFee}
            </Text>
          </View>
          <View style={styles.billRow}>
            <Text style={styles.billTotal}>{copy.cart.totalToPay}</Text>
            <Text style={styles.billTotalAmount}>
              {copy.common.rupee}
              {total}
            </Text>
          </View>
        </View>
      </ScrollView>

      <Pressable
        disabled={cartItems.length === 0 || !user}
        onPress={placeOrder}
        style={[styles.checkoutButton, cartItems.length === 0 && styles.checkoutButtonDisabled]}
      >
        <Text style={styles.checkoutText}>
          {copy.cart.placeOrder} - {copy.common.rupee}
          {total}
        </Text>
        <MaterialCommunityIcons color="#FFFFFF" name="arrow-right" size={20} />
      </Pressable>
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
  itemCard: {
    alignItems: 'center',
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 14,
    marginBottom: 12,
    padding: 14,
  },
  thumbnail: {
    alignItems: 'center',
    borderRadius: 16,
    height: 60,
    justifyContent: 'center',
    width: 60,
  },
  thumbnailText: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 16,
  },
  itemCopy: {
    flex: 1,
  },
  itemName: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 15,
  },
  itemSubtitle: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    marginTop: 4,
  },
  itemPrice: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 16,
    marginTop: 8,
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
  stepperValue: {
    color: palette.text,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 14,
    minWidth: 14,
    textAlign: 'center',
  },
  sectionCard: {
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 16,
    padding: 16,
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
  sectionAction: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 12,
  },
  addressName: {
    color: palette.text,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 14,
    marginTop: 14,
  },
  addressText: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    lineHeight: 20,
    marginTop: 2,
  },
  paymentCard: {
    alignItems: 'center',
    borderColor: palette.border,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
    padding: 14,
  },
  paymentCardSelected: {
    borderColor: palette.secondary,
  },
  paymentIcon: {
    alignItems: 'center',
    backgroundColor: palette.surfaceMuted,
    borderRadius: 14,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  paymentCopy: {
    flex: 1,
  },
  paymentTitle: {
    color: palette.text,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 13,
  },
  paymentSubtitle: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    marginTop: 4,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  billLabel: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 13,
  },
  billValue: {
    color: palette.text,
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 13,
  },
  billTotal: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 16,
  },
  billTotalAmount: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 18,
  },
  checkoutButton: {
    alignItems: 'center',
    backgroundColor: palette.secondary,
    borderRadius: 999,
    bottom: 28,
    flexDirection: 'row',
    justifyContent: 'center',
    left: 20,
    paddingVertical: 16,
    position: 'absolute',
    right: 20,
  },
  checkoutButtonDisabled: {
    opacity: 0.6,
  },
  checkoutText: {
    color: '#FFFFFF',
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 14,
    marginRight: 8,
  },
});
