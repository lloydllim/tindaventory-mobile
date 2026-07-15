import { CameraView, useCameraPermissions } from 'expo-camera';
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const SCANNED_BARCODE_TYPES = ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'qr'] as const;

type BarcodeScannerSheetProps = {
  visible: boolean;
  onScanned: (barcode: string) => void;
  onClose: () => void;
};

/** Full-screen scan viewfinder shared by the Products "scan to fill barcode" flow. */
export function BarcodeScannerSheet({ visible, onScanned, onClose }: BarcodeScannerSheetProps) {
  const theme = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const hasScannedRef = useRef(false);

  useEffect(() => {
    if (visible && permission?.status === 'undetermined') {
      requestPermission();
    }
  }, [visible, permission?.status, requestPermission]);

  useEffect(() => {
    if (visible) {
      hasScannedRef.current = false;
    }
  }, [visible]);

  function handleScanned(result: { data: string }) {
    if (hasScannedRef.current) return;
    hasScannedRef.current = true;
    onScanned(result.data);
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        {permission?.granted ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: [...SCANNED_BARCODE_TYPES] }}
            onBarcodeScanned={handleScanned}
          />
        ) : (
          <View style={styles.permissionPrompt}>
            <ThemedText type="heading" style={styles.whiteText}>
              Camera access needed
            </ThemedText>
            <ThemedText type="small" style={[styles.whiteText, styles.centerText]}>
              Allow camera access to scan barcodes, or close this and type the barcode instead.
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              onPress={requestPermission}
              style={[styles.permissionButton, { backgroundColor: theme.tint }]}>
              <ThemedText type="smallBold" style={styles.whiteText}>
                Grant access
              </ThemedText>
            </Pressable>
          </View>
        )}

        <SafeAreaView style={styles.overlay} pointerEvents="box-none">
          <View style={styles.topBar}>
            <Pressable accessibilityRole="button" accessibilityLabel="Close scanner" onPress={onClose} style={styles.closeButton}>
              <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor="#FFFFFF" size={20} />
            </Pressable>
          </View>
          {permission?.granted ? (
            <>
              <View style={styles.viewfinderFrame} pointerEvents="none" />
              <ThemedText type="small" style={[styles.whiteText, styles.hint]}>
                Align the barcode within the frame
              </ThemedText>
            </>
          ) : (
            <View />
          )}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  permissionPrompt: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.five,
  },
  whiteText: {
    color: '#FFFFFF',
  },
  centerText: {
    textAlign: 'center',
  },
  permissionButton: {
    borderRadius: Spacing.five,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: Spacing.three,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  viewfinderFrame: {
    alignSelf: 'center',
    width: 260,
    height: 160,
    borderRadius: Spacing.three,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  hint: {
    textAlign: 'center',
    marginBottom: Spacing.six,
  },
});
