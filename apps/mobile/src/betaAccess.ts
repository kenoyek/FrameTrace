import * as SecureStore from 'expo-secure-store';

const storageKey = 'frametrace.privateBetaAccess';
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
  if (!saved) return {};
  try {
    const value = JSON.parse(saved);
    if (value.api === address && typeof value.key === 'string' && /^[A-Za-z0-9_-]{32,512}$/.test(value.key)) return { 'X-FrameTrace-Beta-Key': value.key };
  } catch { /* Invalid entries grant no access. */ }
  return {};
}
export async function savePrivateBetaKey(value: string): Promise<void> {
  const address = api();
  if (!address) throw new Error('This build needs a configured HTTPS API address before a tester key can be saved.');
  const key = value.trim();
  if (!/^[A-Za-z0-9_-]{32,512}$/.test(key)) throw new Error('Enter the complete tester key from your deployment settings.');
  await SecureStore.setItemAsync(storageKey, JSON.stringify({ api: address, key }));
}
export async function clearPrivateBetaKey(): Promise<void> {
  await SecureStore.deleteItemAsync(storageKey);
}
