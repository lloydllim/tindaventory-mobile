import { styled } from 'nativewind';
import {
  KeyboardAvoidingView as KeyboardAvoidingViewBase,
  type KeyboardAvoidingViewProps,
} from 'react-native-keyboard-controller';
import type { ComponentType } from 'react';

// Same NativeWind v5 caveat as safe-area-view.tsx: className is only rewritten
// for imports from 'react-native' itself, so it's silently dropped on native
// for this third-party component. Always import from here instead of
// 'react-native-keyboard-controller' directly.
//
// Cast to the named props type (rather than letting `styled` infer against the
// library's inlined ForwardRefExoticComponent type) - otherwise TS blows past
// its instantiation depth trying to resolve `StyledConfiguration` against it.
export const KeyboardAvoidingView = styled(
  KeyboardAvoidingViewBase as ComponentType<KeyboardAvoidingViewProps>
);
