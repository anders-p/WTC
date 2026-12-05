import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { LobbyForm } from '@/components/lobby-form';
import { useLobbySession } from '@/components/lobby-session-provider';

export default function LobbyFormRoute() {
  const { action } = useLocalSearchParams<{ action?: string }>();
  const { developerMode, enter } = useLobbySession();
  const router = useRouter();

  if (action === 'test' && __DEV__ && developerMode === undefined) return null;
  if (action !== 'create' && action !== 'join' && !(action === 'test' && developerMode)) return <Redirect href="/" />;
  return <LobbyForm action={action} onSubmit={(...args) => enter(action, ...args)} onComplete={() => router.replace('/lobby')} />;
}
