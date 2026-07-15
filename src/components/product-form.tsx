import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BarcodeScannerSheet } from '@/components/barcode-scanner-sheet';
import { FormField } from '@/components/form-field';
import { ProductImagePicker } from '@/components/product-image-picker';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { PickedImage } from '@/entities/models/picked-image';
import type { ProductFormInput } from '@/interface-adapters/controllers/product.controller';
import type { ProductMutationResult } from '@/interface-adapters/presenters/product-presenter';

export type ProductFormValues = {
  name: string;
  description: string;
  barcode: string;
  price: string;
  lowStockQuantity: string;
};

type ProductFormProps = {
  initialValues?: Partial<ProductFormValues>;
  /** The product's existing remote (signed) picture URL, for edit mode. */
  initialPictureUri?: string | null;
  submitLabel: string;
  submittingLabel: string;
  onSubmit: (input: ProductFormInput) => Promise<ProductMutationResult>;
  onSuccess: () => void;
};

const EMPTY_VALUES: ProductFormValues = {
  name: '',
  description: '',
  barcode: '',
  price: '',
  lowStockQuantity: '',
};

export function ProductForm({
  initialValues,
  initialPictureUri = null,
  submitLabel,
  submittingLabel,
  onSubmit,
  onSuccess,
}: ProductFormProps) {
  const theme = useTheme();
  const [values, setValues] = useState<ProductFormValues>({ ...EMPTY_VALUES, ...initialValues });
  const [picture, setPicture] = useState<PickedImage | null | undefined>(undefined);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pictureUri = picture === undefined ? initialPictureUri : picture?.uri ?? null;

  function setField<K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit() {
    setError(null);
    setIsSubmitting(true);
    const result = await onSubmit({
      name: values.name,
      description: values.description,
      barcode: values.barcode,
      price: values.price,
      lowStockQuantity: values.lowStockQuantity,
      picture,
    });
    setIsSubmitting(false);
    if (result.success) {
      onSuccess();
    } else {
      setError(result.message ?? 'Something went wrong. Please try again.');
    }
  }

  return (
    <View style={styles.container}>
      <ProductImagePicker uri={pictureUri} onChange={setPicture} />

      <FormField label="Name" placeholder="e.g. Coca-Cola 1.5L" value={values.name} onChangeText={(text) => setField('name', text)} />

      <FormField
        label="Description"
        placeholder="Optional"
        value={values.description}
        onChangeText={(text) => setField('description', text)}
        multiline
        numberOfLines={3}
        style={styles.multiline}
      />

      <FormField
        label="Barcode"
        placeholder="Scan or type manually"
        value={values.barcode}
        onChangeText={(text) => setField('barcode', text)}
        autoCapitalize="none"
        accessory={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Scan barcode"
            onPress={() => setIsScannerOpen(true)}
            style={styles.scanButton}>
            <SymbolView
              name={{ ios: 'barcode.viewfinder', android: 'barcode_scanner', web: 'barcode_scanner' }}
              tintColor={theme.tint}
              size={20}
            />
          </Pressable>
        }
      />

      <FormField
        label="Price"
        placeholder="0.00"
        value={values.price}
        onChangeText={(text) => setField('price', text)}
        keyboardType="decimal-pad"
      />

      <FormField
        label="Low stock quantity"
        placeholder="10"
        hint="Defaults to 10 if left blank."
        value={values.lowStockQuantity}
        onChangeText={(text) => setField('lowStockQuantity', text)}
        keyboardType="number-pad"
      />

      {error ? (
        <View style={[styles.errorBanner, { borderColor: theme.danger, backgroundColor: theme.background }]}>
          <ThemedText type="small" themeColor="danger">
            {error}
          </ThemedText>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        disabled={isSubmitting}
        onPress={handleSubmit}
        style={[styles.submitButton, { backgroundColor: isSubmitting ? withOpacity(theme.tint) : theme.tint }]}>
        <ThemedText type="smallBold" style={styles.whiteText}>
          {isSubmitting ? submittingLabel : submitLabel}
        </ThemedText>
      </Pressable>

      <BarcodeScannerSheet
        visible={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanned={(barcode) => {
          setField('barcode', barcode);
          setIsScannerOpen(false);
        }}
      />
    </View>
  );
}

function withOpacity(hex: string) {
  return `${hex}CC`;
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.four,
  },
  multiline: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  scanButton: {
    paddingLeft: Spacing.two,
  },
  errorBanner: {
    borderRadius: Spacing.two,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  submitButton: {
    minHeight: 52,
    borderRadius: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  whiteText: {
    color: '#FFFFFF',
  },
});
