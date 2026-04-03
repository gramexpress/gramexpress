import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { ActiveDeliveriesScreen } from '../screens/ActiveDeliveriesScreen';
import { DeliveryHistoryScreen } from '../screens/DeliveryHistoryScreen';
import { RiderLoginScreen } from '../screens/RiderLoginScreen';
import { RiderProfileScreen } from '../screens/RiderProfileScreen';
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
            Active: 'bike-fast',
            History: 'history',
            Profile: 'account-circle-outline',
          };

          return <MaterialCommunityIcons color={color} name={iconMap[route.name]} size={size} />;
        },
      })}
    >
      <Tab.Screen name="Active" component={ActiveDeliveriesScreen} />
      <Tab.Screen name="History" component={DeliveryHistoryScreen} />
      <Tab.Screen name="Profile" component={RiderProfileScreen} />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const rider = useSessionStore((state) => state.rider);

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {rider ? (
          <Stack.Screen name="Main" component={MainTabs} />
        ) : (
          <Stack.Screen name="Login" component={RiderLoginScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
