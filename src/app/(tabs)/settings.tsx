import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function SettingsScreen() {
  return (
    <PlaceholderScreen
      title="Settings"
      description="Manage your store profile, preferences, and account details."
      icon={{ ios: 'gearshape.fill', android: 'settings', web: 'settings' }}
      color="textSecondary"
    />
  );
}
