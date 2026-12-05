import { Pressable, StyleSheet, View } from 'react-native';
import { layout, radius, space } from '@/theme';
import { useAppAppearance } from './appearance-provider';
import { ThemedText } from './themed-text';

const segmentWidth = layout.touchTarget - space.compact;

export function CountField({ label, value, min = 0, max = Number.MAX_SAFE_INTEGER, onChange, showStepper = !!onChange, disabled, hint }: {
  label: string;
  value: number | null;
  min?: number;
  max?: number;
  onChange?: (value: number) => void;
  showStepper?: boolean;
  disabled?: boolean;
  hint?: string;
}) {
  const { colors } = useAppAppearance();
  const displayValue = value ?? '—';
  const valueLabel = `${label}: ${value ?? 'not available'}`;

  function stepButton(delta: -1 | 1) {
    const decrement = delta < 0;
    const blocked = !onChange || !!disabled || value === null || (decrement ? value <= min : value >= max);
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${decrement ? 'Decrease' : 'Increase'} ${label}`}
        accessibilityState={{ disabled: blocked }}
        disabled={blocked}
        onPress={() => { if (value !== null) onChange?.(value + delta); }}
        style={{
          minWidth: layout.touchTarget, minHeight: layout.touchTarget,
          alignItems: 'center', justifyContent: 'center', paddingVertical: space.sm,
          paddingLeft: decrement ? space.compact : 0, paddingRight: decrement ? 0 : space.compact,
        }}
      >
        {({ pressed }) => (
          <>
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, {
              top: space.sm, bottom: space.sm,
              backgroundColor: pressed ? colors.surface : blocked ? colors.disabledFill : colors.tint,
              borderColor: colors.line,
            }, decrement ? {
              left: space.compact,
              borderTopLeftRadius: radius.sm, borderBottomLeftRadius: radius.sm, borderRightWidth: StyleSheet.hairlineWidth,
            } : {
              right: space.compact,
              borderTopRightRadius: radius.sm, borderBottomRightRadius: radius.sm, borderLeftWidth: StyleSheet.hairlineWidth,
            }]} />
            <ThemedText variant="label" tone={blocked ? 'disabledInk' : 'accent'}>{decrement ? '−' : '+'}</ThemedText>
          </>
        )}
      </Pressable>
    );
  }

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: space.sm }}>
      <View style={{ flexBasis: '50%', flexGrow: 1, flexShrink: 1, gap: space.xs }}>
        <ThemedText variant="label">{label}</ThemedText>
        {hint && <ThemedText variant="caption" tone="muted">{hint}</ThemedText>}
      </View>
      {showStepper ? (
        <View style={{ flexDirection: 'row', alignItems: 'stretch', marginHorizontal: -space.compact }}>
          {stepButton(-1)}
          <View style={{ justifyContent: 'center', paddingVertical: space.sm }}>
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, {
              top: space.sm, bottom: space.sm, backgroundColor: colors.surface,
            }]} />
            <ThemedText variant="label" accessibilityLiveRegion="polite" accessibilityLabel={valueLabel}
              style={{ minWidth: segmentWidth, paddingHorizontal: space.xs, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
              {displayValue}
            </ThemedText>
          </View>
          {stepButton(1)}
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, {
            top: space.sm, bottom: space.sm, left: space.compact, right: space.compact,
            borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, borderRadius: radius.sm, borderCurve: 'continuous',
          }]} />
        </View>
      ) : (
        <ThemedText tone="muted" accessibilityLabel={valueLabel} style={{ fontVariant: ['tabular-nums'] }}>{displayValue}</ThemedText>
      )}
    </View>
  );
}
