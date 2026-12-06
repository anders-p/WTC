import { useMutation } from 'convex/react';
import { useIsFocused, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { api } from '../../convex/_generated/api';
import { GameSettings } from '@/components/game-settings';
import { useLobbySession } from '@/components/lobby-session-provider';

export default function GameSettingsRoute() {
  const { seatToken, lobby, simulatedPlayer } = useLobbySession();
  const updateSettings = useMutation(api.lobbies.updateSettings);
  const router = useRouter();
  const focused = useIsFocused();

  useEffect(() => {
    if (focused && !seatToken) router.dismissTo('/');
  }, [focused, router, seatToken]);

  if (!lobby || !seatToken) return null;
  return <GameSettings key={String(lobby.started)} settings={lobby.settings} joinedCount={lobby.playerCount}
    started={lobby.started} onComplete={() => router.back()}
    onSave={lobby.organizer && !simulatedPlayer ? async (settings) => { await updateSettings({ seatToken, settings }); } : undefined} />;
}
