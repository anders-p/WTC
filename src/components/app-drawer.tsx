import { useRef } from 'react';
import { AccessibilityInfo, Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { layout, motion, radius, space } from '@/theme';
import { AppIcon } from './app-icon';
import { useAppAppearance } from './appearance-provider';
import { MenuButton } from './menu-button';
import { ThemedText } from './themed-text';

const sections = [
  { path: '/', title: 'Game', icon: 'game' },
  { path: '/rules', title: 'Rules', icon: 'rules' },
  { path: '/settings', title: 'Settings', icon: 'settings' },
] as const;
export type AppSection = (typeof sections)[number]['path'];

const timing = {
  duration: motion.drawer,
  easing: Easing.bezier(0.23, 1, 0.32, 1),
  // The drawer checks the live preference before starting this animation.
  reduceMotion: ReduceMotion.Never,
};

export function AppDrawer({
  currentPath,
  onSelect,
  onClose,
}: {
  currentPath: string;
  onSelect: (path: AppSection) => void;
  onClose: () => void;
}) {
  const { colors } = useAppAppearance();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const panelWidth = Math.min(320 + insets.left, width - layout.touchTarget);
  const progress = useSharedValue(0);
  const closing = useRef(false);
  const initialReduceMotion = useReducedMotion();
  const reduceMotion = useRef(initialReduceMotion);

  const panelMotion = useAnimatedStyle(() => ({
    transform: [{ translateX: (progress.get() - 1) * panelWidth }],
  }));
  const scrimMotion = useAnimatedStyle(() => ({ opacity: progress.get() }));

  async function open() {
    // Read the current preference; it may have changed since the app launched.
    reduceMotion.current = await AccessibilityInfo.isReduceMotionEnabled().catch(() => initialReduceMotion);
    if (!closing.current) progress.set(reduceMotion.current ? 1 : withTiming(1, timing));
  }

  function close() {
    if (closing.current) return;
    closing.current = true;
    if (reduceMotion.current) onClose();
    else {
      progress.set(withTiming(0, timing, (finished) => {
        if (finished) scheduleOnRN(onClose);
      }));
    }
  }

  return (
    <Modal
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="none"
      onShow={open}
      onRequestClose={close}
    >
      <View style={{ flex: 1 }}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrimMotion]}>
          <Pressable accessible={false} onPress={close} style={{ flex: 1 }} />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          onAccessibilityEscape={close}
          style={[{ flex: 1, width: panelWidth, backgroundColor: colors.surface }, panelMotion]}
        >
          <ScrollView contentContainerStyle={{
            paddingTop: insets.top + space.sm,
            paddingBottom: insets.bottom + space.lg,
            paddingLeft: insets.left + space.lg,
            paddingRight: space.lg,
            gap: space.lg,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <ThemedText variant="eyebrow" tone="ornament" accessibilityRole="header">Menu</ThemedText>
              <MenuButton close onPress={close} />
            </View>
            <ThemedText variant="title">Within the Collective</ThemedText>
            <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.line }} />
            <View style={{ gap: space.xs }}>
              {sections.map(({ path, title, icon }) => {
                const selected = currentPath === path;
                return (
                  <Pressable
                    key={path}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      if (closing.current) return;
                      close();
                      if (!selected) onSelect(path);
                    }}
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: space.compact,
                      minHeight: layout.touchTarget,
                      padding: space.compact,
                      borderRadius: radius.sm,
                      borderCurve: 'continuous',
                      backgroundColor: pressed || selected ? colors.tint : 'transparent',
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: pressed ? colors.accent : 'transparent',
                    })}
                  >
                    <AppIcon name={icon} />
                    <ThemedText variant="label" tone={selected ? 'accent' : 'ink'} style={{ flex: 1 }}>
                      {title}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}
