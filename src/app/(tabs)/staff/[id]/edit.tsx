import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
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
import { getStaffController, updateStaffController } from '@/interface-adapters/controllers/staff.controller';
import { queryKeys } from '@/lib/query-client';

export default function EditStaffScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const router = useRouter();
  const { currentUser } = useSession();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('CASHIER');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isManager = currentUser?.role === 'MANAGER';

  const staffQuery = useQuery({
    queryKey: queryKeys.staffMember(id),
    queryFn: () => getStaffController(id),
  });
  const isLoading = staffQuery.isPending;
  const notFound = staffQuery.data === null || staffQuery.isError;

  // Seed the form from the first available data only - a background refetch
  // must never clobber what the user is typing.
  const hasSeededForm = useRef(false);
  useEffect(() => {
    const staff = staffQuery.data;
    if (staff && !hasSeededForm.current) {
      hasSeededForm.current = true;
      setName(staff.name);
      setEmail(staff.email);
      setPhone(staff.phone ?? '');
      setRole(staff.role);
    }
  }, [staffQuery.data]);

  async function handleSubmit() {
    setError(null);
    setIsSubmitting(true);
    const result = await updateStaffController(id, { name, phone: phone || null, role });
    setIsSubmitting(false);
    if (!result.success) {
      setError(result.message ?? 'Something went wrong. Please try again.');
      return;
    }
    void queryClient.invalidateQueries({ queryKey: queryKeys.staff });
    router.back();
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppHeader title="Edit Staff" />

      {!isManager ? (
        <View style={styles.centerFill}>
          <ThemedText type="small" themeColor="textSecondary">
            Only managers can edit staff.
          </ThemedText>
        </View>
      ) : isLoading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator color={theme.tint} />
        </View>
      ) : notFound ? (
        <View style={styles.centerFill}>
          <ThemedText type="small" themeColor="textSecondary">
            Staff member not found.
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
              value={email}
              editable={false}
              hint="Email can't be changed."
            />
            <FormField
              label="Phone (optional)"
              placeholder="e.g. 09171234567"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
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
                {isSubmitting ? 'Saving...' : 'Save changes'}
              </ThemedText>
            </Pressable>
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
  whiteText: {
    color: '#FFFFFF',
  },
});
