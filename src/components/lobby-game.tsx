import 'expo-sqlite/localStorage/install';
import { useMutation, useQuery } from 'convex/react';
import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { api } from '../../convex/_generated/api';
import { GameMenu } from './game-menu';
import { LobbyForm, type LobbyAction } from './lobby-form';
import { LobbyRoom } from './lobby-room';

export function LobbyGame({ backendUrl }: { backendUrl: string }) {
  const storageKey = `wtc.lobby-seat:${backendUrl}`;
  const [seatToken, setSeatToken] = useState(() => {
    try {
      return localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  });
  const [screen, setScreen] = useState<LobbyAction | 'menu' | 'room'>(seatToken ? 'room' : 'menu');
  const [notSaved, setNotSaved] = useState(false);
  const developerMode = useQuery(api.lobbies.developerMode, __DEV__ ? {} : 'skip');
  const create = useMutation(api.lobbies.create);
  const join = useMutation(api.lobbies.join);

  async function submit(username: string, code: string) {
    const token = randomUUID();
    if (screen === 'join') await join({ code, username, seatToken: token });
    else await create({ username, seatToken: token, test: screen === 'test' });
    try {
      localStorage.setItem(storageKey, token);
      setNotSaved(false);
    } catch {
      setNotSaved(true);
    }
    setSeatToken(token);
    setScreen('room');
  }

  function openMenu() {
    setScreen('menu');
  }

  function forgetSeat() {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // The stale seat cannot be used and will be replaced on the next successful join.
    }
    setSeatToken(null);
    openMenu();
  }

  if (screen === 'room' && seatToken) {
    return <LobbyRoom seatToken={seatToken} notSaved={notSaved} onBack={openMenu} onForget={forgetSeat} />;
  }
  if (screen === 'create' || screen === 'join' || screen === 'test') {
    return <LobbyForm action={screen} onSubmit={submit} onBack={openMenu} />;
  }
  return (
    <GameMenu
      onCreate={() => setScreen('create')}
      onJoin={() => setScreen('join')}
      onTest={developerMode ? () => setScreen('test') : undefined}
      onResume={seatToken ? () => setScreen('room') : undefined}
    />
  );
}
