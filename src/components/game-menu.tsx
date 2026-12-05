import { StyleSheet, View } from 'react-native';
import { AppIcon } from './app-icon';
import { useAppAppearance } from './appearance-provider';
import { LobbyButton } from './lobby-button';
import { Page } from './page';
import { ThemedText } from './themed-text';
import { radius, space } from '@/theme';

export function GameMenu({ onCreate, onJoin, onTest, notice }: {
  onCreate?: () => void;
  onJoin?: () => void;
  onTest?: () => void;
  notice?: string;
}) {
  const { colors } = useAppAppearance();

  return (
    <Page contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: space.xl }}>
      <View style={{
        alignItems: 'center', gap: space.lg, paddingVertical: space.xl,
        borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
      }}>
        <View aria-hidden style={{
          width: 76, height: 76, borderRadius: radius.full, borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.ornament, alignItems: 'center', justifyContent: 'center',
        }}>
          <View style={{
            position: 'absolute', width: 44, height: 44, borderWidth: StyleSheet.hairlineWidth,
            borderColor: colors.line, transform: [{ rotate: '45deg' }],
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
        {notice && <ThemedText accessibilityRole="alert" accessibilityLiveRegion="polite">{notice}</ThemedText>}
        <LobbyButton label="Create Lobby" icon="create" primary disabled={!onCreate} onPress={() => onCreate?.()} />
        <LobbyButton label="Join Lobby" icon="join" disabled={!onJoin} onPress={() => onJoin?.()} />
        {onTest && <LobbyButton label="Developer Mode" onPress={onTest} />}
        {!onCreate && <ThemedText tone="muted">Lobby play requires a Convex connection.</ThemedText>}
      </View>
    </Page>
  );
}
