import { focusManager } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { SessionProvider, useSession } from '@/auth/session-provider';
import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { SideNav } from '@/components/side-nav/side-nav';
import { SideNavProvider } from '@/components/side-nav/side-nav-provider';
import { persistOptions, queryClient } from '@/lib/query-client';
import { GluestackUIProvider } from '@/ui/components/gluestack-ui-provider';
import '@/global.css';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  // Stack.Protected swaps the active screen in place as `session` resolves -
  // the navigator itself must stay mounted throughout (conditionally
  // mounting/unmounting <Stack> based on isLoading caused expo-router's
  // internal useLinking to update a not-yet-mounted component).
  const { session } = useSession();

  return (
    <View style={styles.fill}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!!session}>
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>

        <Stack.Protected guard={!session}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>

      {session && <SideNav />}
    </View>
  );
}

// The product is light-mode-first for now (see CLAUDE.md §7): screens are styled
// with hard-coded light colors, so honoring the OS dark theme would only flip the
// nav/window chrome and design tokens to dark underneath light screens. Revisit
// when dark variants are actually designed.
export default function RootLayout() {
  // React Query only refetches stale queries while it considers the app
  // "focused" - on native that signal has to come from AppState (the web
  // build gets it from the browser for free).
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = AppState.addEventListener('change', (status) => {
      focusManager.setFocused(status === 'active');
    });
    return () => subscription.remove();
  }, []);

  return (
    <GestureHandlerRootView style={styles.fill}>
      <KeyboardProvider>
        <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
          <GluestackUIProvider mode="light">
            <SessionProvider>
              <SideNavProvider>
                <ThemeProvider value={DefaultTheme}>
                  <AnimatedSplashOverlay />
                  <RootNavigator />
                </ThemeProvider>
              </SideNavProvider>
            </SessionProvider>
          </GluestackUIProvider>
        </PersistQueryClientProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
