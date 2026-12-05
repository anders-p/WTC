import { usePathname, useRouter } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { View } from 'react-native';
import { space, type } from '@/theme';
import { AppDrawer, type AppSection } from './app-drawer';
import { useAppAppearance } from './appearance-provider';
import { MenuButton } from './menu-button';

export function AppNavigation() {
  const { dark, colors } = useAppAppearance();
  const path = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const baseTheme = dark ? DarkTheme : DefaultTheme;

  function selectSection(section: AppSection) {
    if (section === '/') router.dismissTo('/');
    else if (path === '/') router.push(section);
    else router.replace(section);
  }

  return (
    <ThemeProvider value={{
      ...baseTheme,
      colors: {
        ...baseTheme.colors,
        background: colors.background,
        card: colors.surface,
        primary: colors.accent,
        text: colors.ink,
        border: colors.line,
      },
    }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{
        animation: 'none',
        headerBackVisible: false,
        headerLeft: () => (
          <View style={{ marginRight: space.xs }}>
            <MenuButton onPress={() => setDrawerOpen(true)} />
          </View>
        ),
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { color: colors.ink, ...type.label },
        contentStyle: { backgroundColor: colors.background },
      }}>
        <Stack.Screen name="index" options={{ title: 'Game' }} />
        <Stack.Screen name="rules" options={{ title: 'Rules' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
      {drawerOpen && <AppDrawer currentPath={path} onSelect={selectSection} onClose={() => setDrawerOpen(false)} />}
    </ThemeProvider>
  );
}
