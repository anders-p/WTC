import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { View } from 'react-native';
import { useAppAppearance } from './appearance-provider';

const symbols = {
  menu: { ios: 'line.3.horizontal', android: 'menu', web: 'menu' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  game: { ios: 'person.2', android: 'group', web: 'group' },
  play: { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' },
  rules: { ios: 'book', android: 'menu_book', web: 'menu_book' },
  settings: { ios: 'gearshape', android: 'settings', web: 'settings' },
  create: { ios: 'plus', android: 'add', web: 'add' },
  join: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
  share: { ios: 'square.and.arrow.up', android: 'share', web: 'share' },
  kills: { ios: 'moon', android: 'dark_mode', web: 'dark_mode' },
  voting: { ios: 'checkmark.circle', android: 'how_to_vote', web: 'how_to_vote' },
  exile: { ios: 'door.left.hand.open', android: 'logout', web: 'logout' },
  winners: { ios: 'flag', android: 'flag', web: 'flag' },
  system: { ios: 'iphone', android: 'smartphone', web: 'smartphone' },
  light: { ios: 'sun.max', android: 'light_mode', web: 'light_mode' },
} satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof symbols;

export function AppIcon({
  name,
  size = 20,
  tone = 'accent',
}: {
  name: IconName;
  size?: number;
  tone?: 'ink' | 'accent' | 'ornament' | 'disabledInk';
}) {
  const { colors } = useAppAppearance();
  return (
    <View aria-hidden style={{ width: size, height: size }}>
      <SymbolView name={symbols[name]} size={size} tintColor={colors[tone]} />
    </View>
  );
}
