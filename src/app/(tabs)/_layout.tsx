import { Redirect, Tabs } from 'expo-router';

import { Icon, type IconName } from '@/components/icon';
import { C } from '@/constants/theme';
import { useProfile } from '@/lib/store';

function icon(name: IconName) {
  return function TabIcon({ color }: { color: unknown }) {
    return <Icon name={name} size={27} color={String(color)} />;
  };
}

export default function TabLayout() {
  const { onboarded } = useProfile();
  if (!onboarded) return <Redirect href="/welcome" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: C.text,
        tabBarInactiveTintColor: '#77777E',
        tabBarStyle: { backgroundColor: C.bg, borderTopWidth: 0, elevation: 0 },
        tabBarItemStyle: { justifyContent: 'center' },
        sceneStyle: { backgroundColor: C.bg },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Caméra', tabBarAccessibilityLabel: 'Caméra', tabBarIcon: icon('camera') }} />
      <Tabs.Screen name="closet" options={{ title: 'Placard', tabBarAccessibilityLabel: 'Placard', tabBarIcon: icon('closet') }} />
      <Tabs.Screen name="composer" options={{ title: 'Tenues', tabBarAccessibilityLabel: 'Tenues', tabBarIcon: icon('compose') }} />
      <Tabs.Screen name="looks" options={{ title: 'Looks', tabBarAccessibilityLabel: 'Looks gardés', tabBarIcon: icon('heart') }} />
    </Tabs>
  );
}
