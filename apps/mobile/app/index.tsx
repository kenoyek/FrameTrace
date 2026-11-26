import { ResultFeedback } from '../src/ResultFeedback';
import { useAppearance } from '../src/settings/AppearanceProvider';
import { recordVideo, validateVideo } from '../src/media/capture';
import { useSharedInbox } from '../src/sharing/useSharedInbox';
import { sharedLinkExplanation } from '../src/sharing/policy';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useQuery } from '@tanstack/react-query';
import { Credential, deleteJob, fetchJob, restore, restorePending, stages, upload, discardPendingSubmission } from '../src/api';
import ArrowDownToLine from 'lucide-react-native/icons/arrow-down-to-line';
import ArrowUpRight from 'lucide-react-native/icons/arrow-up-right';
import CircleHelp from 'lucide-react-native/icons/circle-help';
import Clapperboard from 'lucide-react-native/icons/clapperboard';
import Film from 'lucide-react-native/icons/film';
import ScanLine from 'lucide-react-native/icons/scan-line';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import Trash2 from 'lucide-react-native/icons/trash-2';
import Video from 'lucide-react-native/icons/video';
import X from 'lucide-react-native/icons/x';
import { Action, Brand, Card, IconButton, Navigation, ScreenHeading, screen } from '../src/ui';

