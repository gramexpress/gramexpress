import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { ActiveOrdersScreen } from '../screens/ActiveOrdersScreen';
import { IncomingOrdersScreen } from '../screens/IncomingOrdersScreen';
import { InsightsScreen } from '../screens/InsightsScreen';
import { ShopLoginScreen } from '../screens/ShopLoginScreen';
import { useSessionStore } from '../store/sessionStore';
import { navigationTheme, palette } from '../theme';
import type { MainTabParamList, RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: palette.secondary,
        tabBarInactiveTintColor: '#7F7F7F',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          height: 74,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarIcon: ({ color, size }) => {
          const iconMap: Record<keyof MainTabParamList, keyof typeof MaterialCommunityIcons.glyphMap> = {
            Incoming: 'bell-outline',
            Active: 'truck-fast-outline',
            Insights: 'chart-box-outline',
          };

          return <MaterialCommunityIcons color={color} name={iconMap[route.name]} size={size} />;
        },
      })}
    >
      <Tab.Screen name="Incoming" component={IncomingOrdersScreen} />
      <Tab.Screen name="Active" component={ActiveOrdersScreen} />
      <Tab.Screen name="Insights" component={InsightsScreen} />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const shop = useSessionStore((state) => state.shop);

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {shop ? (
          <Stack.Screen name="Main" component={MainTabs} />
        ) : (
          <Stack.Screen name="Login" component={ShopLoginScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
