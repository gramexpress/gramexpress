import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { Button, HelperText, Surface, Text, TextInput } from 'react-native-paper';

import { riderLogin } from '../services/api';
import { useSessionStore } from '../store/sessionStore';
import { palette } from '../theme';

const demoNumbers = ['+919900011111'];

export function RiderLoginScreen() {
  const setSession = useSessionStore((state) => state.setSession);
  const [phone, setPhone] = useState(demoNumbers[0]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleLogin() {
    try {
      setLoading(true);
      setErrorMessage(null);
      const payload = await riderLogin(phone.trim());
      setSession({
        token: payload.token,
        rider: {
          id: payload.rider._id,
          name: payload.rider.name,
          phone: payload.rider.phone,
          isActive: payload.rider.isActive,
          currentLocation: payload.rider.currentLocation,
        },
      });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to sign in rider.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <Surface style={styles.card} elevation={2}>
        <Text variant="labelLarge" style={styles.kicker}>
          RIDER CONTROL
        </Text>
        <Text variant="headlineMedium" style={styles.title}>
          GramExpress delivery partner
        </Text>
        <Text variant="bodyMedium" style={styles.subtitle}>
          Sign in with your rider phone number to see assigned deliveries and live route status.
        </Text>

        <TextInput
          label="Rider phone number"
          mode="outlined"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          outlineColor={palette.border}
          activeOutlineColor={palette.primary}
          style={styles.input}
        />
        <HelperText type={errorMessage ? 'error' : 'info'} visible>
          {errorMessage ?? `Demo rider phone: ${demoNumbers.join(', ')}`}
        </HelperText>

        <Button
          mode="contained"
          onPress={() => void handleLogin()}
          loading={loading}
          disabled={loading}
          contentStyle={styles.buttonContent}
          style={styles.button}
        >
          Continue as rider
        </Button>
      </Surface>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.background,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    borderRadius: 28,
    backgroundColor: palette.card,
    padding: 24,
  },
  kicker: {
    color: palette.secondary,
    letterSpacing: 2,
  },
  title: {
    marginTop: 10,
    color: palette.text,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 10,
    color: palette.textSecondary,
    lineHeight: 22,
  },
  input: {
    marginTop: 20,
    backgroundColor: palette.card,
  },
  button: {
    marginTop: 10,
    borderRadius: 16,
  },
  buttonContent: {
    paddingVertical: 8,
  },
});
