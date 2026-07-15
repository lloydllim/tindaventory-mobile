import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing, withAlpha } from '@/constants/theme';
import { USER_ROLES, type UserRole } from '@/entities/models/user-role';
import { useTheme } from '@/hooks/use-theme';
import { ROLE_LABELS } from '@/interface-adapters/presenters/staff-presenter';

type RoleToggleProps = {
  value: UserRole;
  onChange: (role: UserRole) => void;
};

/** Three-button role picker used by the staff invite and edit forms. */
export function RoleToggle({ value, onChange }: RoleToggleProps) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <ThemedText type="smallBold">Role</ThemedText>
      <View style={styles.row}>
        {USER_ROLES.map((role) => {
          const active = value === role;
          return (
            <Pressable
              key={role}
              accessibilityRole="button"
              onPress={() => onChange(role)}
              style={[
                styles.option,
                { borderColor: active ? theme.tint : theme.border },
                active && { backgroundColor: withAlpha(theme.tint, 0.12) },
              ]}>
              <ThemedText
                type="small"
                themeColor={active ? 'tint' : 'textSecondary'}
                style={styles.optionLabel}>
                {ROLE_LABELS[role]}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  option: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: Spacing.two,
    borderWidth: 1,
    paddingHorizontal: Spacing.one,
  },
  optionLabel: {
    textAlign: 'center',
  },
});
