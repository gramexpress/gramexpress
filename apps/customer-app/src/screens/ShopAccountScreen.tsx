import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Button, Switch, TextInput } from 'react-native-paper';

import { AppHeader } from '../components/AppHeader';
import { updateShopProfile } from '../services/api';
import { useSessionStore } from '../store/sessionStore';
import { appTheme, palette } from '../theme';

export function ShopAccountScreen() {
  const shopProfile = useSessionStore((state) => state.shopProfile);
  const updateShopProfileState = useSessionStore((state) => state.updateShopProfile);
  const clearSession = useSessionStore((state) => state.clearSession);
  const [isOpen, setIsOpen] = useState(shopProfile?.isOpen ?? false);
  const [form, setForm] = useState({
    ownerName: shopProfile?.ownerName ?? '',
    area: shopProfile?.area ?? '',
    addressLine1: shopProfile?.addressLine1 ?? '',
    addressLine2: shopProfile?.addressLine2 ?? '',
    district: shopProfile?.district ?? '',
    pincode: shopProfile?.pincode ?? '',
    description: shopProfile?.description ?? '',
    offer: shopProfile?.offer ?? '',
    imageUrl: shopProfile?.imageUrl ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSave() {
    if (!shopProfile) {
      return;
    }

    try {
      setSaving(true);
      const updated = await updateShopProfile(shopProfile.id, {
        ...form,
        isOpen,
      });
      updateShopProfileState(updated);
      setIsOpen(updated.isOpen);
      setMessage('Shop details updated successfully.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to update shop details.');
    } finally {
      setSaving(false);
    }
  }

  async function handleImagePick() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      setMessage('Allow media library access to pick a shop photo.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      setForm((current) => ({ ...current, imageUrl: result.assets[0].uri }));
    }
  }

  return (
    <View style={styles.container}>
      <AppHeader subtitle="Store account" title={shopProfile?.name ?? 'Shop Account'} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.statusCard}>
          <Text style={styles.statusTitle}>Admin approval: {shopProfile?.approvalStatus ?? 'pending'}</Text>
          <Text style={styles.statusText}>
            Your shop becomes visible to customers only after admin approval. You can still prepare your profile and product catalog now.
          </Text>
        </View>

        <View style={styles.formCard}>
          {(['ownerName', 'area', 'addressLine1', 'addressLine2', 'district', 'pincode', 'description', 'offer'] as const).map((field) => (
            <TextInput
              key={field}
              label={field.charAt(0).toUpperCase() + field.slice(1)}
              mode="outlined"
              value={form[field]}
              onChangeText={(value) => setForm((current) => ({ ...current, [field]: value }))}
              style={styles.input}
            />
          ))}

          <View style={styles.imageRow}>
            <Text style={styles.imageText}>{form.imageUrl ? 'Store photo selected' : 'No store photo selected'}</Text>
            <Button mode="outlined" onPress={() => void handleImagePick()}>
              Pick image
            </Button>
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Store open</Text>
            <Switch
              value={isOpen}
              onValueChange={setIsOpen}
            />
          </View>

          {message ? <Text style={styles.messageText}>{message}</Text> : null}

          <Button mode="contained" onPress={() => void handleSave()} loading={saving} style={styles.primaryButton}>
            Save account
          </Button>
          <Button mode="text" onPress={() => clearSession()}>
            Sign out
          </Button>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 120,
  },
  statusCard: {
    backgroundColor: palette.accentSaffron,
    borderRadius: 24,
    padding: 18,
    marginBottom: 18,
  },
  statusTitle: {
    color: palette.primary,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 16,
  },
  statusText: {
    marginTop: 8,
    color: palette.text,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    lineHeight: 20,
  },
  formCard: {
    backgroundColor: palette.card,
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: palette.border,
  },
  input: {
    marginTop: 10,
    backgroundColor: palette.card,
  },
  imageRow: {
    marginTop: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  imageText: {
    flex: 1,
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
  },
  switchRow: {
    marginTop: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabel: {
    color: palette.text,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 14,
  },
  messageText: {
    marginTop: 12,
    color: palette.secondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
  },
  primaryButton: {
    marginTop: 18,
  },
});
