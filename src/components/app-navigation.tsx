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

export function AppNavigation({ lobbiesEnabled = false }: { lobbiesEnabled?: boolean }) {
  const { dark, colors } = useAppAppearance();
  const path = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const baseTheme = dark ? DarkTheme : DefaultTheme;
  const appPage = path === '/rules' || path === '/settings';

  function selectSection(section: AppSection) {
    if (section === '/') {
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } else if (appPage) router.replace(section);
    else router.push(section);
  }

  const openDrawer = () => <MenuButton onPress={() => setDrawerOpen(true)} />;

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
        headerBackButtonDisplayMode: 'minimal',
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { color: colors.ink, ...type.label },
        contentStyle: { backgroundColor: colors.background },
      }}>
        <Stack.Screen name="index" options={{ title: 'Game', headerLeft: () => <View style={{ marginRight: space.xs }}>{openDrawer()}</View> }} />
        <Stack.Protected guard={lobbiesEnabled}>
          <Stack.Screen name="lobby-form" options={{ title: 'Game' }} />
          <Stack.Screen name="lobby" options={{ title: 'Lobby', headerRight: openDrawer }} />
          <Stack.Screen name="game-settings" options={{ title: 'Game Settings' }} />
        </Stack.Protected>
        <Stack.Screen name="rules" options={{ title: 'Rules', headerRight: openDrawer }} />
        <Stack.Screen name="settings" options={{ title: 'Settings', headerRight: openDrawer }} />
      </Stack>
      {drawerOpen && <AppDrawer currentPath={appPage ? path : '/'} onSelect={selectSection} onClose={() => setDrawerOpen(false)} />}
    </ThemeProvider>
  );
}
