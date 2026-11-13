import { Tabs } from 'expo-router';
import { useTheme } from '../../theme';

export default function TabsLayout() {
  const { colors } = useTheme();
  return <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }} tabBar={() => null}>
    <Tabs.Screen name="index" options={{ title: 'ANU' }} />
    <Tabs.Screen name="tasks" options={{ title: 'المهام' }} />
    <Tabs.Screen name="agents" options={{ title: 'الوكلاء' }} />
    <Tabs.Screen name="profile" options={{ title: 'الإعدادات' }} />
  </Tabs>;
}
