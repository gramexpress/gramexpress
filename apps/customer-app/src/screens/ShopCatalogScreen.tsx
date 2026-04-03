import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, TextInput } from 'react-native-paper';

import { AppHeader } from '../components/AppHeader';
import {
  createShopProduct,
  deleteShopProduct,
  fetchShopDetails,
  updateShopProduct,
} from '../services/api';
import { useSessionStore } from '../store/sessionStore';
import { appTheme, palette } from '../theme';
import type { Product } from '../types/models';

const emptyProductForm = {
  name: '',
  subtitle: '',
  category: 'grocery',
  unit: 'unit',
  price: '0',
  stock: '0',
  color: '#F1E0B8',
  tag: '',
};

export function ShopCatalogScreen() {
  const shopProfile = useSessionStore((state) => state.shopProfile);
  const [products, setProducts] = useState<Product[]>([]);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyProductForm);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function loadProducts() {
    if (!shopProfile) {
      return;
    }

    const response = await fetchShopDetails(shopProfile.id);
    setProducts(response.products);
  }

  useEffect(() => {
    void loadProducts();
  }, [shopProfile?.id]);

  async function handleSave() {
    if (!shopProfile) {
      return;
    }

    try {
      setErrorMessage(null);

      if (editingProductId) {
        await updateShopProduct(shopProfile.id, editingProductId, {
          ...form,
          price: Number(form.price),
          stock: Number(form.stock),
          tag: form.tag || undefined,
        });
      } else {
        await createShopProduct(shopProfile.id, {
          ...form,
          price: Number(form.price),
          stock: Number(form.stock),
          tag: form.tag || undefined,
        });
      }

      setForm(emptyProductForm);
      setEditingProductId(null);
      await loadProducts();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save product.');
    }
  }

  async function handleDelete(productId: string) {
    if (!shopProfile) {
      return;
    }

    try {
      await deleteShopProduct(shopProfile.id, productId);
      await loadProducts();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to delete product.');
    }
  }

  function handleEdit(product: Product) {
    setEditingProductId(product.id);
    setForm({
      name: product.name,
      subtitle: product.subtitle,
      category: product.category ?? 'grocery',
      unit: product.unit,
      price: String(product.price),
      stock: String(product.stock ?? 0),
      color: product.color,
      tag: product.tag ?? '',
    });
  }

  return (
    <View style={styles.container}>
      <AppHeader subtitle="Manage products" title="Catalog" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>{editingProductId ? 'Edit product' : 'Add product'}</Text>
          {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
          {(['name', 'subtitle', 'category', 'unit', 'price', 'stock', 'tag'] as const).map((field) => (
            <TextInput
              key={field}
              label={field.charAt(0).toUpperCase() + field.slice(1)}
              mode="outlined"
              value={form[field]}
              onChangeText={(value) => setForm((current) => ({ ...current, [field]: value }))}
              style={styles.input}
            />
          ))}
          <Button mode="contained" onPress={() => void handleSave()} style={styles.primaryButton}>
            {editingProductId ? 'Update product' : 'Create product'}
          </Button>
          {editingProductId ? (
            <Button mode="text" onPress={() => {
              setEditingProductId(null);
              setForm(emptyProductForm);
            }}>
              Cancel editing
            </Button>
          ) : null}
        </View>

        {products.map((product) => (
          <View key={product.id} style={styles.productCard}>
            <View style={styles.productHeader}>
              <View>
                <Text style={styles.productName}>{product.name}</Text>
                <Text style={styles.productMeta}>{product.subtitle}</Text>
              </View>
              <Text style={styles.productPrice}>Rs. {product.price}</Text>
            </View>
            <Text style={styles.productMeta}>
              Stock: {product.stock ?? 0} | Unit: {product.unit} | Category: {product.category}
            </Text>
            <View style={styles.actionRow}>
              <Button mode="outlined" onPress={() => handleEdit(product)}>
                Edit
              </Button>
              <Button mode="text" textColor={palette.danger} onPress={() => void handleDelete(product.id)}>
                Delete
              </Button>
            </View>
          </View>
        ))}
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
  formCard: {
    backgroundColor: palette.card,
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: palette.border,
    marginBottom: 18,
  },
  formTitle: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 18,
    marginBottom: 8,
  },
  errorText: {
    color: palette.danger,
    marginBottom: 8,
    fontFamily: appTheme.fonts.body,
  },
  input: {
    marginTop: 10,
    backgroundColor: palette.card,
  },
  primaryButton: {
    marginTop: 16,
  },
  productCard: {
    backgroundColor: palette.card,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: palette.border,
    marginBottom: 12,
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  productName: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 16,
  },
  productMeta: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    marginTop: 6,
  },
  productPrice: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyBold,
    fontSize: 14,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
});