function Preview({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, player => { player.loop = false; });
  return <VideoView player={player} style={styles.video} nativeControls contentFit="contain" accessibilityLabel="Selected clip preview" />;
}
const timestamp = (value: number) => `${Math.floor(value / 60)}:${Math.floor(value % 60).toString().padStart(2, '0')}`;
export default function Home() {
  const { color } = useAppearance();
  const inbox = useSharedInbox();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [selectedShareId, setSelectedShareId] = useState<string | null>(null);
  const [selected, setSelected] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [credential, setCredential] = useState<Credential | null>(null);
  const [restoring, setRestoring] = useState(true);
  const uploadInFlight = useRef(false);
  const selectionInFlight = useRef(false);
  const [selecting, setSelecting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  useFocusEffect(useCallback(() => {
    let active = true;
    Promise.all([restore(), restorePending()]).then(async ([access, pending]) => {
      if (!active) return;
      setCredential(access);
      if (access?.source_share_id) { try { await inbox.discard(access.source_share_id); } catch { /* Native TTL handles interrupted cleanup. */ } }
      if (!active) return;
      if (pending) {
        setSelectedShareId(typeof pending.share_id === 'string' ? pending.share_id : null);
        setSelected({ uri: pending.uri, width: 0, height: 0, type: 'video', fileName: pending.name, mimeType: pending.mime });
        setError('An upload was interrupted. Tap Identify to retry with the same submission. If the cached video is unavailable, choose it again.');
      }
    }).catch(() => { if (active) setError('Could not restore the last recognition.'); }).finally(() => { if (active) setRestoring(false); });
    return () => { active = false; };
  }, []));
  const job = useQuery({
    queryKey: ['recognition', credential?.id], queryFn: () => fetchJob(credential!),
    enabled: !!credential,
    refetchInterval: query => ['completed', 'failed'].includes(query.state.data?.status ?? '') ? false : 1500,
  });
  const result = job.data?.result;
  const working = !!credential && !['completed', 'failed'].includes(job.data?.status ?? '');
  const textStyle = { color: color.text };
  async function choose(record = false) {
    if (uploadInFlight.current || selectionInFlight.current || inbox.busy) return;
    selectionInFlight.current = true; setSelecting(true);
    setError(null);
    try {
      let video: ImagePicker.ImagePickerAsset | null;
      if (record) video = await recordVideo();
      else {
        const selection = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], allowsEditing: false, quality: 1 });
        video = selection.canceled ? null : selection.assets[0] ?? null;
      }
      if (!video) return;
      validateVideo(video);
      if (selected) await discardPendingSubmission(selected.uri);
      if (selectedShareId) await inbox.discard(selectedShareId);
      setSelectedShareId(null);
      setSelected(video);
      scroll.current?.scrollTo({ y: 0, animated: false });
      void Haptics.selectionAsync().catch(() => {});
    } catch (error) { setError(error instanceof Error ? error.message : 'Could not open the camera or video picker.'); }
    finally { selectionInFlight.current = false; setSelecting(false); }
  }
  async function identify() {
    if (!selected || uploadInFlight.current || selectionInFlight.current) return;
    uploadInFlight.current = true;
    setUploading(true); setProgress(null); setError(null);
    try {
      const access = await upload(selected.uri, selected.fileName ?? 'clip.mp4', selected.mimeType ?? 'video/mp4', setProgress, selectedShareId ?? undefined);
      setCredential(access); setSelected(null);
      scroll.current?.scrollTo({ y: 0, animated: false });
      if (selectedShareId) {
        // The server accepted its own copy. Failure to clear local cache never retries the upload.
        try { await inbox.discard(selectedShareId); } catch { setError('Your search was accepted. The local shared copy will expire automatically.'); }
        setSelectedShareId(null);
      }
    } catch (error) { setError(error instanceof Error ? error.message : 'Upload failed. Please retry.'); }
    finally { uploadInFlight.current = false; setUploading(false); }
  }
  async function reviewShared() {
    if (!inbox.pending || inbox.pending.kind !== 'video' || uploadInFlight.current || selectionInFlight.current) return;
    setError(null);
    try {
      const clip = await inbox.consume(inbox.pending.id);
      if (selectedShareId && selectedShareId !== clip.id) await inbox.discard(selectedShareId);
      if (selected) await discardPendingSubmission(selected.uri);
      setSelected({ uri: clip.uri, width: clip.width, height: clip.height, duration: clip.durationMs,
        fileSize: clip.fileSize, fileName: 'shared-clip.mp4', mimeType: clip.mimeType, type: 'video' });
      setSelectedShareId(clip.id);
      scroll.current?.scrollTo({ y: 0, animated: false });
    } catch (error) { setError(error instanceof Error ? error.message : 'The shared video could not be imported.'); }
  }
  async function discardSelection() {
    if (!selected || uploadInFlight.current || selectionInFlight.current) return;
    try {
      await discardPendingSubmission(selected.uri);
      if (selectedShareId) await inbox.discard(selectedShareId);
      setSelected(null); setSelectedShareId(null); setError(null);
    } catch { setError('The selected clip could not be removed. Try again.'); }
  }
  async function forget() {
    if (!credential) return;
    try { await deleteJob(credential); setCredential(null); setError(null); }
    catch (error) { setError(error instanceof Error ? error.message : 'Could not delete recognition.'); }
  }
  const clipActionsDisabled = selecting || uploading || inbox.busy || restoring;
  const importShared = () => {
    if (!inbox.available) {
      setError('Sharing is not available in this build. Choose a video from your gallery.');
      return;
    }
    void inbox.refresh().then(item => {
      if (item === null) setError('No shared videos are waiting. Share a video to FrameTrace from another app.');
    });
  };
  return <SafeAreaView style={{ flex: 1, backgroundColor: color.background }}>
    <ScrollView ref={scroll} contentContainerStyle={screen.scroll} showsVerticalScrollIndicator={false}>
      <View style={screen.header}>
        <Brand />
        <IconButton label="How FrameTrace works" icon={CircleHelp} onPress={() => router.push('/guide')} />
      </View>

      {selected
        ? <ScreenHeading title="Review your clip" description="Preview it before you send it for identification." />
        : !credential && <ScreenHeading title="Find the source." description="Identify where a video clip comes from." />}

      {!restoring && inbox.pending && inbox.pending.id !== selectedShareId && inbox.pending.id !== credential?.source_share_id && <Card>
        <Text accessibilityRole="header" style={[screen.section, textStyle]}>{inbox.pending.kind === 'video' ? 'Shared video ready' : 'Shared item'}</Text>
        <Text style={[screen.body, { color: color.muted }]}>{inbox.pending.kind === 'video' ? 'Review the video before uploading.' : inbox.pending.kind === 'link' ? sharedLinkExplanation() : inbox.pending.message}</Text>
        {inbox.pending.kind === 'video' && <Action title={inbox.busy ? 'Importing…' : 'Review shared video'} onPress={reviewShared} disabled={clipActionsDisabled} />}
        <Action title="Dismiss" variant="quiet" disabled={clipActionsDisabled} onPress={() => {
          if (inbox.pending) void inbox.discard(inbox.pending.id).catch(() => setError('This shared item could not be removed. Try again.'));
        }} />
      </Card>}

      {selected && <Card>
        <Preview uri={selected.uri} />
        <View style={styles.clipMetadata}>
          <Film size={19} color={color.accent} />
          <View style={styles.clipName}>
            <Text numberOfLines={1} style={[styles.strong, textStyle]}>{selected.fileName ?? 'Selected video'}</Text>
            <Text style={[screen.caption, { color: color.muted }]}>{selected.duration == null ? 'Duration checked on upload' : `${(selected.duration / 1000).toFixed(1)} seconds`}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Discard selected clip" disabled={clipActionsDisabled} onPress={discardSelection}
            hitSlop={6} style={[styles.discard, { opacity: clipActionsDisabled ? .45 : 1 }]}>
            <X size={21} color={color.muted} />
          </Pressable>
        </View>
        <Action title={uploading ? progress === null ? 'Uploading…' : `Uploading ${Math.round(progress * 100)}%` : 'Identify clip'}
          icon={ScanLine} onPress={identify} disabled={clipActionsDisabled || working} />
        {uploading && <View accessibilityRole="progressbar" accessibilityLabel="Video upload progress"
          accessibilityValue={progress === null ? undefined : { min: 0, max: 100, now: Math.round(progress * 100) }}
          style={[styles.progressTrack, { backgroundColor: color.border }]}>
          {progress !== null && <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%`, backgroundColor: color.accent }]} />}
        </View>}
        <Action title="Choose another clip" variant="quiet" onPress={() => { void choose(); }} disabled={clipActionsDisabled} />
      </Card>}

      {(error || inbox.error || job.error) && <View accessibilityRole="alert" style={[styles.notice, { backgroundColor: color.dangerSurface }]}>
        <Text style={[screen.body, { color: color.danger }]}>{error ?? inbox.error ?? job.error?.message}</Text>
        {job.error && <Action title="Retry connection" variant="secondary" onPress={() => { void job.refetch(); }} />}
      </View>}

      {restoring && <ActivityIndicator accessibilityLabel="Restoring last recognition" color={color.accent} />}

      {credential && <Card>
        <View style={styles.resultHeader}>
          <View style={[styles.featureIcon, { backgroundColor: color.tint }]}>
            {working ? <ActivityIndicator color={color.accent} /> : <Film size={20} color={color.accent} />}
          </View>
          <View style={styles.clipName}>
            <Text accessibilityRole="header" style={[screen.section, textStyle]}>{working ? 'Identifying your clip' : 'Latest discovery'}</Text>
            {working && <Text accessibilityLiveRegion="polite" style={[screen.caption, { color: color.muted }]}>{stages[job.data?.status ?? 'queued'] ?? 'Retrieving recognition'}</Text>}
          </View>
        </View>
        {working && <Text style={[screen.body, { color: color.muted }]}>You can leave this screen and come back for the result.</Text>}
        {job.data?.status === 'failed' && <Text style={[screen.body, { color: color.danger }]}>{job.data.error ?? 'Recognition failed. Try another clip.'}</Text>}
        {result && <>
          <Text accessibilityRole="header" style={[styles.resultTitle, textStyle]}>
            {result.classification === 'no_match' ? 'No reliable match' : result.classification === 'possible_match' ? 'Possible matches' : 'Matching segment found'}
          </Text>
          <Text style={[screen.body, { color: color.muted }]}>{result.reason}</Text>
          {result.candidates.map(candidate => <View key={`${candidate.reference_id}-${candidate.start_seconds}`} style={[styles.candidate, { backgroundColor: color.elevated }]}>
            <View style={[styles.timestamp, { backgroundColor: color.tint }]}>
              <Text style={[styles.timestampText, { color: color.accent }]}>At {timestamp(candidate.start_seconds)} · ±{candidate.timestamp_uncertainty_seconds}s</Text>
            </View>
            <Text style={[screen.section, textStyle]}>{candidate.title}</Text>
            <Text style={{ color: color.muted }}>{candidate.publisher}</Text>
            <Text style={[screen.caption, { color: color.muted }]}>{candidate.evidence.aligned_frames} of {candidate.evidence.query_frames} sampled frames align. The match identifies a recording in the catalog.</Text>
            {candidate.source_url?.startsWith('https://') && <Action title="Open indexed source" icon={ArrowUpRight} variant="secondary" onPress={() => {
              void Linking.openURL(candidate.source_url!).catch(() => Alert.alert('Unable to open source'));
            }} />}
          </View>)}
          {result.classification === 'no_match' && <Text style={[screen.caption, { color: color.muted }]}>Try a clearer or longer excerpt. The source may be outside the reference catalog.</Text>}
        </>}
        {job.data?.status === 'completed' && result && <ResultFeedback key={`${credential.id}:${credential.user_id ?? 'guest'}`} credential={credential} initial={job.data.feedback ?? null} />}
        {!working && <Action title="Delete recognition" icon={Trash2} variant="danger" onPress={() => Alert.alert(
          'Delete recognition?', 'This removes the server result and the saved access on this device.',
          [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { void forget(); } }],
        )} />}
      </Card>}

      {!selected && <>
        <Card>
          {!credential && <View style={styles.hero}>
            <Image source={require('../assets/trace-still.jpg')} resizeMode="cover" style={styles.heroImage} />
            <View style={styles.heroOverlay}>
              <ScanLine size={67} strokeWidth={1.15} color="#BAF8DF" />
            </View>
          </View>}
          <Action title={selecting ? 'Opening…' : 'Choose a video'} icon={Clapperboard} onPress={() => { void choose(); }} disabled={clipActionsDisabled} />
          <Text style={[screen.caption, styles.formats, { color: color.muted }]}>MP4 or MOV · 1–30 sec · Up to 50 MB</Text>
        </Card>
        <View style={styles.sources}>
          <View style={styles.source}><Action title="Record clip" icon={Video} variant="secondary" onPress={() => { void choose(true); }} disabled={clipActionsDisabled} /></View>
          <View style={styles.source}><Action title={inbox.checking ? 'Checking…' : 'Shared videos'} icon={ArrowDownToLine} variant="secondary" onPress={importShared} disabled={clipActionsDisabled || inbox.checking} /></View>
        </View>
        <View style={styles.privacy}>
          <ShieldCheck color={color.accent} size={17} />
          <Text style={[screen.caption, { color: color.muted, flexShrink: 1 }]}>You’ll review your clip before it’s uploaded.</Text>
        </View>
      </>}
    </ScrollView>
    <Navigation active="/" />
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  hero: { aspectRatio: 1.8, backgroundColor: '#152738', borderRadius: 15, overflow: 'hidden' },
  heroImage: { position: 'absolute', width: '100%', height: '100%' },
  heroOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B111E25' },
  formats: { textAlign: 'center' },
  sources: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  source: { flex: 1, minWidth: 130 },
  privacy: { flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center' },
  video: { width: '100%', aspectRatio: 16 / 10, borderRadius: 14, backgroundColor: '#090D16' },
  clipMetadata: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  clipName: { flex: 1, gap: 2 },
  strong: { fontSize: 15, fontWeight: '700' },
  discard: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  progressTrack: { height: 4, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%' },
  notice: { borderRadius: 16, padding: 14, gap: 10 },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  featureIcon: { width: 43, height: 43, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  resultTitle: { fontSize: 24, fontWeight: '800', letterSpacing: -.65 },
  candidate: { borderRadius: 16, padding: 14, gap: 9 },
  timestamp: { borderRadius: 9, alignSelf: 'flex-start', paddingVertical: 5, paddingHorizontal: 9 },
  timestampText: { fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
