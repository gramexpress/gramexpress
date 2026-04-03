import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, TextInput } from 'react-native-paper';

import { shopLogin } from '../services/api';
import { useSessionStore } from '../store/sessionStore';
import { palette } from '../theme';

export function ShopLoginScreen() {
  const [phone, setPhone] = useState('+919900010101');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const setSession = useSessionStore((state) => state.setSession);

  async function handleLogin() {
    try {
      setLoading(true);
      setErrorMessage(null);
      const response = await shopLogin(phone.trim());
      setSession({
        token: response.token,
        shop: {
          id: response.shop._id,
          name: response.shop.name,
          ownerName: response.shop.ownerName,
          phone: response.shop.phone,
          area: response.shop.area,
          type: response.shop.type,
          isOpen: response.shop.isOpen,
        },
      });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to log in.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.content} style={styles.container}>
      <View style={styles.hero}>
        <MaterialCommunityIcons color="#FFFFFF" name="storefront" size={30} />
        <Text style={styles.heroTitle}>GramExpress Shop Partner</Text>
        <Text style={styles.heroText}>
          Login for kirana, medical, and bakery partners using the registered shop phone.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Store Login</Text>
        <Text style={styles.subtitle}>
          Demo seeded phones: `+919900010101`, `+919900010202`, `+919900010303`
        </Text>
        <TextInput
          label="Registered phone"
          mode="outlined"
          onChangeText={setPhone}
          style={styles.input}
          value={phone}
        />
        {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
        <Button loading={loading} mode="contained" onPress={handleLogin} style={styles.button}>
          Continue to partner app
        </Button>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: palette.background, flex: 1 },
  content: { flexGrow: 1, padding: 20, paddingTop: 48 },
  hero: {
    backgroundColor: palette.secondary,
    borderRadius: 28,
    padding: 24,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '700',
    marginTop: 16,
  },
  heroText: {
    color: '#EAF6EC',
    fontSize: 14,
    lineHeight: 22,
    marginTop: 10,
  },
  card: {
    backgroundColor: palette.card,
    borderRadius: 24,
    marginTop: -24,
    padding: 20,
  },
  title: { color: palette.text, fontSize: 22, fontWeight: '700' },
  subtitle: { color: palette.textSecondary, fontSize: 13, lineHeight: 20, marginTop: 8 },
  input: { backgroundColor: palette.card, marginTop: 18 },
  button: { marginTop: 18 },
  errorText: { color: '#B44533', marginTop: 12 },
});
