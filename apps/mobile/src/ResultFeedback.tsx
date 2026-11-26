import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { sendFeedback, type Credential, type FeedbackRating } from './api';
import { useAppearance } from './settings/AppearanceProvider';
import { screen } from './ui';

export function ResultFeedback({ credential, initial }: { credential: Credential; initial: FeedbackRating | null }) {
  const { color } = useAppearance();
  const [rating, setRating] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const lock = useRef(false);
  const mounted = useRef(true);
  // Background refetches can finish before a newer save. Keep acknowledged local feedback.
  const savedLocally = useRef(false);
  useEffect(() => { if (!savedLocally.current) setRating(initial); }, [initial]);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  async function submit(value: FeedbackRating) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setMessage(null);
    try {
      const saved = await sendFeedback(credential, value);
      if (mounted.current) { savedLocally.current = true; setRating(saved); setMessage('Feedback saved. Thank you.'); }
    } catch (error) { if (mounted.current) setMessage(error instanceof Error ? error.message : 'Feedback could not be saved. Please retry.'); }
    finally { lock.current = false; if (mounted.current) setBusy(false); }
  }
  return <View style={[styles.feedback, { borderColor: color.border }]}>
    <Text accessibilityRole="header" style={[screen.section, { color: color.text }]}>Was this result helpful?</Text>
    <Text style={[screen.caption, { color: color.muted }]}>Optional. Your feedback stays with this result.</Text>
    <View accessibilityRole="radiogroup" style={styles.choices}>
      {([['helpful', 'Helpful'], ['not_helpful', 'Not helpful'], ['unsure', 'Not sure']] as const).map(([value, label]) => <Pressable key={value}
        accessibilityRole="radio" accessibilityState={{ checked: rating === value, disabled: busy }} disabled={busy}
        onPress={() => { void submit(value); }} style={({ pressed }) => [styles.choice, {
          backgroundColor: rating === value ? color.tint : color.elevated,
          borderColor: rating === value ? color.accent : color.border,
          opacity: busy || pressed ? .6 : 1,
        }]}>
        <Text style={{ color: rating === value ? color.accent : color.text, fontWeight: '600' }}>{label}</Text>
      </Pressable>)}
    </View>
    {(message || busy) && <Text accessibilityLiveRegion="polite" style={[screen.caption, { color: color.text }]}>{busy ? 'Saving feedback…' : message}</Text>}
  </View>;
}

const styles = StyleSheet.create({
  feedback: { paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, gap: 8 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  choice: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'center', borderWidth: 1, borderRadius: 12 },
});
