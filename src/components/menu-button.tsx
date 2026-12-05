import { Pressable } from 'react-native';
import { layout, radius } from '@/theme';
import { useAppAppearance } from './appearance-provider';
import { AppIcon } from './app-icon';

export function MenuButton({ close = false, onPress }: { close?: boolean; onPress: () => void }) {
  const { colors } = useAppAppearance();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={close ? 'Close navigation menu' : 'Open navigation menu'}
      onPress={onPress}
      style={({ pressed }) => ({
        minWidth: layout.touchTarget,
        minHeight: layout.touchTarget,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.sm,
        borderCurve: 'continuous',
        backgroundColor: pressed ? colors.tint : 'transparent',
      })}
    >
      <AppIcon name={close ? 'close' : 'menu'} tone="ink" />
    </Pressable>
  );
}
