import 'expo-sqlite/localStorage/install';
import { createContext, use, useState, type PropsWithChildren } from 'react';
import { useColorScheme } from 'react-native';
import { palettes } from '@/theme';

export type AppearancePreference = 'system' | 'light' | 'dark';
const storageKey = 'wtc.appearance';

function readPreference(): AppearancePreference {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  } catch {
    return 'system';
  }
}

const AppearanceContext = createContext<{
  preference: AppearancePreference;
  setPreference: (next: AppearancePreference) => boolean;
  dark: boolean;
  colors: (typeof palettes)['light'];
} | null>(null);

export function AppearanceProvider({ children }: PropsWithChildren) {
  const [preference, updatePreference] = useState(readPreference);
  const systemScheme = useColorScheme();
  const dark = (preference === 'system' ? systemScheme : preference) === 'dark';

  function setPreference(next: AppearancePreference) {
    try {
      localStorage.setItem(storageKey, next);
      updatePreference(next);
      return true;
    } catch {
      return false;
    }
  }

  return (
    <AppearanceContext value={{ preference, setPreference, dark, colors: palettes[dark ? 'dark' : 'light'] }}>
      {children}
    </AppearanceContext>
  );
}

export function useAppAppearance() {
  const appearance = use(AppearanceContext);
  if (!appearance) throw new Error('AppearanceProvider is missing.');
  return appearance;
}
