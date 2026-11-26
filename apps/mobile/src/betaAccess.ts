import * as SecureStore from 'expo-secure-store';

const storageKey = 'frametrace.privateBetaAccess';
// Keep printable ASCII (including Base64 padding) and reject spaces and control bytes.
const testerKeyPattern = /^[!-~]{32,512}$/;
function api(): string | null {
  const value = process.env.EXPO_PUBLIC_API_URL;
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.search || parsed.hash) return null;
    return parsed.toString().replace(/\/$/, '');
  } catch { return null; }
}
export async function privateBetaHeaders(): Promise<Record<string, string>> {
  const address = api();
  if (!address) return {};
  const saved = await SecureStore.getItemAsync(storageKey);
  if (saved) {
    try {
      const value = JSON.parse(saved);
      if (value.api === address && typeof value.key === 'string' && testerKeyPattern.test(value.key)) return { 'X-FrameTrace-Beta-Key': value.key };
    } catch { /* Ignore invalid entries. */ }
  }
  const demoKey = process.env.EXPO_PUBLIC_FRAMETRACE_DEMO_KEY;
  const demoApi = process.env.EXPO_PUBLIC_FRAMETRACE_DEMO_API;
  return demoApi === address && demoKey && testerKeyPattern.test(demoKey)
    ? { 'X-FrameTrace-Beta-Key': demoKey }
    : {};
}
export async function savePrivateBetaKey(value: string): Promise<void> {
  const address = api();
  if (!address) throw new Error('This build needs a configured HTTPS API address before a tester key can be saved.');
  const key = value.trim();
  if (!testerKeyPattern.test(key)) throw new Error('Enter the complete tester key from your deployment settings.');
  await SecureStore.setItemAsync(storageKey, JSON.stringify({ api: address, key }));
}
export async function clearPrivateBetaKey(): Promise<void> {
  await SecureStore.deleteItemAsync(storageKey);
}
