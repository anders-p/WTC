import { usePaginatedQuery } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { layout, radius, space } from '@/theme';
import { api } from '../../convex/_generated/api';
import { suspicionLabels } from '../../shared/player-notes';
import { useAppAppearance } from './appearance-provider';
import { PlayerNoteDialog } from './player-note-dialog';
import { RosterCard } from './roster-card';
import { ThemedText } from './themed-text';

const pageSize = 20;
type GamePlayer = FunctionReturnType<typeof api.lobbies.gameRoster>['page'][number];

export function GameRoster({ seatToken }: { seatToken: string }) {
  const { colors } = useAppAppearance();
  const [selected, setSelected] = useState<GamePlayer>();
  const { results, status, loadMore } = usePaginatedQuery(api.lobbies.gameRoster, { seatToken }, { initialNumItems: pageSize });
  return (
    <>
      <RosterCard title="Players" empty={!results.length}
        loading={status === 'LoadingFirstPage' ? 'initial' : status === 'LoadingMore' ? 'more' : false}
        onLoadMore={status === 'CanLoadMore' || status === 'LoadingMore' ? () => loadMore(pageSize) : undefined}>
        {results.map((player) => {
          const statusLabel = player.status === 'alive' ? 'Alive' : 'Dead';
          const suspicion = player.suspectedRole && `Suspected ${suspicionLabels[player.suspectedRole]}`;
          const tint = player.suspectedRole && colors.roleCard[player.suspectedRole];
          const badges = [
            ...(player.you ? [{ label: 'You', fill: colors.background, ink: colors.accent }] : []),
            ...(player.simulated ? [{ label: 'Simulated', fill: colors.background, ink: colors.muted }] : []),
            { label: statusLabel, ...colors.playerStatus[player.status] },
          ];
          const label = [player.username, ...badges.map((badge) => badge.label), suspicion].filter(Boolean).join(', ');
          return (
            <Pressable key={player._id} accessibilityRole="button" accessibilityLabel={label}
              accessibilityHint="Opens your private notes and suspicion" onPress={() => setSelected(player)}
              style={({ pressed }) => ({
                minHeight: layout.touchTarget, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
                borderRadius: radius.sm, borderCurve: 'continuous', marginBottom: space.xs,
                justifyContent: 'center', paddingVertical: space.xs, paddingHorizontal: space.sm,
                backgroundColor: tint ? tint.fill : pressed ? colors.tint : colors.surface,
                opacity: pressed && tint ? 0.8 : 1,
              })}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.xs }}>
                <ThemedText style={{ flexShrink: 1, color: tint ? tint.ink : colors.ink }}>{player.username}</ThemedText>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', flexShrink: 1, gap: space.xs }}>
                  {badges.map((badge) => (
                    <View key={badge.label} style={{
                      flexShrink: 1, paddingHorizontal: space.sm, paddingVertical: space.xs,
                      borderRadius: radius.full, backgroundColor: badge.fill,
                    }}>
                      <ThemedText variant="caption" style={{ color: badge.ink }}>{badge.label}</ThemedText>
                    </View>
                  ))}
                </View>
              </View>
            </Pressable>
          );
        })}
      </RosterCard>
      {selected && <PlayerNoteDialog key={selected._id} seatToken={seatToken} player={selected} onClose={() => setSelected(undefined)} />}
    </>
  );
}
