import { Pressable, StyleSheet, View } from 'react-native';
import { AppIcon } from '@/components/app-icon';
import { useAppAppearance } from '@/components/appearance-provider';
import { Page } from '@/components/page';
import { ThemedText } from '@/components/themed-text';
import { layout, radius, space } from '@/theme';

const lobbyActions = [
  { label: 'Create Lobby', icon: 'create', primary: true },
  { label: 'Join Lobby', icon: 'join', primary: false },
] as const;

export default function Game() {
  const { colors } = useAppAppearance();

  return (
    <Page contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: space.xl }}>
      <View style={{
        alignItems: 'center',
        gap: space.lg,
        paddingVertical: space.xl,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: colors.line,
      }}>
        <View aria-hidden style={{
          width: 76,
          height: 76,
          borderRadius: radius.full,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.ornament,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <View style={{
            position: 'absolute',
            width: 44,
            height: 44,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: colors.line,
            transform: [{ rotate: '45deg' }],
          }} />
          <AppIcon name="game" tone="ornament" size={26} />
        </View>
        <View style={{ alignItems: 'center', gap: space.sm }}>
          <ThemedText variant="eyebrow" tone="ornament" style={{ textAlign: 'center' }}>
            A social deduction game
          </ThemedText>
          <ThemedText variant="display" accessibilityRole="header" style={{ textAlign: 'center' }}>
            {'Within the\nCollective'}
          </ThemedText>
        </View>
        <ThemedText tone="muted" style={{ textAlign: 'center', maxWidth: 300 }}>
          Gather your friends, keep your role secret, and decide who can be trusted.
        </ThemedText>
      </View>
      <View style={{ gap: space.compact }}>
        {lobbyActions.map(({ label, icon, primary }) => (
          <Pressable
            key={label}
            disabled
            accessibilityRole="button"
            accessibilityState={{ disabled: true }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: space.sm,
              minHeight: layout.touchTarget,
              padding: space.md,
              borderRadius: radius.sm,
              borderCurve: 'continuous',
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: colors.line,
              backgroundColor: primary ? colors.disabledFill : 'transparent',
            }}
          >
            <AppIcon name={icon} tone="disabledInk" />
            <ThemedText variant="label" tone="disabledInk" style={{ flexShrink: 1, textAlign: 'center' }}>
              {label}
            </ThemedText>
          </Pressable>
        ))}
      </View>
    </Page>
  );
}
