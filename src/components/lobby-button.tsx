import { Pressable, StyleSheet } from 'react-native';
import { AppIcon, type IconName } from './app-icon';
import { useAppAppearance } from './appearance-provider';
import { ThemedText } from './themed-text';
import { layout, radius, space } from '@/theme';

export function LobbyButton({ label, onPress, icon, primary = false, disabled = false }: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  primary?: boolean;
  disabled?: boolean;
}) {
  const { colors } = useAppAppearance();
  const tone = disabled ? 'disabledInk' : 'accent';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm,
        minHeight: layout.touchTarget, padding: space.md, borderRadius: radius.sm, borderCurve: 'continuous',
        borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
        backgroundColor: disabled && primary ? colors.disabledFill : primary || pressed ? colors.tint : 'transparent',
        opacity: pressed ? 0.8 : 1,
      })}
    >
      {icon && <AppIcon name={icon} tone={tone} />}
      <ThemedText variant="label" tone={tone} style={{ flexShrink: 1, textAlign: 'center' }}>{label}</ThemedText>
    </Pressable>
  );
}
