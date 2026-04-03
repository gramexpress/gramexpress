import type {
  NativeStackNavigationProp,
  NativeStackScreenProps,
} from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Searchbar } from 'react-native-paper';

import { AppHeader } from '../components/AppHeader';
import { ProductCard } from '../components/ProductCard';
import { getCopy } from '../i18n';
import type { RootStackParamList } from '../navigation/types';
import { fetchShopDetails } from '../services/api';
import { useCartStore } from '../store/cartStore';
import { usePreferencesStore } from '../store/preferencesStore';
import { appTheme, palette } from '../theme';
import type { Product, Shop } from '../types/models';

type Props = NativeStackScreenProps<RootStackParamList, 'ShopDetail'>;

export function ShopDetailScreen({ navigation, route }: Props) {
  const rootNavigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [searchQuery, setSearchQuery] = useState('');
  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { addProduct, cartItems, decrementItem } = useCartStore();
  const language = usePreferencesStore((state) => state.language);
  const copy = getCopy(language);
  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  useEffect(() => {
    let mounted = true;

    async function loadShop() {
      try {
        const response = await fetchShopDetails(route.params.shopId);

        if (mounted) {
          setShop(response.shop);
          setProducts(response.products);
          setErrorMessage(null);
        }
      } catch (error) {
        if (mounted) {
          setErrorMessage(error instanceof Error ? error.message : 'Unable to load shop.');
        }
      }
    }

    void loadShop();

    return () => {
      mounted = false;
    };
  }, [route.params.shopId]);

  const filteredProducts = products.filter((product) => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) {
      return true;
    }

    return (
      product.name.toLowerCase().includes(query) ||
      product.subtitle.toLowerCase().includes(query)
    );
  });

  if (!shop) {
    return (
      <View style={styles.container}>
        <AppHeader
          onBackPress={() => navigation.goBack()}
          showBack
          subtitle="Loading shop"
          title="Shop Details"
        />
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>{errorMessage ?? 'Loading products...'}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AppHeader
        onBackPress={() => navigation.goBack()}
        onRightPress={() => rootNavigation.navigate('Cart')}
        rightIcon="cart-outline"
        showBack
        subtitle={`${shop.type} | ${shop.area}`}
        title={shop.name}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <View style={[styles.shopBadge, { backgroundColor: `${shop.accentColor}20` }]}>
            <MaterialCommunityIcons color={shop.accentColor} name="storefront-outline" size={26} />
          </View>
          <View style={styles.heroCopy}>
            <Text style={styles.heroTitle}>{shop.description}</Text>
            <Text style={styles.heroSubtitle}>
              {shop.etaMinutes} {copy.common.minutesShort} | {shop.distanceKm}{' '}
              {copy.common.distanceShort} | {copy.shopDetail.rated} {shop.rating}
            </Text>
            <Text style={styles.heroOffer}>{shop.offer}</Text>
          </View>
        </View>

        <Searchbar
          iconColor={palette.textSecondary}
          inputStyle={styles.searchInput}
          onChangeText={setSearchQuery}
          placeholder={copy.shopDetail.searchPlaceholder}
          style={styles.search}
          value={searchQuery}
        />

        <View style={styles.listWrap}>
          {filteredProducts.map((product) => {
            const quantity = cartItems.find((item) => item.id === product.id)?.quantity ?? 0;

            return (
              <ProductCard
                key={product.id}
                onAdd={() => addProduct(product)}
                onRemove={() => decrementItem(product.id)}
                product={product}
                quantity={quantity}
              />
            );
          })}
        </View>
      </ScrollView>

      {itemCount > 0 ? (
        <Pressable onPress={() => rootNavigation.navigate('Cart')} style={styles.floatingCart}>
          <View>
            <Text style={styles.floatingCount}>
              {itemCount} {copy.shopDetail.cartItemsSelected}
            </Text>
            <Text style={styles.floatingTotal}>
              {copy.shopDetail.goToCart} | {copy.common.rupee}
              {cartTotal}
            </Text>
          </View>
          <MaterialCommunityIcons color="#FFFFFF" name="arrow-right" size={22} />
        </Pressable>
      ) : null}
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
  heroCard: {
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 14,
    padding: 18,
  },
  shopBadge: {
    alignItems: 'center',
    borderRadius: 18,
    height: 60,
    justifyContent: 'center',
    width: 60,
  },
  heroCopy: {
    flex: 1,
  },
  heroTitle: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 18,
  },
  heroSubtitle: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    marginTop: 4,
  },
  heroOffer: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 12,
    marginTop: 10,
  },
  search: {
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderWidth: 1,
    marginTop: 18,
  },
  searchInput: {
    fontFamily: appTheme.fonts.body,
    fontSize: 13,
  },
  listWrap: {
    marginTop: 18,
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
  floatingCart: {
    alignItems: 'center',
    backgroundColor: palette.secondary,
    borderRadius: 999,
    bottom: 28,
    flexDirection: 'row',
    justifyContent: 'space-between',
    left: 20,
    paddingHorizontal: 20,
    paddingVertical: 16,
    position: 'absolute',
    right: 20,
  },
  floatingCount: {
    color: '#DFF3E5',
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 12,
  },
  floatingTotal: {
    color: '#FFFFFF',
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 16,
    marginTop: 2,
  },
});
