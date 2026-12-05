import { AppNavigation } from '@/components/app-navigation';
import { AppearanceProvider } from '@/components/appearance-provider';

export const unstable_settings = { initialRouteName: 'index' };

export default function RootLayout() {
  return (
    <AppearanceProvider>
      <AppNavigation />
    </AppearanceProvider>
  );
}
