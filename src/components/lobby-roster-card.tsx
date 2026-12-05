import { ScrollView, StyleSheet, View } from 'react-native';
import { radius, space, type } from '@/theme';
import { AppIcon } from './app-icon';
import { useAppAppearance } from './appearance-provider';
import { LobbyButton } from './lobby-button';
import { ThemedText } from './themed-text';

const rosterHeight = 6 * (type.caption.lineHeight + 2 * space.xs + 2 * space.compact);

type RosterPlayer = {
  _id: string;
  username: string;
  organizer: boolean;
  simulated: boolean;
};

export function LobbyRosterCard({ players, joinedCount, expectedCount, viewerId, loading, onLoadMore }: {
  players: RosterPlayer[];
  joinedCount: number;
  expectedCount: number;
  viewerId: string;
  loading: 'initial' | 'more' | false;
  onLoadMore?: () => void;
}) {
  const { colors } = useAppAppearance();
  const divider = { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line };

  return (
    <View style={{
      paddingHorizontal: space.md,
      borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
      borderRadius: radius.md, borderCurve: 'continuous', backgroundColor: colors.surface,
    }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.compact, paddingVertical: space.md }}>
        <View style={{ padding: space.sm, borderRadius: radius.sm, backgroundColor: colors.tint }}>
          <AppIcon name="game" size={18} />
        </View>
        <ThemedText variant="heading" accessibilityRole="header" accessibilityLabel={`Players: ${joinedCount} joined, ${expectedCount} expected`} style={{ flex: 1 }}>
          Players ({joinedCount}/{expectedCount})
        </ThemedText>
      </View>
      <ScrollView
        nestedScrollEnabled
        showsVerticalScrollIndicator
        alwaysBounceVertical={false}
        style={{ height: rosterHeight, flexGrow: 0, flexShrink: 0 }}
      >
        <View accessibilityLiveRegion="polite">
          {players.length === 0 && (
            <ThemedText tone="muted" style={{ ...divider, paddingVertical: space.compact }}>
              {loading === 'initial' ? 'Loading players…' : 'No players yet.'}
            </ThemedText>
          )}
          {players.map(({ _id, username, organizer, simulated }) => {
            const badges = [organizer && 'Organizer', _id === viewerId && 'You', simulated && 'Simulated'];
            return (
              <View key={_id} style={{
                ...divider, paddingVertical: space.compact, flexDirection: 'row', flexWrap: 'wrap',
                alignItems: 'center', justifyContent: 'space-between', columnGap: space.compact, rowGap: space.xs,
              }}>
                <ThemedText style={{ flexShrink: 1 }}>{username}</ThemedText>
                {badges.some(Boolean) && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', flexShrink: 1, gap: space.xs }}>
                    {badges.map((badge) => badge && (
                      <ThemedText key={badge} variant="caption" tone={badge === 'You' ? 'accent' : 'muted'} style={{
                        paddingHorizontal: space.sm, paddingVertical: space.xs, borderRadius: radius.sm,
                        borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
                        backgroundColor: badge === 'You' ? colors.tint : colors.background,
                      }}>
                        {badge}
                      </ThemedText>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
        </View>
        {onLoadMore && (
          <View style={{ ...divider, paddingVertical: space.compact }}>
            <LobbyButton label={loading === 'more' ? 'Loading players…' : 'Show More Players'}
              onPress={onLoadMore} disabled={loading === 'more'} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}
