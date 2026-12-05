import { ScrollView, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { layout, space } from '@/theme';

export function Page({ contentContainerStyle, ...props }: ScrollViewProps) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      {...props}
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={[
        {
          width: '100%',
          maxWidth: layout.contentWidth,
          alignSelf: 'center',
          paddingTop: space.xl,
          paddingBottom: space.xl + insets.bottom,
          paddingLeft: Math.max(space.lg, insets.left),
          paddingRight: Math.max(space.lg, insets.right),
          gap: space.lg,
        },
        contentContainerStyle,
      ]}
    />
  );
}
