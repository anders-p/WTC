import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { radius, space, type } from '@/theme';
import { AppIcon } from './app-icon';
import { useAppAppearance } from './appearance-provider';
import { LobbyButton } from './lobby-button';
import { ThemedText } from './themed-text';

const rosterHeight = 6 * (type.caption.lineHeight + 2 * space.xs + 2 * space.compact);

export function RosterCard({ title, accessibilityLabel, empty, loading, onLoadMore, children }: {
  title: string;
  accessibilityLabel?: string;
  empty: boolean;
  loading: 'initial' | 'more' | false;
  onLoadMore?: () => void;
  children: ReactNode;
}) {
  const { colors } = useAppAppearance();
  const divider = { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line };

  return (
    <View style={{
      paddingHorizontal: space.md,
      borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
      borderRadius: radius.md, borderCurve: 'continuous', backgroundColor: colors.surface,
    }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.compact, paddingVertical: space.md }}>
        <View style={{ padding: space.sm, borderRadius: radius.sm, backgroundColor: colors.tint }}>
          <AppIcon name="game" size={18} />
        </View>
        <ThemedText variant="heading" accessibilityRole="header" accessibilityLabel={accessibilityLabel} style={{ flex: 1 }}>
          {title}
        </ThemedText>
      </View>
      <ScrollView nestedScrollEnabled showsVerticalScrollIndicator alwaysBounceVertical={false}
        style={{ height: rosterHeight, flexGrow: 0, flexShrink: 0 }}>
        <View accessibilityLiveRegion="polite">
          {empty && (
            <ThemedText tone="muted" style={{ ...divider, paddingVertical: space.compact }}>
              {loading === 'initial' ? 'Loading players…' : 'No players yet.'}
            </ThemedText>
          )}
          {children}
        </View>
        {onLoadMore && (
          <View style={{ ...divider, paddingVertical: space.compact }}>
            <LobbyButton label={loading === 'more' ? 'Loading players…' : 'Show More Players'}
              onPress={onLoadMore} disabled={loading === 'more'} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}
