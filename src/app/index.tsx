import { GameMenu } from '@/components/game-menu';
import { LobbyGame } from '@/components/lobby-game';

export default function Game() {
  return process.env.EXPO_PUBLIC_CONVEX_URL ? <LobbyGame /> : <GameMenu />;
}
