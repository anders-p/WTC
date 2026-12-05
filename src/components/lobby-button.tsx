import { Pressable, StyleSheet, View } from 'react-native';
import { AppIcon, type IconName } from './app-icon';
import { useAppAppearance } from './appearance-provider';
import { ThemedText } from './themed-text';
import { layout, radius, space } from '@/theme';

export function LobbyButton({ label, accessibilityLabel, selected, onPress, icon, primary = false, disabled = false, compact = false }: {
  label: string;
  accessibilityLabel?: string;
  selected?: boolean;
  onPress: () => void;
  icon?: IconName;
  primary?: boolean;
  disabled?: boolean;
  compact?: boolean;
}) {
  const { colors } = useAppAppearance();
  const tone = disabled ? 'disabledInk' : 'accent';
  const frameStyle = (pressed: boolean) => ({
    borderRadius: radius.sm, borderCurve: 'continuous' as const,
    borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
    backgroundColor: disabled && primary ? colors.disabledFill : primary || selected || pressed ? colors.tint : 'transparent',
  });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm,
        minHeight: layout.touchTarget, minWidth: layout.touchTarget,
        padding: compact ? space.compact : space.md,
        ...(!compact && frameStyle(pressed)),
        opacity: pressed ? 0.8 : 1,
      })}
    >
      {({ pressed }) => (
        <>
          {compact && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { top: space.sm, bottom: space.sm }, frameStyle(pressed)]} />}
          {icon && <AppIcon name={icon} tone={tone} />}
          <ThemedText variant="label" tone={tone} style={{ flexShrink: 1, textAlign: 'center' }}>{selected ? `✓ ${label}` : label}</ThemedText>
        </>
      )}
    </Pressable>
  );
}
