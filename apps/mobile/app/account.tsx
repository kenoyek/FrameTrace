import { useAppearance } from '../src/settings/AppearanceProvider';
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import Clock3 from 'lucide-react-native/icons/clock-3';
import LogIn from 'lucide-react-native/icons/log-in';
import ScanLine from 'lucide-react-native/icons/scan-line';
import { Action, Card, Navigation, ScreenHeading, screen } from '../src/ui';
import type { Session } from '@supabase/supabase-js';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { authSession, supabase } from '../src/auth';
import { claimLatest, clearHistory, deleteHistoryItem, history, saveResult, reopenAccountResult } from '../src/api';
export default function Account() {
  const { color: c } = useAppearance();
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const cache = useQueryClient();
  useEffect(() => {
    authSession().then(setSession).catch(() => setMessage('Please sign in again.'));
    const listener = supabase?.auth.onAuthStateChange((_event, value) => setSession(value));
    return () => listener?.data.subscription.unsubscribe();
  }, []);
  const searches = useInfiniteQuery({ queryKey: ['history', session?.user.id, saved], initialPageParam: 0,
    queryFn: ({ pageParam }) => history(saved, pageParam), getNextPageParam: page => page.next_offset ?? undefined, enabled: !!session,
    refetchInterval: query => query.state.data?.pages.some(page => page.items.some(item => !['completed', 'failed'].includes(item.status))) ? 2000 : false,
  });
  async function perform(action: () => Promise<unknown>) {
    setBusy(true); setMessage(null);
    try { await action(); await cache.invalidateQueries({ queryKey: ['history'] }); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Request failed. Please retry.'); }
    finally { setBusy(false); }
  }
  async function authenticate(signup: boolean) {
    if (!supabase) return;
    if (!email.trim() || password.length < 8) throw new Error('Enter your email and a password of at least 8 characters.');
    const result = signup ? await supabase.auth.signUp({ email: email.trim(), password }) : await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (result.error) throw result.error;
    setPassword('');
    if (signup && !result.data.session) setMessage('Check your email to confirm your account, then sign in.');
  }
  return <SafeAreaView style={{ flex: 1, backgroundColor: c.background }}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={screen.scroll}>
    <ScreenHeading title="Discoveries" description="Revisit your searches and saved matches." />
    {!supabase ? <Card>
      <View style={[styles.heroIcon, { backgroundColor: c.tint }]}><Clock3 size={25} color={c.accent} /></View>
      <Text style={[screen.section, { color: c.text }]}>Guest mode</Text>
      <Text style={[screen.body, { color: c.muted }]}>This build keeps your latest discovery on the Identify screen. Account history requires a connected account service.</Text>
      <Action title="Back to Identify" icon={ScanLine} variant="secondary" onPress={() => router.navigate('/')} />
    </Card> : !session ? <Card>
      <Text style={[screen.section, { color: c.text }]}>Sign in or create an account</Text>
      <TextInput accessibilityLabel="Email" placeholder="Email" placeholderTextColor={c.muted} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" value={email} onChangeText={setEmail} style={[styles.input, { color: c.text, borderColor: c.border }]} />
      <TextInput accessibilityLabel="Password" placeholder="Password" placeholderTextColor={c.muted} secureTextEntry autoComplete="password" value={password} onChangeText={setPassword} style={[styles.input, { color: c.text, borderColor: c.border }]} />
      <Action disabled={busy} icon={LogIn} title={busy ? 'Please wait…' : 'Sign in'} onPress={() => { void perform(() => authenticate(false)); }} />
      <Action disabled={busy} variant="secondary" title="Create account" onPress={() => { void perform(() => authenticate(true)); }} />
    </Card> : <>
      <Text style={{ color: c.muted }}>{session.user.email}</Text>
      <Action disabled={busy} variant="secondary" title="Add latest guest discovery to my history" onPress={() => { void perform(claimLatest); }} />
      <Action disabled={busy} variant="secondary" title={saved ? 'Show all searches' : 'Show saved results'} onPress={() => setSaved(!saved)} />
      {searches.isPending && <Text style={{ color: c.muted }}>Loading your history…</Text>}
      {searches.error && <><Text accessibilityRole="alert" style={{ color: c.text }}>{searches.error.message}</Text><Action disabled={busy} variant="secondary" title="Retry history" onPress={() => { void searches.refetch(); }} /></>}
      {searches.data?.pages[0].items.length === 0 && <Text style={{ color: c.muted }}>No discoveries here yet. Identify a clip to start your history.</Text>}
      {searches.data?.pages.flatMap(page => page.items).map(item => <Card key={item.id}>
        <Text style={[screen.section, { color: c.text }]}>{(item.result?.classification === 'possible_match' ? 'Possible match · ' : '') + (item.result?.candidates[0]?.title ?? (item.status === 'failed' ? 'Search could not finish' : item.result?.classification === 'no_match' ? 'No reliable match' : 'Search in progress'))}</Text>
        <Text style={{ color: c.muted }}>{new Date(item.created_at).toLocaleDateString()} · {item.status}</Text>
        <Text style={[screen.body, { color: c.muted }]}>{item.result?.reason ?? item.error ?? 'Return after processing completes.'}</Text>
        {item.result?.candidates[0] && <Text style={{ color: c.accent }}>{item.result.classification === 'possible_match' ? 'Candidate at' : 'Matched at'} {item.result.candidates[0].start_seconds.toFixed(1)} seconds</Text>}
        <Action disabled={busy} variant="secondary" icon={ArrowRight} title="Open discovery" onPress={() => { void perform(async () => { await reopenAccountResult(item.id); router.navigate('/'); }); }} />
        <Action disabled={busy} variant="secondary" title={item.saved ? 'Remove from saved' : 'Save result'} onPress={() => { void perform(() => saveResult(item.id, !item.saved)); }} />
        <Action disabled={busy} variant="danger" title="Delete search" onPress={() => Alert.alert('Delete search?', 'This removes this private history record.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { void perform(() => deleteHistoryItem(item.id)); } }])} />
      </Card>)}
      {searches.hasNextPage && <Action disabled={busy} variant="secondary" title={searches.isFetchingNextPage ? 'Loading…' : 'Load more discoveries'} onPress={() => { void searches.fetchNextPage(); }} />}
      <Action disabled={busy} variant="danger" title="Clear my search history" onPress={() => Alert.alert('Clear history?', 'Saved and recent searches will be removed. Active searches must finish first.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Clear', style: 'destructive', onPress: () => { void perform(clearHistory); } }])} />
      <Action disabled={busy} variant="secondary" title="Sign out" onPress={() => { void perform(async () => { const result = await supabase!.auth.signOut(); if (result.error) throw result.error; }); }} />
    </>}
    {message && <Text accessibilityRole="alert" style={[screen.body, { color: c.text }]}>{message}</Text>}
  </ScrollView></KeyboardAvoidingView><Navigation active="/account" /></SafeAreaView>;
}
const styles = StyleSheet.create({
  heroIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  input: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, minHeight: 50, fontSize: 15 },
});
