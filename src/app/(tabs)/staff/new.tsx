import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session-provider';
import { AppHeader } from '@/components/app-header';
import { FormField } from '@/components/form-field';
import { KeyboardAvoidingView } from '@/components/keyboard-avoiding-view';
import { RoleToggle } from '@/components/role-toggle';
import { ThemedText } from '@/components/themed-text';
import { Spacing, withAlpha } from '@/constants/theme';
import type { UserRole } from '@/entities/models/user-role';
import { useTheme } from '@/hooks/use-theme';
import { inviteStaffController } from '@/interface-adapters/controllers/staff.controller';

export default function InviteStaffScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { currentUser } = useSession();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('CASHIER');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isManager = currentUser?.role === 'MANAGER';

  async function handleSubmit() {
    setError(null);
    setIsSubmitting(true);
    const result = await inviteStaffController({ name, email, role });
    setIsSubmitting(false);
    if (!result.success) {
      setError(result.message ?? 'Something went wrong. Please try again.');
      return;
    }
    router.back();
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppHeader title="Invite Staff" />

      {!isManager ? (
        <View style={styles.centerFill}>
          <ThemedText type="small" themeColor="textSecondary">
            Only managers can invite staff.
          </ThemedText>
        </View>
      ) : (
        <KeyboardAvoidingView behavior="padding" style={styles.flexFill}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <FormField
              label="Name"
              placeholder="e.g. Juan Dela Cruz"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />
            <FormField
              label="Email"
              placeholder="name@example.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
            />
            <RoleToggle value={role} onChange={setRole} />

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
              style={[
                styles.submitButton,
                { backgroundColor: isSubmitting ? withAlpha(theme.tint, 0.6) : theme.tint },
              ]}>
              <ThemedText type="smallBold" style={styles.whiteText}>
                {isSubmitting ? 'Sending...' : 'Send invite'}
              </ThemedText>
            </Pressable>
            <ThemedText type="small" themeColor="textSecondary" style={styles.hint}>
              They&apos;ll get an email link to set their password and join your store.
            </ThemedText>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flexFill: {
    flex: 1,
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.five,
  },
  content: {
    padding: Spacing.four,
    gap: Spacing.four,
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
  hint: {
    textAlign: 'center',
  },
  whiteText: {
    color: '#FFFFFF',
  },
});
