import { useIsFocused, usePreventRemove, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { LobbyRoom } from '@/components/lobby-room';
import { useLobbySession } from '@/components/lobby-session-provider';

export default function LobbyRoute() {
  const { seatToken, lobby, notSaved, leave } = useLobbySession();
  const router = useRouter();
  const focused = useIsFocused();
  const confirming = useRef(false);
  const [leaveError, setLeaveError] = useState<string>();

  const allowNavigation = usePreventRemove(!!seatToken && !lobby?.started, () => {
    if (!lobby || lobby.started || confirming.current) return;
    confirming.current = true;
    const title = lobby.organizer ? 'End Lobby' : 'Leave Lobby';
    const message = lobby.organizer
      ? 'Ending the lobby removes everyone and their seats.'
      : 'Leaving the lobby gives up your seat. You can rejoin with the lobby code.';
    const cancel = () => { confirming.current = false; };
    async function confirm() {
      setLeaveError(undefined);
      try {
        await leave();
      } catch {
        setLeaveError('Could not leave the lobby. Please try again.');
      } finally {
        cancel();
      }
    }
    if (Platform.OS === 'web') {
      if (window.confirm(`${title}?\n\n${message}`)) void confirm();
      else cancel();
    } else {
      Alert.alert(`${title}?`, message, [
        { text: 'Cancel', style: 'cancel', onPress: cancel },
        { text: title, style: 'destructive', onPress: () => void confirm() },
      ], { cancelable: true, onDismiss: cancel });
    }
  });

  useEffect(() => {
    if (focused && (!seatToken || lobby?.started)) {
      allowNavigation();
      router.dismissTo('/');
    }
  }, [allowNavigation, focused, lobby?.started, router, seatToken]);

  if (!seatToken || lobby === null || lobby?.started) return null;
  return <LobbyRoom seatToken={seatToken} lobby={lobby} notSaved={notSaved} leaveError={leaveError}
    onSettings={() => router.push('/game-settings')} />;
}
