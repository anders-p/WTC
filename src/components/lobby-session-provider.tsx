import 'expo-sqlite/localStorage/install';
import { useMutation, useQuery } from 'convex/react';
import { randomUUID } from 'expo-crypto';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import type { LobbyAction } from './lobby-form';

export function LobbySessionProvider({ backendUrl, children }: { backendUrl: string; children: ReactNode }) {
  return <LobbySessionContext.Provider value={useSession(backendUrl)}>{children}</LobbySessionContext.Provider>;
}

function useSession(backendUrl: string) {
  const storageKey = `wtc.lobby-seat:${backendUrl}`;
  const [seatToken, setSeatToken] = useState(() => {
    try {
      return localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  });
  const [selectedSeat, setSelectedSeat] = useState<{ _id: Id<'lobbyPlayers'>; username: string }>();
  const [notSaved, setNotSaved] = useState(false);
  const [ended, setEnded] = useState(false);
  const leaving = useRef(false);
  const lobby = useQuery(api.lobbies.get, seatToken ? { seatToken } : 'skip');
  const developerMode = useQuery(api.lobbies.developerMode, __DEV__ ? {} : 'skip');
  const create = useMutation(api.lobbies.create);
  const join = useMutation(api.lobbies.join);
  const releaseSeat = useMutation(api.lobbies.leave);

  useEffect(() => {
    if (!seatToken || lobby !== null || leaving.current) return;
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // The server no longer accepts this seat even if storage can't be cleared.
    }
    setSeatToken(null);
    setSelectedSeat(undefined);
    setEnded(true);
  }, [lobby, seatToken, storageKey]);

  async function enter(action: LobbyAction, username: string, code: string, simulatedPlayerCount?: number) {
    const token = randomUUID();
    if (action === 'join') await join({ code, username, seatToken: token });
    else await create({ username, seatToken: token, test: action === 'test', simulatedPlayerCount });
    try {
      localStorage.setItem(storageKey, token);
      setNotSaved(false);
    } catch {
      setNotSaved(true);
    }
    setEnded(false);
    setSeatToken(token);
  }

  async function leave() {
    if (!seatToken || leaving.current) return;
    leaving.current = true;
    try {
      await releaseSeat({ seatToken });
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // The server already invalidated the seat.
      }
      setSeatToken(null);
    } finally {
      leaving.current = false;
    }
  }

  const canSwitchSeats = developerMode && lobby?.started && lobby.test && lobby.organizer;
  return {
    seatToken, lobby, developerMode, notSaved, ended, enter, leave,
    simulatedPlayer: canSwitchSeats ? selectedSeat : undefined,
    switchSeat: canSwitchSeats ? setSelectedSeat : undefined,
  };
}

const LobbySessionContext = createContext<ReturnType<typeof useSession> | null>(null);

export function useLobbySession() {
  const session = useContext(LobbySessionContext);
  if (!session) throw new Error('Lobby screens require a lobby session.');
  return session;
}
