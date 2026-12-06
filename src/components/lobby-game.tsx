import { useIsFocused, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ActiveGame } from './active-game';
import { GameMenu } from './game-menu';
import { useLobbySession } from './lobby-session-provider';
import { Page } from './page';
import { ThemedText } from './themed-text';

export function LobbyGame() {
  const { seatToken, lobby, developerMode, ended, notSaved, simulatedPlayer, switchSeat } = useLobbySession();
  const router = useRouter();
  const focused = useIsFocused();

  useEffect(() => {
    if (focused && seatToken && lobby && !lobby.started) router.push('/lobby');
  }, [focused, lobby, router, seatToken]);

  if (seatToken && lobby?.started) {
    return <ActiveGame seatToken={seatToken} notSaved={notSaved} settingsChangedAt={lobby.settingsChangedAt}
      simulatedPlayer={simulatedPlayer} returnSeatId={simulatedPlayer ? lobby.viewerId : undefined}
      onSwitchSeat={switchSeat} onSettings={() => router.push('/game-settings')} />;
  }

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
