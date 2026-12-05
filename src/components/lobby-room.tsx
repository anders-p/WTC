import { usePaginatedQuery } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import { useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { api } from '../../convex/_generated/api';
import { minimumPlayersForRoleBalance } from '../../shared/game-settings';
import { AppIcon } from './app-icon';
import { useAppAppearance } from './appearance-provider';
import { LobbyButton } from './lobby-button';
import { LobbyRosterCard } from './lobby-roster-card';
import { Page } from './page';
import { ThemedText } from './themed-text';
import { layout, radius, space, type } from '@/theme';

const pageSize = 20;

export function LobbyRoom({ seatToken, lobby, notSaved, leaveError, onSettings }: {
  seatToken: string;
  lobby: NonNullable<FunctionReturnType<typeof api.lobbies.get>> | undefined;
  notSaved: boolean;
  leaveError?: string;
  onSettings: () => void;
}) {
  const { colors } = useAppAppearance();
  const { results, status, loadMore } = usePaginatedQuery(
    api.lobbies.roster, lobby ? { seatToken } : 'skip', { initialNumItems: pageSize },
  );
  const [shareFailed, setShareFailed] = useState(false);

  async function shareCode(code: string) {
    setShareFailed(false);
    try {
      await Share.share({ message: `Join my Within the Collective lobby with code ${code}.` });
    } catch {
      setShareFailed(true);
    }
  }

  return (
    <Page>
      <ThemedText variant="title" accessibilityRole="header" style={{ textAlign: 'center' }}>{lobby?.test ? 'Test Lobby' : 'Lobby'}</ThemedText>
      {lobby === undefined && <ThemedText accessibilityLiveRegion="polite">Connecting to the lobby…</ThemedText>}
      {leaveError && <ThemedText tone="danger" accessibilityRole="alert">{leaveError}</ThemedText>}
      {lobby && (
        <>
          <View style={{ gap: space.xs }}>
            <ThemedText variant="eyebrow" tone="ornament" style={{ textAlign: 'center' }}>Join code</ThemedText>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View aria-hidden style={{ width: layout.touchTarget }} />
              <ThemedText variant="label" selectable style={{ flex: 1, textAlign: 'center', fontSize: type.title.fontSize, fontWeight: 'normal' }}>
                {lobby.code}
              </ThemedText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Share join code"
                onPress={() => void shareCode(lobby.code)}
                style={({ pressed }) => ({
                  width: layout.touchTarget, minHeight: layout.touchTarget,
                  alignItems: 'center', justifyContent: 'center',
                  borderRadius: radius.sm, borderCurve: 'continuous',
                  backgroundColor: pressed ? colors.tint : 'transparent',
                })}
              >
                <AppIcon name="share" size={22} />
              </Pressable>
            </View>
          </View>
          {shareFailed && <ThemedText accessibilityRole="alert">Could not open sharing. You can copy the join code above.</ThemedText>}
          {notSaved && <ThemedText accessibilityRole="alert">This device couldn’t save your seat. Reopening the app won’t restore it.</ThemedText>}
          <LobbyRosterCard
            players={results}
            joinedCount={lobby.playerCount}
            expectedCount={lobby.settings.expectedPlayerCount}
            viewerId={lobby.viewerId}
            loading={status === 'LoadingFirstPage' ? 'initial' : status === 'LoadingMore' ? 'more' : false}
            onLoadMore={status === 'CanLoadMore' || status === 'LoadingMore' ? () => loadMore(pageSize) : undefined}
          />
          <View style={{ gap: space.sm }}>
            {lobby.settings.expectedPlayerCount < minimumPlayersForRoleBalance(lobby.settings) && (
              <ThemedText tone="danger">The role split needs attention in Game Settings.</ThemedText>
            )}
            <LobbyButton label="Game Settings" icon="settings" onPress={onSettings} />
          </View>
        </>
      )}
    </Page>
  );
}
