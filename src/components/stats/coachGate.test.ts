import { coachGate, type CoachGateInputs } from './coachGate';

// The one rule for where the Coach can send: the Coach panel's branches and
// What leaves this phone's Coach line both read it.

const READY: CoachGateInputs = {
  localOnly: false,
  isPlus: true,
  authStatus: 'authenticated',
  coachEnabled: true,
};

describe('coachGate', () => {
  it('is ready only with Plus, a sign-in, the switch on and not local-only', () => {
    expect(coachGate(READY)).toBe('ready');
    expect(coachGate({ ...READY, coachEnabled: false })).toBe('off');
    expect(coachGate({ ...READY, authStatus: 'guest' })).toBe('needs-sign-in');
    expect(coachGate({ ...READY, isPlus: false })).toBe('free');
    expect(coachGate({ ...READY, localOnly: true })).toBe('local-only');
  });

  it('checks in the panel’s order: local-only, Plus, sign-in, switch', () => {
    expect(coachGate({ localOnly: true, isPlus: false, authStatus: 'guest', coachEnabled: false })).toBe(
      'local-only',
    );
    expect(coachGate({ ...READY, isPlus: false, authStatus: 'guest', coachEnabled: false })).toBe('free');
    expect(coachGate({ ...READY, authStatus: 'guest', coachEnabled: false })).toBe('needs-sign-in');
  });

  // A guest with Plus and the switch on can't use the Coach (web playtest of 1.3.0).
  it('a guest with Plus and the switch on is not ready', () => {
    expect(coachGate({ ...READY, authStatus: 'guest' })).not.toBe('ready');
  });
});
