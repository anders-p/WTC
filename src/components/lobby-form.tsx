import { ConvexError } from 'convex/values';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useAppAppearance } from './appearance-provider';
import { LobbyButton } from './lobby-button';
import { Page } from './page';
import { ThemedText } from './themed-text';
import { layout, radius, space, type } from '@/theme';

export type LobbyAction = 'create' | 'join' | 'test';

const labels = { create: 'Create Lobby', join: 'Join Lobby', test: 'Create Test Lobby' };
const adjectives = [
  'shy', 'brave', 'calm', 'clever', 'curious', 'daring', 'eager', 'gentle', 'lively', 'merry',
  'nimble', 'patient', 'playful', 'quiet', 'sleepy', 'sneaky', 'steady', 'sunny', 'swift', 'wary',
];
const nouns = [
  'badger', 'beaver', 'bison', 'bobcat', 'crane', 'fox', 'gecko', 'hare', 'hawk', 'hedgehog',
  'lynx', 'mole', 'otter', 'owl', 'raven', 'robin', 'stoat', 'tortoise', 'weasel', 'wren',
];

function suggestUsername() {
  const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  return `${adjective} ${noun}`;
}

export function LobbyForm({ action, onSubmit, onBack }: {
  action: LobbyAction;
  onSubmit: (username: string, code: string) => Promise<void>;
  onBack: () => void;
}) {
  const { colors } = useAppAppearance();
  const [username, setUsername] = useState(suggestUsername);
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const label = labels[action];
  const inputStyle = {
    ...type.body, color: colors.ink, backgroundColor: colors.surface, borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
    minHeight: layout.touchTarget, paddingHorizontal: space.md, paddingVertical: space.sm,
  };

  async function submit() {
    if (pending) return;
    setError(undefined);
    setPending(true);
    try {
      await onSubmit(username, code);
    } catch (err) {
      setError(err instanceof ConvexError && typeof err.data === 'string'
        ? err.data : 'Could not connect to the lobby. Try again.');
      setPending(false);
    }
  }

  return (
    <Page keyboardShouldPersistTaps="handled">
      <ThemedText variant="title" accessibilityRole="header">{action === 'test' ? 'Developer Mode' : label}</ThemedText>
      {action === 'test' && <ThemedText tone="muted">Four simulated players will join this local test lobby one at a time.</ThemedText>}
      <View style={{ gap: space.xs }}>
        <ThemedText variant="label">Username</ThemedText>
        <TextInput
          accessibilityLabel="Username" style={inputStyle} value={username} onChangeText={setUsername}
          autoCapitalize="none" autoCorrect={false} maxLength={24} editable={!pending}
        />
      </View>
      {action === 'join' && (
        <View style={{ gap: space.xs }}>
          <ThemedText variant="label">Join code</ThemedText>
          <TextInput
            accessibilityLabel="Join code" style={inputStyle} value={code} onChangeText={setCode}
            inputMode="numeric" autoCorrect={false} editable={!pending}
          />
        </View>
      )}
      {error && <ThemedText accessibilityRole="alert" selectable>{error}</ThemedText>}
      <LobbyButton
        label={pending ? 'Connecting…' : label} onPress={() => void submit()} primary
        disabled={pending || !username.trim() || (action === 'join' && !code.trim())}
      />
      <LobbyButton label="Game Menu" onPress={onBack} disabled={pending} />
    </Page>
  );
}
