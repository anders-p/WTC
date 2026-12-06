import { useQuery } from 'convex/react';
import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { api } from '../../convex/_generated/api';
import { GameRoster } from './game-roster';
import { LobbyButton } from './lobby-button';
import { Page } from './page';
import { RoleCard } from './role-card';
import { ThemedText } from './themed-text';

const noticeDuration = 8_000;

export function ActiveGame({ seatToken, notSaved, settingsChangedAt, onSettings }: {
  seatToken: string;
  notSaved: boolean;
  settingsChangedAt?: number;
  onSettings: () => void;
}) {
  const focused = useIsFocused();
  const assignment = useQuery(api.lobbies.myRole, { seatToken });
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
      {assignment === undefined && <ThemedText accessibilityLiveRegion="polite">Loading your role…</ThemedText>}
      {assignment === null && <ThemedText accessibilityRole="alert">Your role is unavailable.</ThemedText>}
      {assignment && focused && <RoleCard {...assignment} />}
      <GameRoster seatToken={seatToken} />
      <LobbyButton label="Game Settings" icon="settings" onPress={onSettings} />
    </Page>
  );
}
