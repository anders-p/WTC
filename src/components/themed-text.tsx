import { Text, type TextProps } from 'react-native';
import { type } from '@/theme';
import { useAppAppearance } from './appearance-provider';

export function ThemedText({
  variant = 'body',
  tone = 'ink',
  style,
  ...props
}: TextProps & {
  variant?: keyof typeof type;
  tone?: 'ink' | 'muted' | 'accent' | 'ornament' | 'disabledInk' | 'danger';
}) {
  const { colors } = useAppAppearance();
  return <Text {...props} style={[type[variant], { color: colors[tone] }, style]} />;
}
