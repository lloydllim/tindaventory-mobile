import { styled } from 'nativewind';
import { SafeAreaView as SafeAreaViewBase } from 'react-native-safe-area-context';

// NativeWind v5's babel plugin only rewrites imports from 'react-native' itself,
// so `className` on components from other packages is silently dropped on native.
// Always import SafeAreaView from here instead of react-native-safe-area-context.
export const SafeAreaView = styled(SafeAreaViewBase);
