import { useQuery } from 'convex/react';
import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import { GameRoster } from './game-roster';
import { LobbyButton } from './lobby-button';
import { Page } from './page';
import { RoleCard } from './role-card';
import { ThemedText } from './themed-text';

const noticeDuration = 8_000;

type SimulatedSeat = { _id: Id<'lobbyPlayers'>; username: string };

export function ActiveGame({ seatToken, notSaved, settingsChangedAt, simulatedPlayer, returnSeatId, onSwitchSeat, onSettings }: {
  seatToken: string;
  notSaved: boolean;
  settingsChangedAt?: number;
  simulatedPlayer?: SimulatedSeat;
  returnSeatId?: Id<'lobbyPlayers'>;
  onSwitchSeat?: (player?: SimulatedSeat) => void;
  onSettings: () => void;
}) {
  const focused = useIsFocused();
  const activeSeatKey = simulatedPlayer?._id ?? 'own-seat';
  const gameSeat = { seatToken, simulatedPlayerId: simulatedPlayer?._id };
  const assignment = useQuery(api.lobbies.myRole, gameSeat);
  const [seenChange, setSeenChange] = useState(settingsChangedAt);
  const showNotice = focused && settingsChangedAt !== undefined && settingsChangedAt !== seenChange;

  useEffect(() => {
    if (!showNotice) return;
    const timeout = setTimeout(() => setSeenChange(settingsChangedAt), noticeDuration);
    return () => clearTimeout(timeout);
  }, [settingsChangedAt, showNotice]);

  return (
    <Page>
      {notSaved && <ThemedText accessibilityRole="alert">This device couldn’t save your seat. Reopening the app won’t restore it.</ThemedText>}
      {showNotice && <ThemedText accessibilityLiveRegion="polite">Game Settings changed. The new rules apply to the next Voting Session.</ThemedText>}
      {simulatedPlayer && (
        <ThemedText variant="label" accessibilityLiveRegion="polite">Playing as {simulatedPlayer.username}</ThemedText>
      )}
      {assignment === undefined && <ThemedText accessibilityLiveRegion="polite">Loading your role…</ThemedText>}
      {assignment === null && <ThemedText accessibilityRole="alert">Your role is unavailable.</ThemedText>}
      {assignment && focused && <RoleCard key={`role:${activeSeatKey}`} {...assignment} />}
      <GameRoster key={`roster:${activeSeatKey}`} gameSeat={gameSeat} returnSeatId={returnSeatId} onSwitchSeat={onSwitchSeat} />
      <LobbyButton label="Game Settings" icon="settings" onPress={onSettings} />
    </Page>
  );
}
