import { usePaginatedQuery, useQuery } from 'convex/react';
import { useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { api } from '../../convex/_generated/api';
import { AppIcon } from './app-icon';
import { useAppAppearance } from './appearance-provider';
import { LobbyButton } from './lobby-button';
import { LobbyRosterCard } from './lobby-roster-card';
import { Page } from './page';
import { ThemedText } from './themed-text';
import { layout, radius, space, type } from '@/theme';

const pageSize = 20;

export function LobbyRoom({ seatToken, notSaved, onBack, onForget }: {
  seatToken: string;
  notSaved: boolean;
  onBack: () => void;
  onForget: () => void;
}) {
  const { colors } = useAppAppearance();
  const lobby = useQuery(api.lobbies.get, { seatToken });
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
      <ThemedText variant="title" accessibilityRole="header">{lobby?.test ? 'Test Lobby' : 'Lobby'}</ThemedText>
      {lobby === undefined && <ThemedText accessibilityLiveRegion="polite">Connecting to the lobby…</ThemedText>}
      {lobby === null && <ThemedText>This seat is no longer available. Create or join another lobby.</ThemedText>}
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
            viewerId={lobby.viewerId}
            loading={status === 'LoadingFirstPage' ? 'initial' : status === 'LoadingMore' ? 'more' : false}
            onLoadMore={status === 'CanLoadMore' || status === 'LoadingMore' ? () => loadMore(pageSize) : undefined}
          />
        </>
      )}
      <LobbyButton label="Game Menu" onPress={lobby === null ? onForget : onBack} />
    </Page>
  );
}
