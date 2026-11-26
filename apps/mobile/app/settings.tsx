import { savePrivateBetaKey, clearPrivateBetaKey } from '../src/betaAccess';
import { useEffect, useRef, useState } from 'react';
import { checkConnection, type ConnectionCheck } from '../src/connection';
import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppearance } from '../src/settings/AppearanceProvider';
import BookOpen from 'lucide-react-native/icons/book-open';
import KeyRound from 'lucide-react-native/icons/key-round';
import Monitor from 'lucide-react-native/icons/monitor';
import Moon from 'lucide-react-native/icons/moon';
import Sun from 'lucide-react-native/icons/sun';
import Wifi from 'lucide-react-native/icons/wifi';
import { Action, Card, Navigation, ScreenHeading, screen } from '../src/ui';

const modes = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
] as const;

export default function Settings() {
  const { appearance, color, ready, saving, error, setAppearance } = useAppearance();
  const [testerKey, setTesterKey] = useState('');
  const [keyBusy, setKeyBusy] = useState(false);
  const [keyMessage, setKeyMessage] = useState<string | null>(null);
  const keyLock = useRef(false);
  async function updateKey(remove = false) {
    if (keyLock.current) return;
    keyLock.current = true; setKeyBusy(true); setKeyMessage(null);
    try {
      if (remove) await clearPrivateBetaKey(); else await savePrivateBetaKey(testerKey);
      setTesterKey(''); setKeyMessage(remove ? 'Tester key removed from this device.' : 'Tester key saved securely for this API.');
    } catch (error) { setKeyMessage(error instanceof Error ? error.message : 'Could not update the tester key.'); }
    finally { keyLock.current = false; setKeyBusy(false); }
  }
  const [checking, setChecking] = useState(false);
  const [connection, setConnection] = useState<ConnectionCheck | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => { request.current?.abort(); request.current = null; }, []);
  async function testConnection() {
    if (request.current) return;
    const controller = new AbortController(); request.current = controller;
    setChecking(true); setConnection(null);
    try {
      const result = await checkConnection(controller.signal);
      if (!controller.signal.aborted) setConnection(result);
    } finally {
      if (request.current === controller) { request.current = null; setChecking(false); }
    }
  }
  return <SafeAreaView style={{ flex: 1, backgroundColor: color.background }}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={screen.scroll}>
        <ScreenHeading title="Settings" description="Manage appearance and connection." />
        <Card>
          <Text accessibilityRole="header" style={[screen.section, { color: color.text }]}>Appearance</Text>
          <View style={styles.modes}>{modes.map(({ value, label, icon: Icon }) => {
            const selected = appearance === value;
            return <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: selected, disabled: !ready }} disabled={!ready}
              onPress={() => { void setAppearance(value); }} style={({ pressed }) => [styles.mode, {
                backgroundColor: selected ? color.tint : color.elevated,
                borderColor: selected ? color.accent : 'transparent',
                opacity: pressed || !ready ? .65 : 1,
              }]}>
              <Icon size={20} color={selected ? color.accent : color.muted} />
              <Text style={[styles.label, { color: color.text }]}>{label}</Text>
            </Pressable>;
          })}</View>
          {(!ready || saving) && <Text accessibilityLiveRegion="polite" style={[screen.caption, { color: color.muted }]}>{ready ? 'Saving preference…' : 'Loading preference…'}</Text>}
          {error && <Text accessibilityRole="alert" style={[screen.body, { color: color.danger }]}>{error}</Text>}
        </Card>
        <Card>
          <Text accessibilityRole="header" style={[screen.section, { color: color.text }]}>API connection</Text>
          <Text style={[screen.body, { color: color.muted }]}>Check whether the recognition service is reachable. No clip is uploaded.</Text>
          <Action title={checking ? 'Checking…' : 'Check connection'} icon={Wifi} variant="secondary" disabled={checking} onPress={() => { void testConnection(); }} />
          {connection && <Text accessibilityLiveRegion="polite" style={[screen.body, { color: color.text }]}>{connection.message}</Text>}
        </Card>
        <Card>
          <Text accessibilityRole="header" style={[screen.section, { color: color.text }]}>Private test access</Text>
          <Text style={[screen.body, { color: color.muted }]}>Enter a tester key if your deployment requires one. The app stores it securely on this device.</Text>
          <TextInput accessibilityLabel="Private tester key" placeholder="Tester key" placeholderTextColor={color.muted} secureTextEntry autoCapitalize="none" autoCorrect={false}
            value={testerKey} onChangeText={setTesterKey} style={[styles.input, { color: color.text, backgroundColor: color.elevated, borderColor: color.border }]} />
          <Action title={keyBusy ? 'Updating…' : 'Save tester key'} icon={KeyRound} variant="secondary" disabled={keyBusy || !testerKey.trim()} onPress={() => { void updateKey(); }} />
          <Action title="Remove saved key" variant="quiet" disabled={keyBusy} onPress={() => { void updateKey(true); }} />
          {keyMessage && <Text accessibilityLiveRegion="polite" style={[screen.body, { color: color.text }]}>{keyMessage}</Text>}
        </Card>
        <Action title="How FrameTrace works" icon={BookOpen} variant="secondary" onPress={() => router.push('/guide')} />
      </ScrollView>
    </KeyboardAvoidingView>
    <Navigation active="/settings" />
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  modes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  mode: { flexGrow: 1, minWidth: 76, minHeight: 62, borderWidth: 1, borderRadius: 13, alignItems: 'center', justifyContent: 'center', padding: 8, gap: 5 },
  label: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  input: { minHeight: 50, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
});
