import { ConvexError } from 'convex/values';
import { usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { space } from '@/theme';
import { minimumPlayers, minimumPlayersForRoleBalance, roleBreakdown, timerPresets, type GameSettings as Settings } from '../../shared/game-settings';
import { recommendedRoles } from '../../shared/role-recommendations';
import { CountField } from './count-field';
import { LobbyButton } from './lobby-button';
import { Page } from './page';
import { ThemedText } from './themed-text';

const roleLabels = { psychopath: 'Psychopath', minion: 'Minions', normie: 'Normies' };
const roles = Object.keys(roleLabels) as (keyof typeof roleLabels)[];
const timerLabels: Record<keyof typeof timerPresets, string> = {
  initialNominationSeconds: 'Initial nomination window',
  ballotSeconds: 'Ballot window',
  followUpNominationSeconds: 'Follow-up nomination window',
  cooldownSeconds: 'Cooldown between Voting Sessions',
};
const timers = Object.keys(timerLabels) as (keyof typeof timerLabels)[];
const visibilityOptions = { anonymous: 'Anonymous', public: 'Public' } as const;

function duration(seconds: number) {
  if (!seconds) return 'None';
  if (seconds < 60) return `${seconds} sec`;
  if (seconds < 3600) return `${seconds / 60} min`;
  return seconds === 3600 ? '1 hour' : `${seconds / 3600} hours`;
}

export function GameSettings({ settings, joinedCount, started, onComplete, onSave }: {
  settings: Settings;
  joinedCount: number;
  started: boolean;
  onComplete: () => void;
  onSave?: (settings: Settings) => Promise<void>;
}) {
  const [draft, setDraft] = useState(settings);
  const [pending, setPending] = useState(false);
  const allowNavigation = usePreventRemove(pending);
  const [error, setError] = useState<string>();
  const values = onSave ? draft : settings;
  const canEditSetup = !!onSave && !started;
  const { expectedPlayerCount, minionCount, unavailableAllowance } = values;
  const minimumForRoles = minimumPlayersForRoleBalance(values);
  const counts = roleBreakdown(values);
  const recommendations = recommendedRoles(expectedPlayerCount);
  const requiredConfirmations = expectedPlayerCount - unavailableAllowance;

  function change<Key extends keyof Settings>(field: Key, value: Settings[Key]) {
    setDraft((previous) => ({ ...previous, [field]: value }));
    setError(undefined);
  }

  async function save() {
    if (!onSave || pending) return;
    setPending(true);
    setError(undefined);
    try {
      await onSave(draft);
      setPending(false);
      allowNavigation();
      onComplete();
    } catch (err) {
      setError(err instanceof ConvexError && typeof err.data === 'string'
        ? err.data : 'Could not save Game Settings. Try again.');
      setPending(false);
    }
  }

  return (
    <Page>
      <ThemedText variant="title" accessibilityRole="header">Game Settings</ThemedText>
      {!onSave && <ThemedText tone="muted">Only the organizer can edit these settings.</ThemedText>}
      <View style={{ gap: space.sm }}>
        <ThemedText variant="heading" accessibilityRole="header">Players and roles</ThemedText>
        <CountField label="Expected Player Count" value={expectedPlayerCount} min={minimumPlayers} disabled={pending}
          hint={`${joinedCount} joined`} onChange={canEditSetup ? (value) => change('expectedPlayerCount', value) : undefined} />
        {started && <ThemedText tone="muted">Player count, role counts, and ballot visibility are locked after Start.</ThemedText>}
        {roles.map((role) => {
          const recommended = recommendations[role];
          const hint = !started && onSave && recommended !== undefined ? `${recommended} recommended for ${expectedPlayerCount} players` : undefined;
          return (
            <CountField key={role} label={roleLabels[role]} value={counts[role] < 0 ? null : counts[role]} hint={hint} showStepper disabled={pending}
              onChange={canEditSetup && role === 'minion' ? (value) => change('minionCount', value) : undefined} />
          );
        })}
        {expectedPlayerCount < minimumForRoles && (
          <ThemedText tone="danger" accessibilityLiveRegion="polite">
            {`${minionCount} ${minionCount === 1 ? 'Minion needs' : 'Minions need'} at least ${minimumForRoles} players so Normies outnumber the Psychopath and Minions.`}
          </ThemedText>
        )}
      </View>
      <View style={{ gap: space.md }}>
        <ThemedText variant="heading" accessibilityRole="header">Voting</ThemedText>
        <CountField label="Players allowed to be unavailable" value={unavailableAllowance} max={expectedPlayerCount - 1}
          disabled={pending} onChange={onSave && ((value) => change('unavailableAllowance', value))}
          hint={requiredConfirmations > 0 ? `${requiredConfirmations} of ${expectedPlayerCount} players must confirm.` : undefined} />
        {requiredConfirmations < 1 && (
          <ThemedText tone="danger" accessibilityLiveRegion="polite">Lower the allowance so at least one player must confirm.</ThemedText>
        )}
        <View style={{ gap: space.xs }}>
          <ThemedText variant="label">Ballot visibility</ThemedText>
          {canEditSetup ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.sm }}>
              {(['anonymous', 'public'] as const).map((option) => (
                <LobbyButton compact key={option} label={visibilityOptions[option]} selected={values.ballotVisibility === option}
                  disabled={pending} onPress={() => change('ballotVisibility', option)} />
              ))}
            </View>
          ) : <ThemedText>{visibilityOptions[values.ballotVisibility]}</ThemedText>}
          <ThemedText tone="muted" variant="caption">{values.ballotVisibility === 'anonymous'
            ? 'Show only totals after the ballot closes.' : 'Also show who voted in favour of Exile after the ballot closes.'}</ThemedText>
        </View>
        {timers.map((timer) => (
          <View key={timer} style={{ gap: space.xs }}>
            <ThemedText variant="label">{timerLabels[timer]}</ThemedText>
            {onSave ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.sm }}>
                {timerPresets[timer].map((option) => (
                  <LobbyButton compact key={option} label={duration(option)} accessibilityLabel={`${timerLabels[timer]}: ${duration(option)}`}
                    selected={values[timer] === option} disabled={pending} onPress={() => change(timer, option)} />
                ))}
              </View>
            ) : <ThemedText>{duration(values[timer])}</ThemedText>}
          </View>
        ))}
      </View>
      {error && <ThemedText tone="danger" accessibilityRole="alert">{error}</ThemedText>}
      {onSave && <LobbyButton label={pending ? 'Saving…' : 'Save Game Settings'} primary disabled={pending || requiredConfirmations < 1} onPress={() => void save()} />}
    </Page>
  );
}
