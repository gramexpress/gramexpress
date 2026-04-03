import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, TextInput } from 'react-native-paper';

import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { getCopy } from '../i18n';
import type { RootStackParamList } from '../navigation/types';
import {
  sendEmailOtp,
  signInWithGoogle,
  signInWithPhone,
  verifyEmailOtp,
} from '../services/api';
import { usePreferencesStore } from '../store/preferencesStore';
import { useSessionStore } from '../store/sessionStore';
import { appTheme, palette } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;
type AuthMode = 'phone' | 'email' | 'google';

export function OtpLoginScreen(_: Props) {
  const [authMode, setAuthMode] = useState<AuthMode>('phone');
  const [phoneNumber, setPhoneNumber] = useState('+919188843299');
  const [email, setEmail] = useState('rajesh.kumar@gmail.com');
  const [otp, setOtp] = useState('654321');
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [demoOtp, setDemoOtp] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { language, setLanguage } = usePreferencesStore();
  const setSession = useSessionStore((state) => state.setSession);
  const copy = getCopy(language);

  const authText = useMemo(
    () =>
      language === 'kn'
        ? {
            title: 'ಲಾಗಿನ್ ಮಾಡಿ',
            sectionCopy:
              'ಈಗಿಗೆ ಫೋನ್ ಲಾಗಿನ್ ನೇರವಾಗಿದೆ, ಇಮೇಲ್‌ಗೆ ಡೆಮೋ OTP ಇದೆ, ಮತ್ತು Google ಲಾಗಿನ್ ಪ್ರೋಟೋಟೈಪ್ ಮೋಡ್‌ನಲ್ಲಿ ನೇರವಾಗಿ ಕೆಲಸ ಮಾಡುತ್ತದೆ.',
            phoneOption: 'ಫೋನ್',
            emailOption: 'ಇಮೇಲ್',
            googleOption: 'Google',
            emailLabel: 'ಇಮೇಲ್ ವಿಳಾಸ',
            phoneButton: 'ಫೋನ್‌ನೊಂದಿಗೆ ಮುಂದುವರಿಯಿರಿ',
            emailSendButton: 'ಇಮೇಲ್ OTP ಕಳುಹಿಸಿ',
            emailVerifyButton: 'ಇಮೇಲ್ OTP ಪರಿಶೀಲಿಸಿ',
            googleButton: 'Google ಮೂಲಕ ಮುಂದುವರಿಯಿರಿ',
            modeHintPhone: 'ಈಗಿಗೆ ಫೋನ್ ಲಾಗಿನ್‌ನಲ್ಲಿ OTP ಕಳುಹಿಸಲಾಗುವುದಿಲ್ಲ.',
            modeHintEmail: 'ಡೆಮೋ ಮೋಡ್‌ನಲ್ಲಿ ಇಮೇಲ್ OTP ಸ್ಕ್ರೀನ್ ಮೇಲೆಯೇ ತೋರಿಸಲಾಗುತ್ತದೆ.',
            modeHintGoogle: 'Google ಲಾಗಿನ್ ಈಗಿಗೆ ಡೈರೆಕ್ಟ್ ಪ್ರೋಟೋಟೈಪ್ ಸೈನ್-ಇನ್.',
            otpLabel: 'ಇಮೇಲ್ OTP',
            emailOtpSent: 'ಇಮೇಲ್ OTP ಸಿದ್ಧವಾಗಿದೆ. ಕೆಳಗಿನ ಡೆಮೋ ಕೋಡ್ ಬಳಸಿ.',
            prototypeSkip: 'ಪ್ರೋಟೋಟೈಪ್‌ಗೆ ತಕ್ಷಣ ಪ್ರವೇಶಿಸಿ',
          }
        : {
            title: 'Sign in',
            sectionCopy:
              'Phone now signs in directly, email uses a demo OTP, and Google continues in prototype mode without full OAuth setup.',
            phoneOption: 'Phone',
            emailOption: 'Email',
            googleOption: 'Google',
            emailLabel: 'Email Address',
            phoneButton: 'Continue with Phone',
            emailSendButton: 'Send Email OTP',
            emailVerifyButton: 'Verify Email OTP',
            googleButton: 'Continue with Google',
            modeHintPhone: 'Phone login is direct for now, without sending OTP.',
            modeHintEmail: 'Email OTP is shown on screen in demo mode.',
            modeHintGoogle: 'Google login is direct in prototype mode for now.',
            otpLabel: 'Email OTP',
            emailOtpSent: 'Email OTP is ready. Use the demo code shown below.',
            prototypeSkip: 'Enter prototype instantly',
          },
    [language],
  );

  function enterPrototypeMode() {
    setSession({
      token: 'prototype-token',
      user: {
        id: 'user-demo-customer',
        name: 'Rajesh Kumar',
        phone: '+919188843299',
        email: 'rajesh.kumar@gmail.com',
        preferredLanguage: language,
        authProvider: 'phone',
        addresses: [
          {
            label: 'Home',
            line1: 'House No. 42, Green Fields Colony',
            line2: 'Near Rural Bank',
            district: 'Mandya, Karnataka',
            pincode: '571401',
          },
        ],
      },
    });
  }

  async function handleSubmit() {
    try {
      setLoading(true);
      setErrorMessage(null);
      setStatusMessage(null);

      if (authMode === 'phone') {
        const session = await signInWithPhone(phoneNumber.trim(), language);
        setSession(session);
        setStatusMessage(authText.modeHintPhone);
        return;
      }

      if (authMode === 'google') {
        const session = await signInWithGoogle(email.trim(), language);
        setSession(session);
        setStatusMessage(authText.modeHintGoogle);
        return;
      }

      if (!verificationId) {
        const response = await sendEmailOtp(email.trim());
        setVerificationId(response.verificationId);
        setDemoOtp(response.demoOtp);
        setStatusMessage(authText.emailOtpSent);
        return;
      }

      const session = await verifyEmailOtp(
        verificationId,
        email.trim(),
        otp.trim(),
        language,
      );
      setSession(session);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to continue.');
    } finally {
      setLoading(false);
    }
  }

  function selectMode(mode: AuthMode) {
    setAuthMode(mode);
    setVerificationId(null);
    setDemoOtp(null);
    setStatusMessage(null);
    setErrorMessage(null);
  }

  return (
    <ScrollView contentContainerStyle={styles.content} style={styles.container}>
      <LinearGradient colors={['#2D6A4F', '#5C8E55']} style={styles.hero}>
        <View style={styles.logoBadge}>
          <MaterialCommunityIcons color={palette.secondary} name="storefront" size={26} />
        </View>
        <Text style={styles.heroTitle}>{copy.common.appName}</Text>
        <Text style={styles.heroCopy}>{copy.auth.heroCopy}</Text>
      </LinearGradient>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{authText.title}</Text>
        <Text style={styles.sectionCopy}>{authText.sectionCopy}</Text>

        <View style={styles.languageSection}>
          <Text style={styles.languageLabel}>{copy.auth.languageTitle}</Text>
          <LanguageSwitcher
            englishLabel={copy.common.english}
            kannadaLabel={copy.common.kannada}
            language={language}
            onChange={setLanguage}
          />
        </View>

        <View style={styles.authModes}>
          {[
            { key: 'phone' as const, label: authText.phoneOption, icon: 'phone-outline' },
            { key: 'email' as const, label: authText.emailOption, icon: 'email-outline' },
            { key: 'google' as const, label: authText.googleOption, icon: 'google' },
          ].map((option) => (
            <Pressable
              key={option.key}
              onPress={() => selectMode(option.key)}
              style={[
                styles.modeChip,
                authMode === option.key && styles.modeChipActive,
              ]}
            >
              <MaterialCommunityIcons
                color={authMode === option.key ? '#FFFFFF' : palette.secondary}
                name={option.icon as never}
                size={18}
              />
              <Text
                style={[
                  styles.modeChipText,
                  authMode === option.key && styles.modeChipTextActive,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {authMode === 'phone' ? (
          <>
            <TextInput
              label={copy.auth.phoneLabel}
              mode="outlined"
              onChangeText={setPhoneNumber}
              outlineColor={palette.border}
              style={styles.input}
              value={phoneNumber}
            />
            <Text style={styles.modeHint}>{authText.modeHintPhone}</Text>
          </>
        ) : null}

        {authMode === 'email' || authMode === 'google' ? (
          <TextInput
            label={authText.emailLabel}
            mode="outlined"
            onChangeText={setEmail}
            outlineColor={palette.border}
            style={styles.input}
            value={email}
          />
        ) : null}

        {authMode === 'email' ? (
          <>
            {verificationId ? (
              <TextInput
                label={authText.otpLabel}
                mode="outlined"
                onChangeText={setOtp}
                outlineColor={palette.border}
                style={styles.input}
                value={otp}
              />
            ) : null}
            <Text style={styles.modeHint}>{authText.modeHintEmail}</Text>
          </>
        ) : null}

        {authMode === 'google' ? <Text style={styles.modeHint}>{authText.modeHintGoogle}</Text> : null}

        {statusMessage ? <Text style={styles.statusMessage}>{statusMessage}</Text> : null}
        {demoOtp ? <Text style={styles.demoOtp}>Demo OTP: {demoOtp}</Text> : null}
        {errorMessage ? <Text style={styles.errorMessage}>{errorMessage}</Text> : null}

        <Button
          buttonColor={palette.primary}
          contentStyle={styles.buttonContent}
          loading={loading}
          mode="contained"
          onPress={handleSubmit}
        >
          {authMode === 'phone'
            ? authText.phoneButton
            : authMode === 'google'
              ? authText.googleButton
              : verificationId
                ? authText.emailVerifyButton
                : authText.emailSendButton}
        </Button>

        <View style={styles.highlights}>
          {copy.auth.highlights.map((item) => (
            <View key={item} style={styles.highlightRow}>
              <MaterialCommunityIcons color={palette.secondary} name="check-circle" size={18} />
              <Text style={styles.highlightText}>{item}</Text>
            </View>
          ))}
        </View>

        <Pressable onPress={enterPrototypeMode}>
          <Text style={styles.skip}>{authText.prototypeSkip}</Text>
        </Pressable>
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
    paddingTop: 48,
  },
  hero: {
    borderRadius: 28,
    padding: 24,
  },
  logoBadge: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: palette.background,
    borderRadius: 16,
    height: 52,
    justifyContent: 'center',
    marginBottom: 18,
    width: 52,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontFamily: appTheme.fonts.display,
    fontSize: 32,
  },
  heroCopy: {
    color: '#EEF7F0',
    fontFamily: appTheme.fonts.body,
    fontSize: 15,
    lineHeight: 24,
    marginTop: 10,
  },
  card: {
    backgroundColor: palette.card,
    borderRadius: 24,
    marginTop: -24,
    padding: 20,
  },
  sectionTitle: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 22,
  },
  sectionCopy: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 13,
    lineHeight: 22,
    marginTop: 8,
  },
  languageSection: {
    marginTop: 18,
  },
  languageLabel: {
    color: palette.text,
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 13,
    marginBottom: 10,
  },
  authModes: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  modeChip: {
    alignItems: 'center',
    backgroundColor: palette.surfaceMuted,
    borderRadius: 999,
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  modeChipActive: {
    backgroundColor: palette.secondary,
  },
  modeChipText: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 12,
  },
  modeChipTextActive: {
    color: '#FFFFFF',
  },
  input: {
    backgroundColor: palette.card,
    marginTop: 18,
  },
  modeHint: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 12,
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
    color: '#B44533',
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 12,
    marginTop: 12,
  },
  buttonContent: {
    height: 52,
  },
  highlights: {
    gap: 12,
    marginTop: 20,
  },
  highlightRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  highlightText: {
    color: palette.text,
    flex: 1,
    fontFamily: appTheme.fonts.body,
    fontSize: 13,
  },
  skip: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 13,
    marginTop: 20,
    textAlign: 'center',
  },
});
