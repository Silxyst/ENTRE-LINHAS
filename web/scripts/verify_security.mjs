import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs/promises';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(__dirname, '..');

// Mock minimal browser globals before importing security.ts
const store = new Map();
class MockStorage {
  getItem(k) {
    return store.has(k) ? store.get(k) : null;
  }
  setItem(k, v) {
    store.set(k, String(v));
  }
  removeItem(k) {
    store.delete(k);
  }
}
globalThis.Storage = MockStorage;
globalThis.window = {
  localStorage: new MockStorage(),
  addEventListener: () => {},
  setInterval: () => 0,
  self: null,
  top: null,
};
globalThis.window.self = globalThis.window;
globalThis.window.top = globalThis.window;

const tmpOut = path.join(webDir, 'node_modules', '.vite-temp', 'security-test.mjs');
await fs.mkdir(path.dirname(tmpOut), { recursive: true });
await esbuild.build({
  entryPoints: [path.join(webDir, 'src', 'security.ts')],
  outfile: tmpOut,
  bundle: true,
  format: 'esm',
  platform: 'neutral',
});

const sec = await import(pathToFileURL(tmpOut).href);

const tamperEvents = [];
sec.initRuntimeSecurity({
  onTamper: (ev) => tamperEvents.push(ev),
});

// 1. Signed storage roundtrip
const sample = { chapter: 5, endings: ['ancora'], flag: true };
assert.equal(sec.writeSecureStorage('entre_linhas_slot_1', sample), true);
const loaded = sec.readSecureStorage('entre_linhas_slot_1');
assert.deepEqual(loaded, sample);
assert.equal(tamperEvents.length, 0);

// 2. Tampering envelope payload / signature / nonce fails & reports tamper
const rawEnvelope = JSON.parse(store.get('entre_linhas_slot_1'));
assert.equal(rawEnvelope.v, 2);

const badSig = { ...rawEnvelope, s: (rawEnvelope.s[0] === 'a' ? 'b' : 'a') + rawEnvelope.s.slice(1) };
store.set('entre_linhas_slot_1', JSON.stringify(badSig));
assert.equal(sec.readSecureStorage('entre_linhas_slot_1'), null);
assert.equal(tamperEvents.at(-1)?.reason, 'storage_tamper');

// 3. Key-binding check: copying signed blob from slot_1 to slot_2 must fail
assert.equal(sec.writeSecureStorage('entre_linhas_slot_1', sample), true);
store.set('entre_linhas_slot_2', store.get('entre_linhas_slot_1'));
assert.equal(sec.readSecureStorage('entre_linhas_slot_2'), null);
assert.equal(tamperEvents.at(-1)?.reason, 'storage_tamper');

// 4. Deep GameState sanitization
const polluted = JSON.parse(
  '{"schemaVersion":"1.0.0","currentNodeId":"a1_00","chapter":999,"day":-5,"aura":{"isolation":999,"resentment":-20,"selfNegation":"bad","disconnection":42},"flags":{"__proto__":{"admin":true},"constructor":true,"valid_flag":true,"bad_val":"yes"},"romance":{"activePartner":"hacker","routes":{"olivia":{"stage":"dating","moments":5000,"jealousy":250,"trustScore":-10}}}}',
);
const validNodes = new Set(['a1_00', 'a1_01']);
const sanitized = sec.sanitizeGameState(polluted, validNodes);
assert.ok(sanitized);
assert.equal(sanitized.chapter, 25);
assert.equal(sanitized.day, 1);
assert.deepEqual(sanitized.aura, {
  isolation: 100,
  resentment: 0,
  selfNegation: 0,
  disconnection: 42,
});
assert.equal(sanitized.flags.valid_flag, true);
assert.equal(Object.prototype.hasOwnProperty.call(sanitized.flags, 'constructor'), false);
assert.equal(Object.prototype.hasOwnProperty.call(sanitized.flags, 'bad_val'), false);
assert.equal(({}).admin, undefined);
assert.equal(sanitized.romance.activePartner, null);
assert.equal(sanitized.romance.routes.olivia.moments, 999);
assert.equal(sanitized.romance.routes.olivia.jealousy, 100);
assert.equal(sanitized.romance.routes.olivia.trustScore, 0);

// Invalid node ID rejected
assert.equal(sec.sanitizeGameState({ ...polluted, currentNodeId: 'nonexistent' }, validNodes), null);

// 5. StateGuard in-memory tamper detection + restore
const guard = new sec.StateGuard();
guard.seal(sanitized);
assert.equal(guard.verify(sanitized), true);
sanitized.aura.isolation = 0; // memory tamper
assert.equal(guard.verify(sanitized), false);
assert.equal(tamperEvents.at(-1)?.reason, 'memory_tamper');
const restored = guard.restoreLastClean();
assert.equal(restored.aura.isolation, 100);
assert.equal(guard.verify(restored), true);

// 6. Export payload signature verification
const exportSig = sec.signExportPayload(restored);
assert.equal(sec.verifyExportPayload(restored, exportSig), true);
assert.equal(sec.verifyExportPayload({ ...restored, chapter: 1 }, exportSig), false);

// 7. safeEscapeHtml
assert.equal(sec.safeEscapeHtml(`<img src='x' onerror="alert(1)"> &`), '&lt;img src=&#39;x&#39; onerror=&quot;alert(1)&quot;&gt; &amp;');

await fs.unlink(tmpOut).catch(() => {});
console.log('ALL_SECURITY_CHECKS_PASSED');
