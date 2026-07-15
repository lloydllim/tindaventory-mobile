import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session-provider';
import { AppHeader } from '@/components/app-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { CardShadow, Spacing, withAlpha } from '@/constants/theme';
import { useRefreshOnFocus } from '@/hooks/use-refresh-on-focus';
import { useTheme } from '@/hooks/use-theme';
import { deleteStaffController, getStaffController } from '@/interface-adapters/controllers/staff.controller';
import {
  ROLE_BADGE_COLORS,
  ROLE_LABELS,
} from '@/interface-adapters/presenters/staff-presenter';
import { queryKeys } from '@/lib/query-client';

function DetailRow({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.detailRow, { borderColor: theme.border }]}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="default" style={styles.detailValue} numberOfLines={1}>
        {value}
      </ThemedText>
    </View>
  );
}

export default function StaffDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const router = useRouter();
  const { currentUser } = useSession();
  const queryClient = useQueryClient();
  const [isDeleting, setIsDeleting] = useState(false);

  const isManager = currentUser?.role === 'MANAGER';

  const staffQuery = useQuery({
    queryKey: queryKeys.staffMember(id),
    queryFn: () => getStaffController(id),
  });
  useRefreshOnFocus(staffQuery);

  const staff = staffQuery.data ?? null;
  const isLoading = staffQuery.isPending;
  const notFound = staffQuery.data === null || staffQuery.isError;

  function confirmDelete() {
    if (!staff) return;
    Alert.alert('Delete staff member', 'Delete this staff member? This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: handleDelete },
    ]);
  }

  async function handleDelete() {
    if (!staff) return;
    setIsDeleting(true);
    const result = await deleteStaffController(staff.id);
    setIsDeleting(false);
    if (result.success) {
      queryClient.removeQueries({ queryKey: queryKeys.staffMember(staff.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.staff });
      router.back();
    } else {
      Alert.alert('Could not delete staff member', result.message ?? 'Something went wrong. Please try again.');
    }
  }

  const badgeColor = staff ? theme[ROLE_BADGE_COLORS[staff.role]] : theme.tint;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppHeader title={staff?.name ?? 'Staff'} />

      {isLoading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator color={theme.tint} />
        </View>
      ) : notFound || !staff ? (
        <View style={styles.centerFill}>
          <ThemedText type="small" themeColor="textSecondary">
            Staff member not found.
          </ThemedText>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.profileRow}>
            <View style={[styles.avatar, { backgroundColor: withAlpha(theme.tint, 0.12) }]}>
              <ThemedText type="heading" themeColor="tint">
                {staff.name.charAt(0).toUpperCase()}
              </ThemedText>
            </View>
            <View style={styles.profileBody}>
              <ThemedText type="heading" numberOfLines={1}>
                {staff.name}
              </ThemedText>
              <View style={[styles.rolePill, { backgroundColor: withAlpha(badgeColor, 0.14) }]}>
                <ThemedText type="small" style={{ color: badgeColor }}>
                  {ROLE_LABELS[staff.role]}
                </ThemedText>
              </View>
            </View>
          </View>

          <ThemedView type="backgroundElement" style={[styles.detailCard, CardShadow, { borderColor: theme.border }]}>
            <DetailRow label="Email" value={staff.email} />
            <DetailRow label="Phone" value={staff.phone ?? '—'} />
            <DetailRow label="Role" value={ROLE_LABELS[staff.role]} />
          </ThemedView>

          {isManager ? (
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/staff/[id]/edit', params: { id: staff.id } })}
                style={[styles.actionButton, { backgroundColor: theme.tint }]}>
                <ThemedText type="smallBold" style={styles.whiteText}>
                  Edit
                </ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={isDeleting}
                onPress={confirmDelete}
                style={[styles.actionButton, styles.deleteButton, { borderColor: theme.danger }]}>
                <ThemedText type="smallBold" themeColor="danger">
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </ThemedText>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: Spacing.four,
    gap: Spacing.four,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileBody: {
    flex: 1,
    gap: Spacing.one,
  },
  rolePill: {
    alignSelf: 'flex-start',
    borderRadius: Spacing.five,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
  },
  detailCard: {
    borderRadius: Spacing.four,
    borderWidth: 1,
    overflow: 'hidden',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  detailValue: {
    flexShrink: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: Spacing.two,
  },
  deleteButton: {
    borderWidth: 1,
  },
  whiteText: {
    color: '#FFFFFF',
  },
});
