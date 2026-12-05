import { ConvexProvider, ConvexReactClient } from 'convex/react';
import { GameMenu } from '@/components/game-menu';
import { LobbyGame } from '@/components/lobby-game';

const backendUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
const convex = backendUrl ? new ConvexReactClient(backendUrl) : null;

export default function Game() {
  if (!convex || !backendUrl) return <GameMenu />;
  return (
    <ConvexProvider client={convex}>
      <LobbyGame backendUrl={backendUrl} />
    </ConvexProvider>
  );
}
