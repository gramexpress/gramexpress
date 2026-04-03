import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { CartScreen } from '../screens/CartScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { OrderTrackingScreen } from '../screens/OrderTrackingScreen';
import { OrdersScreen } from '../screens/OrdersScreen';
import { OtpLoginScreen } from '../screens/OtpLoginScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { RiderAccountScreen } from '../screens/RiderAccountScreen';
import { RiderTripsScreen } from '../screens/RiderTripsScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { ShopAccountScreen } from '../screens/ShopAccountScreen';
import { ShopCatalogScreen } from '../screens/ShopCatalogScreen';
import { ShopDetailScreen } from '../screens/ShopDetailScreen';
import { ShopOrdersScreen } from '../screens/ShopOrdersScreen';
import { SupportChatScreen } from '../screens/SupportChatScreen';
import { useSessionStore } from '../store/sessionStore';
import { appTheme, navigationTheme, palette } from '../theme';
import type {
  CustomerTabParamList,
  RiderTabParamList,
  RootStackParamList,
  ShopTabParamList,
} from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const CustomerTab = createBottomTabNavigator<CustomerTabParamList>();
const ShopTab = createBottomTabNavigator<ShopTabParamList>();
const RiderTab = createBottomTabNavigator<RiderTabParamList>();

const sharedTabScreenOptions = {
  headerShown: false,
  tabBarActiveTintColor: palette.secondary,
  tabBarInactiveTintColor: '#7F7F7F',
  tabBarLabelStyle: {
    fontFamily: appTheme.fonts.body,
    fontSize: 11,
    marginBottom: 4,
  },
  tabBarStyle: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 0,
    elevation: 10,
    height: 78,
    paddingBottom: 8,
    paddingTop: 8,
  },
} as const;

function renderTabIcon(iconName: keyof typeof MaterialCommunityIcons.glyphMap) {
  return ({ color, size }: { color: string; size: number }) => (
    <MaterialCommunityIcons color={color} name={iconName} size={size} />
  );
}

function CustomerTabs() {
  return (
    <CustomerTab.Navigator screenOptions={sharedTabScreenOptions}>
      <CustomerTab.Screen
        name="Home"
        component={HomeScreen}
        options={{ tabBarIcon: renderTabIcon('home-outline') }}
      />
      <CustomerTab.Screen
        name="Search"
        component={SearchScreen}
        options={{ tabBarIcon: renderTabIcon('magnify') }}
      />
      <CustomerTab.Screen
        name="Orders"
        component={OrdersScreen}
        options={{ tabBarIcon: renderTabIcon('clipboard-list-outline') }}
      />
      <CustomerTab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ tabBarIcon: renderTabIcon('account-outline') }}
      />
    </CustomerTab.Navigator>
  );
}

function ShopTabs() {
  return (
    <ShopTab.Navigator screenOptions={sharedTabScreenOptions}>
      <ShopTab.Screen
        name="ShopOrders"
        component={ShopOrdersScreen}
        options={{ title: 'Orders', tabBarIcon: renderTabIcon('clipboard-list-outline') }}
      />
      <ShopTab.Screen
        name="ShopCatalog"
        component={ShopCatalogScreen}
        options={{ title: 'Catalog', tabBarIcon: renderTabIcon('basket-outline') }}
      />
      <ShopTab.Screen
        name="ShopAccount"
        component={ShopAccountScreen}
        options={{ title: 'Account', tabBarIcon: renderTabIcon('store-cog-outline') }}
      />
    </ShopTab.Navigator>
  );
}

function RiderTabs() {
  return (
    <RiderTab.Navigator screenOptions={sharedTabScreenOptions}>
      <RiderTab.Screen
        name="RiderTrips"
        component={RiderTripsScreen}
        options={{ title: 'Trips', tabBarIcon: renderTabIcon('bike-fast') }}
      />
      <RiderTab.Screen
        name="RiderAccount"
        component={RiderAccountScreen}
        options={{ title: 'Account', tabBarIcon: renderTabIcon('account-circle-outline') }}
      />
    </RiderTab.Navigator>
  );
}

export function AppNavigator() {
  const user = useSessionStore((state) => state.user);
  const activeRole = useSessionStore((state) => state.activeRole);

  const initialRouteName: keyof RootStackParamList = !user
    ? 'Auth'
    : activeRole === 'shop_owner'
      ? 'ShopMain'
      : activeRole === 'rider'
        ? 'RiderMain'
        : 'CustomerMain';

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        initialRouteName={initialRouteName}
        screenOptions={{
          animation: 'slide_from_right',
          contentStyle: {
            backgroundColor: palette.background,
          },
          headerShown: false,
        }}
      >
        {!user ? (
          <Stack.Screen name="Auth" component={OtpLoginScreen} />
        ) : activeRole === 'shop_owner' ? (
          <Stack.Screen name="ShopMain" component={ShopTabs} />
        ) : activeRole === 'rider' ? (
          <Stack.Screen name="RiderMain" component={RiderTabs} />
        ) : (
          <Stack.Screen name="CustomerMain" component={CustomerTabs} />
        )}
        <Stack.Screen name="ShopDetail" component={ShopDetailScreen} />
        <Stack.Screen name="Cart" component={CartScreen} />
        <Stack.Screen name="OrderTracking" component={OrderTrackingScreen} />
        <Stack.Screen name="SupportChat" component={SupportChatScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
