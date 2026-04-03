import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, TextInput } from 'react-native-paper';

import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { getCopy } from '../i18n';
import type { RootStackParamList } from '../navigation/types';
import {
  registerCustomer,
  registerRider,
  registerShopOwner,
  riderLogin,
  sendEmailOtp,
  shopLogin,
  signInWithGoogle,
  signInWithPhone,
  verifyEmailOtp,
} from '../services/api';
import { usePreferencesStore } from '../store/preferencesStore';
import { useSessionStore } from '../store/sessionStore';
import { appTheme, palette } from '../theme';
import type { AppRole, VehicleType } from '../types/models';

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;
type AuthMode = 'login' | 'register';
type CustomerAuthMode = 'phone' | 'email' | 'google';
type ShopType = 'kirana' | 'medical' | 'bakery';

const defaultCustomerAddress = {
  label: 'Home',
  line1: '',
  line2: '',
  district: '',
  pincode: '',
};

function toGeocodeCoords(location: { lat: number; lng: number }) {
  return {
    latitude: location.lat,
    longitude: location.lng,
  };
}

export function OtpLoginScreen(_: Props) {
  const setSession = useSessionStore((state) => state.setSession);
  const { language, setLanguage } = usePreferencesStore();
  const copy = getCopy(language);
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [role, setRole] = useState<AppRole>('customer');
  const [customerAuthMode, setCustomerAuthMode] = useState<CustomerAuthMode>('phone');
  const [phoneNumber, setPhoneNumber] = useState('+919188843299');
  const [email, setEmail] = useState('rajesh.kumar@gmail.com');
  const [otp, setOtp] = useState('654321');
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [demoOtp, setDemoOtp] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [customerCurrentLocation, setCustomerCurrentLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  const [customerName, setCustomerName] = useState('Rajesh Kumar');
  const [customerAddress, setCustomerAddress] = useState(defaultCustomerAddress);

  const [shopForm, setShopForm] = useState({
    ownerName: 'Shivanna',
    phone: '+919955551111',
    email: 'owner@example.com',
    shopName: 'New Rural Kirana',
    type: 'kirana' as ShopType,
    area: 'Town Circle',
    addressLine1: '',
    addressLine2: '',
    district: '',
    pincode: '',
    storeImageUrl: '',
    location: { lat: 12.9153, lng: 76.6438 },
  });

  const [riderForm, setRiderForm] = useState({
    name: 'Ravi Kumar',
    phone: '+919955552222',
    age: '24',
    vehicleType: 'electric' as VehicleType,
    photoUrl: '',
    currentLocation: { lat: 12.9153, lng: 76.6438 },
  });

  const heroTitle = useMemo(() => {
    if (authMode === 'register') {
      return 'Join GramExpress';
    }

    if (role === 'shop_owner') {
      return 'Store owner access';
    }

    if (role === 'rider') {
      return 'Rider access';
    }

    return 'Welcome back';
  }, [authMode, role]);

  async function fillCurrentLocation(
    target: 'customer' | 'shop_owner' | 'rider',
  ) {
    const permission = await Location.requestForegroundPermissionsAsync();

    if (permission.status !== 'granted') {
      setStatusMessage('Enable exact location so we can onboard stores, riders, and customers correctly.');
      return;
    }

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
    const location = {
      lat: Number(position.coords.latitude.toFixed(6)),
      lng: Number(position.coords.longitude.toFixed(6)),
    };
    const reverse = await Location.reverseGeocodeAsync(toGeocodeCoords(location));
    const address = reverse[0];

    if (target === 'customer') {
      setCustomerCurrentLocation(location);
      setCustomerAddress((current) => ({
        ...current,
        line1: address?.street ? `${address.street} ${address?.streetNumber ?? ''}`.trim() : current.line1,
        line2: address?.name ?? current.line2,
        district: address?.city ?? address?.district ?? current.district,
        pincode: address?.postalCode ?? current.pincode,
      }));
      setStatusMessage('Customer location captured from current device location.');
      return;
    }

    if (target === 'shop_owner') {
      setShopForm((current) => ({
        ...current,
        addressLine1: address?.street ? `${address.street} ${address?.streetNumber ?? ''}`.trim() : current.addressLine1,
        addressLine2: address?.name ?? current.addressLine2,
        district: address?.city ?? address?.district ?? current.district,
        pincode: address?.postalCode ?? current.pincode,
        area: address?.subregion ?? current.area,
        location,
      }));
      setStatusMessage('Store location captured from current device location.');
      return;
    }

    setRiderForm((current) => ({
      ...current,
      currentLocation: location,
    }));
    setStatusMessage('Rider location captured from current device location.');
  }

  async function pickImage(target: 'shop_owner' | 'rider') {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      setStatusMessage('Allow gallery access to select a store or rider photo.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    });

    if (result.canceled || !result.assets[0]) {
      return;
    }

    if (target === 'shop_owner') {
      setShopForm((current) => ({ ...current, storeImageUrl: result.assets[0].uri }));
    } else {
      setRiderForm((current) => ({ ...current, photoUrl: result.assets[0].uri }));
    }
  }

  async function handleCustomerLogin() {
    if (customerAuthMode === 'phone') {
      const session = await signInWithPhone(phoneNumber.trim(), language);
      setSession(session);
      return;
    }

    if (customerAuthMode === 'google') {
      const session = await signInWithGoogle(email.trim(), language);
      setSession(session);
      return;
    }

    if (!verificationId) {
      const response = await sendEmailOtp(email.trim());
      setVerificationId(response.verificationId);
      setDemoOtp(response.demoOtp);
      setStatusMessage('Demo email OTP generated. Use the code shown below.');
      return;
    }

    const session = await verifyEmailOtp(verificationId, email.trim(), otp.trim(), language);
    setSession(session);
  }

  async function handleRegister() {
    if (role === 'customer') {
      const session = await registerCustomer({
        name: customerName.trim(),
        phone: phoneNumber.trim(),
        email: email.trim() || undefined,
        preferredLanguage: language,
        address: customerAddress,
      });
      setSession({
        ...session,
        user: customerCurrentLocation
          ? {
              ...session.user,
              currentLocation: customerCurrentLocation,
            }
          : session.user,
      });
      return;
    }

    if (role === 'shop_owner') {
      const session = await registerShopOwner({
        ...shopForm,
        phone: shopForm.phone.trim(),
        ownerName: shopForm.ownerName.trim(),
        email: shopForm.email.trim() || undefined,
        preferredLanguage: language,
      });
      setSession(session);
      return;
    }

    const session = await registerRider({
      ...riderForm,
      phone: riderForm.phone.trim(),
      age: Number(riderForm.age),
      preferredLanguage: language,
    });
    setSession(session);
  }

  async function handleRoleLogin() {
    if (role === 'shop_owner') {
      const session = await shopLogin(phoneNumber.trim());
      setSession(session);
      return;
    }

    const session = await riderLogin(phoneNumber.trim());
    setSession(session);
  }

  async function handleSubmit() {
    try {
      setLoading(true);
      setErrorMessage(null);
      setStatusMessage(null);

      if (authMode === 'register') {
        await handleRegister();
        return;
      }

      if (role === 'customer') {
        await handleCustomerLogin();
        return;
      }

      await handleRoleLogin();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to continue.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.content} style={styles.container}>
      <LinearGradient colors={['#1C5E3C', '#E07B39']} style={styles.hero}>
        <View style={styles.heroBadge}>
          <MaterialCommunityIcons color={palette.secondary} name="compass-outline" size={24} />
        </View>
        <Text style={styles.heroEyebrow}>RURAL COMMERCE, ONE APP</Text>
        <Text style={styles.heroTitle}>{heroTitle}</Text>
        <Text style={styles.heroCopy}>
          Users, riders, and store owners now enter from the same GramExpress app with role-aware dashboards and admin approval workflows.
        </Text>
      </LinearGradient>

      <View style={styles.card}>
        <View style={styles.modeRow}>
          {(['login', 'register'] as const).map((mode) => (
            <Pressable
              key={mode}
              onPress={() => {
                setAuthMode(mode);
                setVerificationId(null);
                setDemoOtp(null);
                setStatusMessage(null);
                setErrorMessage(null);
              }}
              style={[styles.modeChip, authMode === mode && styles.modeChipActive]}
            >
              <Text style={[styles.modeChipText, authMode === mode && styles.modeChipTextActive]}>
                {mode === 'login' ? 'Login' : 'Register'}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.languageSection}>
          <Text style={styles.sectionLabel}>{copy.auth.languageTitle}</Text>
          <LanguageSwitcher
            englishLabel={copy.common.english}
            kannadaLabel={copy.common.kannada}
            language={language}
            onChange={setLanguage}
          />
        </View>

        <Text style={styles.sectionLabel}>Register or continue as</Text>
        <View style={styles.roleGrid}>
          {([
            ['customer', 'User', 'account-circle-outline'],
            ['shop_owner', 'Store Owner', 'storefront-outline'],
            ['rider', 'Rider', 'bike-fast'],
          ] as const).map(([value, label, icon]) => (
            <Pressable
              key={value}
              onPress={() => setRole(value)}
              style={[styles.roleCard, role === value && styles.roleCardActive]}
            >
              <MaterialCommunityIcons
                color={role === value ? '#FFFFFF' : palette.secondary}
                name={icon}
                size={24}
              />
              <Text style={[styles.roleText, role === value && styles.roleTextActive]}>{label}</Text>
            </Pressable>
          ))}
        </View>

        {authMode === 'login' && role === 'customer' ? (
          <>
            <View style={styles.authChoiceRow}>
              {(['phone', 'email', 'google'] as const).map((value) => (
                <Pressable
                  key={value}
                  onPress={() => {
                    setCustomerAuthMode(value);
                    setVerificationId(null);
                    setDemoOtp(null);
                  }}
                  style={[styles.smallChip, customerAuthMode === value && styles.smallChipActive]}
                >
                  <Text style={[styles.smallChipText, customerAuthMode === value && styles.smallChipTextActive]}>
                    {value === 'phone' ? 'Phone' : value === 'email' ? 'Email' : 'Google'}
                  </Text>
                </Pressable>
              ))}
            </View>

            {customerAuthMode === 'phone' ? (
              <TextInput label="Phone number" mode="outlined" value={phoneNumber} onChangeText={setPhoneNumber} style={styles.input} />
            ) : (
              <TextInput label="Email address" mode="outlined" value={email} onChangeText={setEmail} style={styles.input} />
            )}

            {customerAuthMode === 'email' && verificationId ? (
              <TextInput label="Email OTP" mode="outlined" value={otp} onChangeText={setOtp} style={styles.input} />
            ) : null}
          </>
        ) : null}

        {authMode === 'login' && role !== 'customer' ? (
          <TextInput label="Registered phone number" mode="outlined" value={phoneNumber} onChangeText={setPhoneNumber} style={styles.input} />
        ) : null}

        {authMode === 'register' && role === 'customer' ? (
          <>
            <TextInput label="Full name" mode="outlined" value={customerName} onChangeText={setCustomerName} style={styles.input} />
            <TextInput label="Phone number" mode="outlined" value={phoneNumber} onChangeText={setPhoneNumber} style={styles.input} />
            <TextInput label="Email address" mode="outlined" value={email} onChangeText={setEmail} style={styles.input} />
            <Button mode="outlined" onPress={() => void fillCurrentLocation('customer')} style={styles.inlineButton}>
              Use current location
            </Button>
            <TextInput label="Address line 1" mode="outlined" value={customerAddress.line1} onChangeText={(value) => setCustomerAddress((current) => ({ ...current, line1: value }))} style={styles.input} />
            <TextInput label="Address line 2" mode="outlined" value={customerAddress.line2} onChangeText={(value) => setCustomerAddress((current) => ({ ...current, line2: value }))} style={styles.input} />
            <TextInput label="District" mode="outlined" value={customerAddress.district} onChangeText={(value) => setCustomerAddress((current) => ({ ...current, district: value }))} style={styles.input} />
            <TextInput label="Pincode" mode="outlined" value={customerAddress.pincode} onChangeText={(value) => setCustomerAddress((current) => ({ ...current, pincode: value }))} style={styles.input} />
          </>
        ) : null}

        {authMode === 'register' && role === 'shop_owner' ? (
          <>
            <TextInput label="Owner name" mode="outlined" value={shopForm.ownerName} onChangeText={(value) => setShopForm((current) => ({ ...current, ownerName: value }))} style={styles.input} />
            <TextInput label="Store phone number" mode="outlined" value={shopForm.phone} onChangeText={(value) => setShopForm((current) => ({ ...current, phone: value }))} style={styles.input} />
            <TextInput label="Owner email" mode="outlined" value={shopForm.email} onChangeText={(value) => setShopForm((current) => ({ ...current, email: value }))} style={styles.input} />
            <TextInput label="Shop name" mode="outlined" value={shopForm.shopName} onChangeText={(value) => setShopForm((current) => ({ ...current, shopName: value }))} style={styles.input} />
            <TextInput label="Store type: kirana / medical / bakery" mode="outlined" value={shopForm.type} onChangeText={(value) => setShopForm((current) => ({ ...current, type: value as ShopType }))} style={styles.input} />
            <TextInput label="Area" mode="outlined" value={shopForm.area} onChangeText={(value) => setShopForm((current) => ({ ...current, area: value }))} style={styles.input} />
            <Button mode="outlined" onPress={() => void fillCurrentLocation('shop_owner')} style={styles.inlineButton}>
              Capture store location
            </Button>
            <Button mode="outlined" onPress={() => void pickImage('shop_owner')} style={styles.inlineButton}>
              {shopForm.storeImageUrl ? 'Change store image' : 'Add store image'}
            </Button>
            <TextInput label="Address line 1" mode="outlined" value={shopForm.addressLine1} onChangeText={(value) => setShopForm((current) => ({ ...current, addressLine1: value }))} style={styles.input} />
            <TextInput label="Address line 2" mode="outlined" value={shopForm.addressLine2} onChangeText={(value) => setShopForm((current) => ({ ...current, addressLine2: value }))} style={styles.input} />
            <TextInput label="District" mode="outlined" value={shopForm.district} onChangeText={(value) => setShopForm((current) => ({ ...current, district: value }))} style={styles.input} />
            <TextInput label="Pincode" mode="outlined" value={shopForm.pincode} onChangeText={(value) => setShopForm((current) => ({ ...current, pincode: value }))} style={styles.input} />
          </>
        ) : null}

        {authMode === 'register' && role === 'rider' ? (
          <>
            <TextInput label="Full name" mode="outlined" value={riderForm.name} onChangeText={(value) => setRiderForm((current) => ({ ...current, name: value }))} style={styles.input} />
            <TextInput label="Phone number" mode="outlined" value={riderForm.phone} onChangeText={(value) => setRiderForm((current) => ({ ...current, phone: value }))} style={styles.input} />
            <TextInput label="Age" mode="outlined" value={riderForm.age} onChangeText={(value) => setRiderForm((current) => ({ ...current, age: value }))} style={styles.input} keyboardType="numeric" />
            <View style={styles.authChoiceRow}>
              {(['electric', 'petrol'] as const).map((vehicle) => (
                <Pressable
                  key={vehicle}
                  onPress={() => setRiderForm((current) => ({ ...current, vehicleType: vehicle }))}
                  style={[styles.smallChip, riderForm.vehicleType === vehicle && styles.smallChipActive]}
                >
                  <Text style={[styles.smallChipText, riderForm.vehicleType === vehicle && styles.smallChipTextActive]}>
                    {vehicle === 'electric' ? 'Electric' : 'Petrol'}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Button mode="outlined" onPress={() => void pickImage('rider')} style={styles.inlineButton}>
              {riderForm.photoUrl ? 'Change rider photo' : 'Add rider photo'}
            </Button>
            <Button mode="outlined" onPress={() => void fillCurrentLocation('rider')} style={styles.inlineButton}>
              Capture exact location
            </Button>
          </>
        ) : null}

        {statusMessage ? <Text style={styles.statusMessage}>{statusMessage}</Text> : null}
        {demoOtp ? <Text style={styles.demoOtp}>Demo OTP: {demoOtp}</Text> : null}
        {errorMessage ? <Text style={styles.errorMessage}>{errorMessage}</Text> : null}

        <Button
          buttonColor={palette.primary}
          contentStyle={styles.buttonContent}
          loading={loading}
          mode="contained"
          onPress={() => void handleSubmit()}
          style={styles.primaryButton}
        >
          {authMode === 'login'
            ? role === 'customer'
              ? customerAuthMode === 'email' && !verificationId
                ? 'Send email OTP'
                : customerAuthMode === 'email'
                  ? 'Verify and login'
                  : customerAuthMode === 'google'
                    ? 'Continue with Google'
                    : 'Continue with phone'
              : `Login as ${role === 'shop_owner' ? 'store owner' : 'rider'}`
            : `Register as ${role === 'customer' ? 'user' : role === 'shop_owner' ? 'store owner' : 'rider'}`}
        </Button>

        <View style={styles.highlights}>
          <View style={styles.highlightRow}>
            <MaterialCommunityIcons color={palette.secondary} name="check-circle-outline" size={18} />
            <Text style={styles.highlightText}>Users can browse nearby stores within 20 km using current location.</Text>
          </View>
          <View style={styles.highlightRow}>
            <MaterialCommunityIcons color={palette.secondary} name="check-circle-outline" size={18} />
            <Text style={styles.highlightText}>Store owners can register, add products, and wait for admin approval before listing.</Text>
          </View>
          <View style={styles.highlightRow}>
            <MaterialCommunityIcons color={palette.secondary} name="check-circle-outline" size={18} />
            <Text style={styles.highlightText}>Riders register with vehicle and profile details, then sync exact location for dispatch.</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: palette.background,
    flex: 1,
  },
  content: {
    flexGrow: 1,
    padding: 20,
    paddingTop: 42,
    paddingBottom: 100,
  },
  hero: {
    borderRadius: 30,
    padding: 24,
  },
  heroBadge: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    height: 52,
    justifyContent: 'center',
    width: 52,
    marginBottom: 18,
  },
  heroEyebrow: {
    color: '#FCEEDC',
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 1.2,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontFamily: appTheme.fonts.display,
    fontSize: 30,
    marginTop: 10,
  },
  heroCopy: {
    color: '#FFF6ED',
    fontFamily: appTheme.fonts.body,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 10,
  },
  card: {
    backgroundColor: palette.card,
    borderRadius: 28,
    marginTop: -20,
    padding: 20,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  modeChip: {
    flex: 1,
    borderRadius: 999,
    backgroundColor: palette.surfaceMuted,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modeChipActive: {
    backgroundColor: palette.secondary,
  },
  modeChipText: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 13,
  },
  modeChipTextActive: {
    color: '#FFFFFF',
  },
  languageSection: {
    marginTop: 18,
  },
  sectionLabel: {
    color: palette.text,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 13,
    marginBottom: 10,
  },
  roleGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 6,
  },
  roleCard: {
    flex: 1,
    borderRadius: 20,
    paddingVertical: 16,
    alignItems: 'center',
    backgroundColor: palette.surfaceMuted,
    gap: 10,
  },
  roleCardActive: {
    backgroundColor: palette.secondary,
  },
  roleText: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 12,
    textAlign: 'center',
  },
  roleTextActive: {
    color: '#FFFFFF',
  },
  authChoiceRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
    flexWrap: 'wrap',
  },
  smallChip: {
    borderRadius: 999,
    backgroundColor: palette.surfaceMuted,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  smallChipActive: {
    backgroundColor: palette.primary,
  },
  smallChipText: {
    color: palette.text,
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 12,
  },
  smallChipTextActive: {
    color: '#FFFFFF',
  },
  input: {
    marginTop: 12,
    backgroundColor: palette.card,
  },
  inlineButton: {
    marginTop: 12,
    borderColor: palette.secondary,
  },
  primaryButton: {
    marginTop: 18,
  },
  buttonContent: {
    height: 50,
  },
  statusMessage: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 14,
  },
  demoOtp: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 13,
    marginTop: 8,
  },
  errorMessage: {
    color: palette.danger,
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 12,
    marginTop: 10,
  },
  highlights: {
    gap: 12,
    marginTop: 20,
  },
  highlightRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  highlightText: {
    color: palette.text,
    flex: 1,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    lineHeight: 20,
  },
});
