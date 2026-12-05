import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppIcon } from '@/components/app-icon';
import { useAppAppearance } from '@/components/appearance-provider';
import { Page } from '@/components/page';
import { ThemedText } from '@/components/themed-text';
import { layout, radius, space } from '@/theme';

const choices = [
  { value: 'system', label: 'System', icon: 'system' },
  { value: 'light', label: 'Light', icon: 'light' },
  { value: 'dark', label: 'Dark', icon: 'kills' },
] as const;

export default function Settings() {
  const { colors, preference, setPreference } = useAppAppearance();
  const [saveFailed, setSaveFailed] = useState(false);

  return (
    <Page>
      <View style={{ gap: space.sm }}>
        <ThemedText variant="title" accessibilityRole="header">Appearance</ThemedText>
        <ThemedText tone="muted">Choose a theme or follow your device’s settings.</ThemedText>
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Appearance" style={{
        backgroundColor: colors.surface,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.line,
        borderRadius: radius.md,
        borderCurve: 'continuous',
        overflow: 'hidden',
      }}>
        {choices.map(({ value, label, icon }, index) => {
          const checked = preference === value;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              aria-checked={checked}
              onPress={() => setSaveFailed(!setPreference(value))}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.compact,
                minHeight: layout.touchTarget,
                padding: space.md,
                borderTopWidth: index === 0 ? 0 : StyleSheet.hairlineWidth,
                borderColor: colors.line,
                backgroundColor: pressed || checked ? colors.tint : colors.surface,
              })}
            >
              <AppIcon name={icon} />
              <ThemedText variant="label" style={{ flex: 1 }}>{label}</ThemedText>
              <View aria-hidden style={{
                width: 18,
                height: 18,
                borderRadius: radius.full,
                borderWidth: 1,
                borderColor: checked ? colors.accent : colors.muted,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {checked && <View style={{
                  width: 8,
                  height: 8,
                  borderRadius: radius.full,
                  backgroundColor: colors.accent,
                }} />}
              </View>
            </Pressable>
          );
        })}
      </View>
      {saveFailed && (
        <ThemedText tone="muted" accessibilityRole="alert" accessibilityLiveRegion="polite" selectable>
          Couldn’t save your appearance setting. Try again.
        </ThemedText>
      )}
    </Page>
  );
}
