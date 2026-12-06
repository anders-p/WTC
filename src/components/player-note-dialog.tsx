import { useMutation } from 'convex/react';
import type { FunctionArgs } from 'convex/server';
import { ConvexError } from 'convex/values';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { layout, radius, space, type } from '@/theme';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import { maxNoteLength, suspicionLabels, type SuspectedRole } from '../../shared/player-notes';
import { useAppAppearance } from './appearance-provider';
import { LobbyButton } from './lobby-button';
import { ThemedText } from './themed-text';

const roles = Object.keys(suspicionLabels) as SuspectedRole[];

export function PlayerNoteDialog({ gameSeat, player, onClose }: {
  gameSeat: FunctionArgs<typeof api.lobbies.myRole>;
  player: { _id: Id<'lobbyPlayers'>; username: string; notes: string; suspectedRole?: SuspectedRole };
  onClose: () => void;
}) {
  const { colors } = useAppAppearance();
  const insets = useSafeAreaInsets();
  const [notes, setNotes] = useState(player.notes);
  const [suspectedRole, setSuspectedRole] = useState(player.suspectedRole);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const saveNote = useMutation(api.lobbies.savePlayerNote);

  async function save() {
    if (saving) return;
    setSaving(true);
    setError(undefined);
    try {
      await saveNote({ ...gameSeat, targetId: player._id, notes, suspectedRole });
      onClose();
    } catch (err) {
      setError(err instanceof ConvexError && typeof err.data === 'string' ? err.data : 'Could not save your notes. Try again.');
      setSaving(false);
    }
  }

  return (
    <Modal transparent animationType="none" onRequestClose={() => { if (!saving) onClose(); }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{
        flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.scrim,
        paddingHorizontal: space.lg, paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.md,
      }}>
        <View accessibilityViewIsModal style={{
          width: '100%', maxWidth: layout.contentWidth, flexShrink: 1,
          borderRadius: radius.md, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.line, backgroundColor: colors.surface,
        }}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.lg, gap: space.md }}>
            <ThemedText variant="heading" accessibilityRole="header">{player.username}</ThemedText>
            <ThemedText variant="caption" tone="muted">Only you can see these notes and suspicions.</ThemedText>
            <View style={{ gap: space.xs }}>
              <ThemedText variant="label">Notes</ThemedText>
              <TextInput accessibilityLabel="Notes" multiline value={notes} onChangeText={setNotes}
                editable={!saving} maxLength={maxNoteLength} textAlignVertical="top" style={{
                  ...type.body, color: colors.ink, backgroundColor: colors.background,
                  minHeight: layout.touchTarget * 2, padding: space.sm,
                  borderRadius: radius.sm, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
                }} />
            </View>
            <View style={{ gap: space.xs }}>
              <ThemedText variant="label">Suspected role</ThemedText>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.sm }}>
                <LobbyButton compact label="None" selected={suspectedRole === undefined} disabled={saving}
                  onPress={() => setSuspectedRole(undefined)} />
                {roles.map((role) => (
                  <LobbyButton compact key={role} label={suspicionLabels[role]} selected={suspectedRole === role}
                    disabled={saving} onPress={() => setSuspectedRole(role)} />
                ))}
              </View>
            </View>
            {error && <ThemedText tone="danger" accessibilityRole="alert">{error}</ThemedText>}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              <LobbyButton label="Cancel" disabled={saving} onPress={onClose} />
              <LobbyButton label={saving ? 'Saving…' : 'Save'} primary disabled={saving} onPress={() => void save()} />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
