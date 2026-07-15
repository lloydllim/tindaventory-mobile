import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session-provider';
import { AppHeader } from '@/components/app-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ElevatedShadow, Spacing, glowShadow, withAlpha } from '@/constants/theme';
import { useRefreshOnFocus } from '@/hooks/use-refresh-on-focus';
import { useTheme } from '@/hooks/use-theme';
import { listStaffController } from '@/interface-adapters/controllers/staff.controller';
import { queryKeys } from '@/lib/query-client';
import {
  ROLE_BADGE_COLORS,
  ROLE_LABELS,
  type StaffViewModel,
} from '@/interface-adapters/presenters/staff-presenter';

function StaffRow({ staff, onPress }: { staff: StaffViewModel; onPress: () => void }) {
  const theme = useTheme();
  const badgeColor = theme[ROLE_BADGE_COLORS[staff.role]];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [pressed && styles.pressed]}>
      <ThemedView type="backgroundElement" style={[styles.rowCard, ElevatedShadow, { borderColor: theme.border }]}>
        <View style={[styles.avatar, { backgroundColor: withAlpha(theme.tint, 0.12) }]}>
          <ThemedText type="smallBold" themeColor="tint">
            {staff.name.charAt(0).toUpperCase()}
          </ThemedText>
        </View>

        <View style={styles.rowBody}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {staff.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {staff.email}
          </ThemedText>
        </View>

        <View style={[styles.rolePill, { backgroundColor: withAlpha(badgeColor, 0.14) }]}>
          <ThemedText type="small" style={{ color: badgeColor }}>
            {ROLE_LABELS[staff.role]}
          </ThemedText>
        </View>
      </ThemedView>
    </Pressable>
  );
}

export default function StaffScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { currentUser } = useSession();

  const isManager = currentUser?.role === 'MANAGER';

  const staffQuery = useQuery({
    queryKey: queryKeys.staff,
    queryFn: listStaffController,
  });
  useRefreshOnFocus(staffQuery);

  const staff = staffQuery.data ?? [];
  const isLoading = staffQuery.isPending;
  const hasError = staffQuery.isError && staffQuery.data === undefined;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppHeader
        title="Staff"
        subtitle={isManager ? `${staff.length} member${staff.length === 1 ? '' : 's'}` : undefined}
      />

      {isLoading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator color={theme.tint} />
        </View>
      ) : hasError ? (
        <View style={styles.centerFill}>
          <ThemedText type="small" themeColor="danger">
            Something went wrong. Please try again.
          </ThemedText>
        </View>
      ) : !isManager || staff.length === 0 ? (
        <View style={styles.centerFill}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.emptyText}>
            {isManager ? 'No staff yet.' : 'No staff to show. Only managers can view the staff directory.'}
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={staff}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshing={staffQuery.isRefetching}
          onRefresh={() => staffQuery.refetch()}
          renderItem={({ item }) => (
            <StaffRow staff={item} onPress={() => router.push({ pathname: '/staff/[id]', params: { id: item.id } })} />
          )}
        />
      )}

      {isManager ? (
        <View style={[styles.fabWrap, { paddingBottom: Spacing.four }]}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/staff/new')}
            style={[styles.fab, glowShadow(theme.tint), { backgroundColor: theme.tint }]}>
            <SymbolView
              name={{ ios: 'person.badge.plus', android: 'person_add', web: 'person_add' }}
              tintColor="#FFFFFF"
              size={20}
            />
            <ThemedText type="smallBold" style={styles.whiteText}>
              Invite Staff
            </ThemedText>
          </Pressable>
        </View>
      ) : null}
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
    paddingHorizontal: Spacing.five,
  },
  emptyText: {
    textAlign: 'center',
  },
  listContent: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.three,
  },
  pressed: {
    opacity: 0.7,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1,
    padding: Spacing.three,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    gap: Spacing.half,
  },
  rolePill: {
    borderRadius: Spacing.five,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
  },
  fabWrap: {
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
  },
  fab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    alignSelf: 'stretch',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: Spacing.five,
  },
  whiteText: {
    color: '#FFFFFF',
  },
});
