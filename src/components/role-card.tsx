import { useFonts } from 'expo-font';
import { useLayoutEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { radius, space } from '@/theme';
import { useAppAppearance } from './appearance-provider';
import { ThemedText } from './themed-text';

const roleNames = { psychopath: 'Psychopath', minion: 'Minion', normie: 'Normie' };
const halfTurn = { duration: 130, easing: Easing.linear };

export function RoleCard({ role, teammates }: { role: keyof typeof roleNames; teammates: string[] }) {
  const [fontLoaded] = useFonts({ GermaniaOne: require('../../assets/fonts/GermaniaOne-Regular.ttf') });
  const [flipped, setFlipped] = useState(false);
  const reducedMotion = useReducedMotion();
  const turning = useRef(false);
  const angle = useSharedValue(0);
  const rotation = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateY: `${angle.get()}deg` }],
  }));
  const { colors } = useAppAppearance();
  const face = colors.roleCard[flipped ? role : 'cover'];
  const textStyle = { color: face.ink, textAlign: 'center' as const };
  const team = teammates.length ? `Teammates: ${teammates.join(', ')}` : '';

  useLayoutEffect(() => {
    if (!turning.current) return;
    // The face has changed while edge-on. Unfold it from the opposite edge.
    angle.set(flipped ? -90 : 90);
    angle.set(withTiming(0, halfTurn, (finished) => {
      if (finished) scheduleOnRN(finishFlip);
    }));
  }, [angle, flipped]);

  function finishFlip() {
    turning.current = false;
  }

  function flip() {
    if (turning.current) return;
    const next = !flipped;
    if (reducedMotion) {
      setFlipped(next);
      return;
    }
    turning.current = true;
    angle.set(withTiming(next ? 90 : -90, halfTurn, (finished) => {
      if (finished) scheduleOnRN(setFlipped, next);
    }));
  }

  return (
    <Pressable accessibilityRole="button"
      accessibilityLabel={flipped ? [roleNames[role], team, 'Hide your role'].filter(Boolean).join('. ') : 'Reveal your role'}
      onPress={flip}>
      <Animated.View style={[{
        minHeight: 220, justifyContent: 'center', gap: space.md, padding: space.lg,
        borderRadius: radius.md, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.ornament, backgroundColor: face.fill,
      }, rotation]}>
        <ThemedText variant="roleTitle" style={[textStyle, fontLoaded && { fontFamily: 'GermaniaOne' }]}>
          {flipped ? roleNames[role] : 'Your Role'}
        </ThemedText>
        {flipped && team ? <ThemedText style={textStyle}>{team}</ThemedText> : null}
        <ThemedText variant="caption" style={textStyle}>{flipped ? 'Tap to hide' : 'Tap to reveal privately'}</ThemedText>
      </Animated.View>
    </Pressable>
  );
}
