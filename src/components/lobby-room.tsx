import { useMutation, usePaginatedQuery } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import { ConvexError } from 'convex/values';
import { useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { api } from '../../convex/_generated/api';
import { startGameBlocker } from '../../shared/game-settings';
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
  lobby: Extract<FunctionReturnType<typeof api.lobbies.get>, { started: false }> | undefined;
  notSaved: boolean;
  leaveError?: string;
  onSettings: () => void;
}) {
  const { colors } = useAppAppearance();
  const { results, status, loadMore } = usePaginatedQuery(
    api.lobbies.roster, lobby ? { seatToken } : 'skip', { initialNumItems: pageSize },
  );
  const [shareFailed, setShareFailed] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string>();
  const start = useMutation(api.lobbies.start);
  const blocker = lobby && startGameBlocker(lobby.settings, lobby.playerCount);

  async function startGame() {
    if (!lobby?.organizer || blocker || starting) return;
    setStarting(true);
    setStartError(undefined);
    try {
      await start({ seatToken });
    } catch (err) {
      setStartError(err instanceof ConvexError && typeof err.data === 'string' ? err.data : 'Could not start the game. Try again.');
      setStarting(false);
    }
  }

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
            {blocker && <ThemedText tone="muted" accessibilityLiveRegion="polite">{blocker}</ThemedText>}
            {startError && <ThemedText tone="danger" accessibilityRole="alert">{startError}</ThemedText>}
            {lobby.organizer && (
              <LobbyButton label={starting ? 'Starting…' : 'Start Game'} primary disabled={starting || !!blocker} onPress={() => void startGame()} />
            )}
            <LobbyButton label="Game Settings" icon="settings" onPress={onSettings} />
          </View>
        </>
      )}
    </Page>
  );
}
