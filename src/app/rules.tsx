import { StyleSheet, View } from 'react-native';
import { AppIcon, type IconName } from '@/components/app-icon';
import { useAppAppearance } from '@/components/appearance-provider';
import { Page } from '@/components/page';
import { ThemedText } from '@/components/themed-text';
import { radius, space } from '@/theme';

// Keep this quick reference aligned with docs/core-spec.md.
const rules: { title: string; icon: IconName; points: { label?: string; detail: string }[] }[] = [
  {
    title: 'Roles', icon: 'game', points: [
      { detail: 'Start with at least five players. Roles are assigned privately when the organizer starts the game.' },
      { label: 'Psychopath', detail: 'Knows their Minions, makes Kills in person, and records them in the app.' },
      { label: 'Minions', detail: 'Know their teammates, protect the Psychopath, and share their result.' },
      { label: 'Normies', detail: 'Outnumber the Psychopath and Minions, but only know their own role.' },
    ],
  },
  {
    title: 'Kills', icon: 'kills', points: [
      { detail: 'Only the Psychopath can make a Kill, and only outside a Voting Session. Only the killed player is notified right away.' },
      { detail: 'Dead Players can still discuss and nominate, but cannot cast a ballot.' },
    ],
  },
  {
    title: 'Voting Sessions', icon: 'voting', points: [
      { detail: 'Anyone can call a Voting Session. By default, everyone must confirm they are available, including Dead Players. When it opens, the app reveals who is alive and dead, but not who made a Kill.' },
      { detail: 'Each player can make one Nomination, and each living player can be nominated once. Only living players can vote, and totals stay hidden until the ballot window closes.' },
    ],
  },
  {
    title: 'Exile', icon: 'exile', points: [
      { detail: 'When the Voting Session ends, the nominee with the most votes in favour is exiled only if they received at least half of all living players’ votes, rounded up.' },
      { detail: 'If the highest count is tied or no one reaches the required Majority, nobody is exiled.' },
    ],
  },
  {
    title: 'Winning', icon: 'winners', points: [
      { label: 'Normies', detail: 'Win if the Psychopath is exiled.' },
      { label: 'Psychopath and Minions', detail: 'Win if the Psychopath is alive and either no Normies remain alive or only two players remain alive.' },
      { label: 'Dead Normies', detail: 'Privately receive a Target when the next Voting Session opens. A dead Normie wins if their own Nomination results in their Target’s Exile. If another win happens at the same time, both count.' },
    ],
  },
];

export default function Rules() {
  const { colors } = useAppAppearance();

  return (
    <Page>
      <View style={{ gap: space.sm }}>
        <ThemedText variant="title" accessibilityRole="header">How to play</ThemedText>
        <ThemedText tone="muted">A quick reference for your group.</ThemedText>
      </View>
      <View style={{ gap: space.compact }}>
        {rules.map(({ title, icon, points }, index) => (
          <View key={title} style={{
            gap: space.compact,
            padding: space.lg,
            borderWidth: StyleSheet.hairlineWidth,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            borderColor: colors.line,
            backgroundColor: colors.surface,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.compact }}>
              <View style={{
                width: space.xl,
                height: space.xl,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.tint,
                borderRadius: radius.sm,
                borderCurve: 'continuous',
              }}>
                <AppIcon name={icon} size={18} />
              </View>
              <ThemedText variant="heading" accessibilityRole="header" style={{ flex: 1 }}>{title}</ThemedText>
              <ThemedText variant="eyebrow" tone="ornament" aria-hidden>{`0${index + 1}`}</ThemedText>
            </View>
            {points.map(({ label, detail }) => (
              <ThemedText key={label ?? detail} tone="muted">
                {label && <ThemedText variant="label">{label}. </ThemedText>}{detail}
              </ThemedText>
            ))}
          </View>
        ))}
      </View>
    </Page>
  );
}
