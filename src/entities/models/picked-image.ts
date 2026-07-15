/**
 * A locally captured/selected image (from `expo-camera` or `expo-image-picker`)
 * that hasn't been uploaded yet. Shape matches what RN's `FormData.append`
 * expects for a file part (`{ uri, name, type }`), plus `size` for the
 * client-side 5MB check mirroring tindaventory-web's product picture rule.
 */
export interface PickedImage {
  uri: string;
  name: string;
  mimeType: string;
  size: number;
}
