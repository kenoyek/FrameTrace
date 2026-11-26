const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function setup(base, saved = new Map(), fail = false) {
  const context = { exports: {}, URL, process: { env: { EXPO_PUBLIC_API_URL: base } }, require: name => {
    assert.equal(name, 'expo-secure-store');
    return { getItemAsync: async key => saved.get(key) ?? null,
      setItemAsync: async (key, value) => { if (fail) throw Error('unavailable'); saved.set(key, value); },
      deleteItemAsync: async key => { saved.delete(key); } };
  } };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/betaAccess.ts','utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, context);
  return { ...context.exports, saved };
}
test('tester key is securely stored, scoped to one HTTPS API and removable', async () => {
  const api = setup('https://example.test/');
  await api.savePrivateBetaKey('x'.repeat(32));
  assert.equal((await api.privateBetaHeaders())['X-FrameTrace-Beta-Key'], 'x'.repeat(32));
  assert.equal(Object.keys(await setup('https://other.test', api.saved).privateBetaHeaders()).length, 0);
  assert.equal(Object.keys(await setup('http://example.test', api.saved).privateBetaHeaders()).length, 0);
  await api.clearPrivateBetaKey();
  assert.equal(Object.keys(await api.privateBetaHeaders()).length, 0);
});
test('invalid keys or unconfigured API cannot be saved', async () => {
  await assert.rejects(setup(undefined).savePrivateBetaKey('x'.repeat(32)), /HTTPS/);
  await assert.rejects(setup('https://example.test').savePrivateBetaKey('short'), /complete/);
  await assert.rejects(setup('https://example.test', new Map(), true).savePrivateBetaKey('x'.repeat(32)), /unavailable/);
});
test('malformed secure entry grants no private access', async () => {
  const api = setup('https://example.test', new Map([['frametrace.privateBetaAccess', '{invalid']]));
  assert.equal(Object.keys(await api.privateBetaHeaders()).length, 0);
});
