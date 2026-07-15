import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { SymbolView } from 'expo-symbols';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { PickedImage } from '@/entities/models/picked-image';

type ProductImagePickerProps = {
  /** Local picked-image URI, the product's remote (signed) picture URL, or null for no picture. */
  uri: string | null;
  /** `image` for a new/replaced picture, `null` to remove the current one. */
  onChange: (image: PickedImage | null) => void;
};

function toPickedImage(asset: ImagePicker.ImagePickerAsset): PickedImage {
  return {
    uri: asset.uri,
    name: asset.fileName ?? 'photo.jpg',
    mimeType: asset.mimeType ?? 'image/jpeg',
    size: asset.fileSize ?? 0,
  };
}

export function ProductImagePicker({ uri, onChange }: ProductImagePickerProps) {
  const theme = useTheme();

  async function pickFromCamera() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Camera access needed', 'Allow camera access to take a product photo.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!result.canceled && result.assets[0]) {
      onChange(toPickedImage(result.assets[0]));
    }
  }

  async function pickFromLibrary() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Photo library access needed', 'Allow photo library access to choose a product photo.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!result.canceled && result.assets[0]) {
      onChange(toPickedImage(result.assets[0]));
    }
  }

  return (
    <View style={styles.container}>
      <ThemedView style={[styles.preview, { borderColor: theme.border }]}>
        {uri ? (
          <Image source={{ uri }} style={styles.previewImage} contentFit="cover" />
        ) : (
          <SymbolView
            name={{ ios: 'photo', android: 'image', web: 'image' }}
            tintColor={theme.textSecondary}
            size={32}
          />
        )}
      </ThemedView>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={pickFromCamera}
          style={[styles.actionButton, { borderColor: theme.border }]}>
          <SymbolView
            name={{ ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' }}
            tintColor={theme.tint}
            size={16}
          />
          <ThemedText type="small" themeColor="tint">
            Camera
          </ThemedText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={pickFromLibrary}
          style={[styles.actionButton, { borderColor: theme.border }]}>
          <SymbolView
            name={{ ios: 'photo.on.rectangle', android: 'photo_library', web: 'photo_library' }}
            tintColor={theme.tint}
            size={16}
          />
          <ThemedText type="small" themeColor="tint">
            Library
          </ThemedText>
        </Pressable>
        {uri ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => onChange(null)}
            style={[styles.actionButton, { borderColor: theme.border }]}>
            <SymbolView name={{ ios: 'trash', android: 'delete', web: 'delete' }} tintColor={theme.danger} size={16} />
            <ThemedText type="small" themeColor="danger">
              Remove
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  preview: {
    alignSelf: 'flex-start',
    width: 96,
    height: 96,
    borderRadius: Spacing.three,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    borderRadius: Spacing.five,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
  },
});
