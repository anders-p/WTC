import { StyleSheet, View } from 'react-native';
import { radius, space } from '@/theme';
import { useAppAppearance } from './appearance-provider';
import { RosterCard } from './roster-card';
import { ThemedText } from './themed-text';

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
    <RosterCard title={`Players (${joinedCount}/${expectedCount})`}
      accessibilityLabel={`Players: ${joinedCount} joined, ${expectedCount} expected`}
      empty={!players.length} loading={loading} onLoadMore={onLoadMore}>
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
    </RosterCard>
  );
}
