import { useAppearance } from '../settings/AppearanceProvider';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import Film from 'lucide-react-native/icons/film';
import ScanLine from 'lucide-react-native/icons/scan-line';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import { Action, BackButton, Brand, Card, ScreenHeading, screen } from '../ui';

const firstRun = [
  { title: 'Choose a short video', body: 'Pick a clip from your library, record one, or open a video shared to FrameTrace.', icon: Film },
  { title: 'Review before you upload', body: 'Your clip stays on this device until you tap Identify.', icon: ShieldCheck },
  { title: 'Find matching footage', body: 'FrameTrace searches a reference catalog and tells you how closely the footage matches.', icon: ScanLine },
];

export function Introduction({ onContinue, onContinueWithoutSaving, storageError = false, review = false }: {
  onContinue: () => Promise<void>;
  onContinueWithoutSaving?: () => void;
  storageError?: boolean;
  review?: boolean;
}) {
  const { color } = useAppearance();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function proceed() {
    if (lock.current) return;
    lock.current = true; setBusy(true); setFailed(false);
    try { await onContinue(); }
    catch { setFailed(true); }
    finally { lock.current = false; setBusy(false); }
  }
  return <SafeAreaView style={{ flex: 1, backgroundColor: color.background }}>
    <ScrollView contentContainerStyle={screen.scroll}>
      <View style={screen.header}>{review ? <BackButton /> : <Brand size={44} />}</View>
      <ScreenHeading title={review ? 'How FrameTrace works' : 'Find the story behind a clip.'}
        description={review ? 'Clip uploads, reference matching and your privacy.' : 'Identify where a video clip comes from.'} />
      {review ? <>
      {[
        ['Start with a clip you may use', 'Choose a local video, record with permission, or share a video from another app. Use a 1–30 second MP4 or MOV, up to 50 MB. Trimming is not available yet.'],
        ['Review, then identify', 'Selecting, recording or sharing a clip does not upload it. Review the preview, then tap Identify to send it to the configured recognition service. Camera and microphone access are requested only when you choose Record.'],
        ['A match needs evidence', 'FrameTrace searches a limited, authorized reference catalog. It may find a matching segment, suggest a possible match or return no match. It does not search every video online or verify the original creator. Shared links cannot be downloaded.'],
        ['Understand what stays', 'The service normally removes query clips after completion or permanent failure. Temporary failures can retain clips for retry; abandoned jobs follow the configured retention policy, normally 24 hours. Device share caches are pruned on later app activity and may remain while the app is closed.'],
        ['You control your discoveries', 'You can use guest searches without an account. Guest access is saved on this device. Accounts, when configured, offer private history and saved results. Delete a finished recognition from its result, or manage account history from Account & history.'],
      ].map(([title, body]) => <Card key={title}>
        <Text accessibilityRole="header" style={[screen.section, { color: color.text }]}>{title}</Text>
        <Text style={[screen.body, { color: color.muted }]}>{body}</Text>
      </Card>)}
      </> : <Card>
        {firstRun.map(({ title, body, icon: Icon }) => <View key={title} style={styles.feature}>
          <View style={[styles.icon, { backgroundColor: color.tint }]}><Icon size={21} color={color.accent} /></View>
          <View style={styles.featureText}>
            <Text accessibilityRole="header" style={[styles.featureTitle, { color: color.text }]}>{title}</Text>
            <Text style={[screen.body, { color: color.muted }]}>{body}</Text>
          </View>
        </View>)}
      </Card>}
      {(failed || storageError) && <Text accessibilityRole="alert" style={[screen.body, { color: color.danger }]}>Your introduction preference could not be saved or read. Retry, or continue for this session.</Text>}
      {!review && <Action title={busy ? 'Please wait…' : 'Get started'} icon={ArrowRight} onPress={() => { void proceed(); }} disabled={busy} />}
      {(failed || storageError) && onContinueWithoutSaving && <Action title="Continue without saving" variant="quiet" onPress={onContinueWithoutSaving} disabled={busy} />}
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  feature: { flexDirection: 'row', gap: 12, paddingVertical: 5 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  featureText: { flex: 1, gap: 4 },
  featureTitle: { fontSize: 16, fontWeight: '700' },
});
