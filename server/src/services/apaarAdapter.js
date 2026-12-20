/**
 * Pluggable APAAR verification adapter.
 * Replace `MockApaarAdapter` with a class that calls the real APAAR / DigiLocker API and
 * keep the contract: verify(apaarId) -> Promise<{ valid: boolean, reason?: string }>.
 */
class MockApaarAdapter {
  async verify(apaarId) {
    if (/^(\d)\1{11}$/.test(apaarId)) return { valid: false, reason: 'APAAR ID not found in registry (mock)' };
    if (apaarId.startsWith('000')) return { valid: false, reason: 'APAAR ID not issued (mock)' };
    return { valid: true };
  }
}
let adapter = new MockApaarAdapter();
module.exports = {
  verify: (id) => adapter.verify(id),
  setAdapter: (a) => { adapter = a; },
  MockApaarAdapter,
};
