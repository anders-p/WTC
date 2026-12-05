import { useIsFocused, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { GameMenu } from './game-menu';
import { useLobbySession } from './lobby-session-provider';
import { Page } from './page';
import { ThemedText } from './themed-text';

export function LobbyGame() {
  const { seatToken, lobby, developerMode, ended } = useLobbySession();
  const router = useRouter();
  const focused = useIsFocused();

  useEffect(() => {
    if (focused && seatToken && lobby) router.push('/lobby');
  }, [focused, lobby, router, seatToken]);

  if (seatToken) return <Page><ThemedText accessibilityLiveRegion="polite">Connecting to the lobby…</ThemedText></Page>;

  return (
    <GameMenu
      onCreate={() => router.push({ pathname: '/lobby-form', params: { action: 'create' } })}
      onJoin={() => router.push({ pathname: '/lobby-form', params: { action: 'join' } })}
      onTest={developerMode ? () => router.push({ pathname: '/lobby-form', params: { action: 'test' } }) : undefined}
      notice={ended ? 'The organizer ended the lobby.' : undefined}
    />
  );
}
