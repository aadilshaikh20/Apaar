const { encrypt, decrypt, recordHash, hmac } = require('../src/utils/crypto');
const { maskName, maskApaar } = require('../src/utils/mask');

test('AES-GCM round trip and non-deterministic ciphertext', () => {
  const c1 = encrypt('Asha Verma'), c2 = encrypt('Asha Verma');
  expect(c1).not.toBe(c2);
  expect(decrypt(c1)).toBe('Asha Verma');
});
test('tampered ciphertext does not decrypt', () => {
  const c = encrypt('secret').split(':');
  c[2] = c[2].replace(/.$/, (x) => (x === '0' ? '1' : '0'));
  expect(decrypt(c.join(':'))).toBeNull();
});
test('record hash changes when any identity field changes', () => {
  const s = { apaarId: '1', name: 'A', dob: '2000-01-01', institutionId: 'x', course: 'c', academicYear: '2024-25', enrolmentStatus: 'ACTIVE' };
  expect(recordHash(s)).toBe(recordHash({ ...s }));
  expect(recordHash(s)).not.toBe(recordHash({ ...s, course: 'd' }));
  expect(hmac('a')).toHaveLength(64);
});
test('masking', () => {
  expect(maskName('Asha Verma')).toBe('A*** V****');
  expect(maskApaar('123456789012')).toBe('1234-XXXX-9012');
});
