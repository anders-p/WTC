import { ConvexProvider, ConvexReactClient } from 'convex/react';
import { AppNavigation } from '@/components/app-navigation';
import { AppearanceProvider } from '@/components/appearance-provider';
import { LobbySessionProvider } from '@/components/lobby-session-provider';

const backendUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
const convex = backendUrl ? new ConvexReactClient(backendUrl) : null;

export const unstable_settings = { initialRouteName: 'index' };

export default function RootLayout() {
  return (
    <AppearanceProvider>
      {convex && backendUrl ? (
        <ConvexProvider client={convex}>
          <LobbySessionProvider backendUrl={backendUrl}><AppNavigation lobbiesEnabled /></LobbySessionProvider>
        </ConvexProvider>
      ) : <AppNavigation />}
    </AppearanceProvider>
  );
}
