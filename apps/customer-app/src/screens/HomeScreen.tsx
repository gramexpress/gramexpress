import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Searchbar } from 'react-native-paper';

import { AppHeader } from '../components/AppHeader';
import { SectionHeader } from '../components/SectionHeader';
import { ShopCard } from '../components/ShopCard';
import { categories } from '../data/mockData';
import { getCopy } from '../i18n';
import type { RootStackParamList } from '../navigation/types';
import { fetchNearbyShops } from '../services/api';
import { usePreferencesStore } from '../store/preferencesStore';
import { appTheme, palette } from '../theme';
import type { Shop } from '../types/models';

export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [searchQuery, setSearchQuery] = useState('');
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const language = usePreferencesStore((state) => state.language);
  const copy = getCopy(language);

  useEffect(() => {
    let mounted = true;

    async function loadShops() {
      try {
        setLoading(true);
        const response = await fetchNearbyShops();

        if (mounted) {
          setShops(response);
          setErrorMessage(null);
        }
      } catch (error) {
        if (mounted) {
          setErrorMessage(error instanceof Error ? error.message : 'Unable to load shops.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadShops();

    return () => {
      mounted = false;
    };
  }, []);

  const filteredShops = shops.filter((shop) => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) {
      return true;
    }

    return (
      shop.name.toLowerCase().includes(query) ||
      shop.type.toLowerCase().includes(query) ||
      shop.area.toLowerCase().includes(query)
    );
  });

  return (
    <View style={styles.container}>
      <AppHeader subtitle={copy.home.location} title={copy.common.appName} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Searchbar
          iconColor={palette.textSecondary}
          inputStyle={styles.searchInput}
          onChangeText={setSearchQuery}
          placeholder={copy.home.searchPlaceholder}
          style={styles.search}
          value={searchQuery}
        />

        <LinearGradient colors={['#0E8A43', '#2D6A4F']} style={styles.heroCard}>
          <View style={styles.heroTextWrap}>
            <Text style={styles.heroEyebrow}>{copy.home.heroEyebrow}</Text>
            <Text style={styles.heroTitle}>{copy.home.heroTitle}</Text>
            <Text style={styles.heroDescription}>{copy.home.heroDescription}</Text>
            <Pressable
              onPress={() => navigation.navigate('ShopDetail', { shopId: 'shop-srinivasa' })}
              style={styles.heroButton}
            >
              <Text style={styles.heroButtonText}>{copy.home.orderNow}</Text>
            </Pressable>
          </View>
          <View style={styles.heroProduce}>
            <View style={styles.produceBubbleLarge} />
            <View style={styles.produceBubbleSmall} />
            <View style={styles.produceBubbleMini} />
          </View>
        </LinearGradient>

        <View style={styles.sectionSpacing}>
          <SectionHeader
            subtitle={copy.home.categoriesSubtitle}
            title={copy.home.categoriesTitle}
          />
        </View>
        <View style={styles.categoryGrid}>
          {categories.map((category) => {
            const categoryCopy =
              copy.home.categoryContent[
                category.id as keyof typeof copy.home.categoryContent
              ];

            return (
              <Pressable
                key={category.id}
                style={[styles.categoryCard, { backgroundColor: category.color }]}
              >
                <MaterialCommunityIcons
                  color={palette.secondary}
                  name={category.icon as never}
                  size={22}
                />
                <Text style={styles.categoryTitle}>{categoryCopy.title}</Text>
                <Text style={styles.categorySubtitle}>{categoryCopy.subtitle}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.sectionSpacing}>
          <SectionHeader
            actionLabel={copy.home.seeAll}
            subtitle={copy.home.nearbySubtitle}
            title={copy.home.nearbyTitle}
          />
        </View>
        {loading ? <Text style={styles.helperText}>Loading nearby shops...</Text> : null}
        {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
        {filteredShops.map((shop) => (
          <ShopCard
            key={shop.id}
            onPress={() => navigation.navigate('ShopDetail', { shopId: shop.id })}
            shop={shop}
          />
        ))}

        <LinearGradient colors={['#EF7A34', '#D75F22']} style={styles.deliveryBanner}>
          <View>
            <Text style={styles.bannerTitle}>{copy.home.deliveryTitle}</Text>
            <Text style={styles.bannerText}>{copy.home.deliverySubtitle}</Text>
          </View>
          <MaterialCommunityIcons color="#FFFFFF" name="flash" size={30} />
        </LinearGradient>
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
  search: {
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderWidth: 1,
    marginBottom: 18,
  },
  searchInput: {
    fontFamily: appTheme.fonts.body,
    fontSize: 13,
  },
  heroCard: {
    borderRadius: 28,
    flexDirection: 'row',
    overflow: 'hidden',
    padding: 20,
  },
  heroTextWrap: {
    flex: 1,
  },
  heroEyebrow: {
    color: '#E0F5E7',
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 11,
    letterSpacing: 1,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontFamily: appTheme.fonts.display,
    fontSize: 26,
    marginTop: 8,
  },
  heroDescription: {
    color: '#EAF6EC',
    fontFamily: appTheme.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
    maxWidth: 210,
  },
  heroButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  heroButtonText: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 13,
  },
  heroProduce: {
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    minWidth: 96,
  },
  produceBubbleLarge: {
    backgroundColor: '#B3D58B',
    borderRadius: 44,
    height: 88,
    width: 88,
  },
  produceBubbleSmall: {
    backgroundColor: '#D95535',
    borderRadius: 24,
    height: 48,
    marginRight: 58,
    marginTop: -16,
    width: 48,
  },
  produceBubbleMini: {
    backgroundColor: '#F6C76E',
    borderRadius: 18,
    height: 36,
    marginRight: 12,
    marginTop: -10,
    width: 36,
  },
  sectionSpacing: {
    marginBottom: 14,
    marginTop: 26,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  categoryCard: {
    borderRadius: 20,
    minHeight: 112,
    padding: 16,
    width: '47%',
  },
  categoryTitle: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 15,
    marginTop: 20,
  },
  categorySubtitle: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 11,
    marginTop: 4,
  },
  deliveryBanner: {
    alignItems: 'center',
    borderRadius: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
    padding: 18,
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 16,
  },
  bannerText: {
    color: '#FFF1E6',
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    marginTop: 6,
    maxWidth: 220,
  },
  helperText: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 13,
    marginBottom: 12,
  },
  errorText: {
    color: '#B44533',
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 13,
    marginBottom: 12,
  },
});
