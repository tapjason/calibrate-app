import { digestBody, REMINDER_ACTIONS, reminderBody, reminderBodyWithoutWords } from './copy';

// Roadmap D87 (the owner's note #64, 2026-12-06): the words come back on the
// reminder when the person turns them on, in the form they had before D79.
describe('reminderBody', () => {
  // The stated confidence rides along so a resolve from the notification
  // still sees what was said before the outcome (DESIGN_SYSTEM §7.10).
  it('carries the title and the stated confidence', () => {
    expect(reminderBody('Ship the beta', 70)).toBe('Ship the beta · You said 70%');
  });

  it('trims the title, never the confidence, to stay within 80 chars', () => {
    const body = reminderBody('a'.repeat(200), 85);
    expect(body.length).toBeLessThanOrEqual(80);
    expect(body.endsWith('… · You said 85%')).toBe(true);
    // " · You said 85%" leaves 65: 64 letters and the "…".
    expect(body).toBe(`${'a'.repeat(64)}… · You said 85%`);
    expect(body).toHaveLength(80);
  });

  it('keeps a title that just fits whole, and trims one a character longer', () => {
    // " · You said 100%" is 16 characters: 64 are left for the title.
    expect(reminderBody('b'.repeat(64), 100)).toBe(`${'b'.repeat(64)} · You said 100%`);
    expect(reminderBody('b'.repeat(65), 100)).toBe(`${'b'.repeat(63)}… · You said 100%`);
    expect(reminderBody('b'.repeat(65), 100)).toHaveLength(80);
  });

  it('drops a space left at the cut', () => {
    // " · You said 5%" leaves 66; the cut keeps 65, the last a space.
    expect(reminderBody(`${'c'.repeat(64)} and more words`, 5)).toBe(`${'c'.repeat(64)}… · You said 5%`);
  });

  it('never cuts an emoji in half', () => {
    // " · You said 50%" leaves 65; the cut at 64 falls between the two
    // halves of the first emoji, which then goes whole.
    const body = reminderBody(`${'d'.repeat(63)}😀😀`, 50);
    expect(body).toBe(`${'d'.repeat(63)}… · You said 50%`);
    expect(body).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
    // One that fits keeps its emoji.
    expect(reminderBody('Run 5k 🏃', 50)).toBe('Run 5k 🏃 · You said 50%');
  });
});

describe('reminder actions', () => {
  it('offers Happened and Didn\'t, in the foreground, and no skip', () => {
    expect(REMINDER_ACTIONS.map((action) => action.buttonTitle)).toEqual(['Happened', "Didn’t"]);
    expect(REMINDER_ACTIONS.map((action) => action.identifier)).toEqual(['happened', 'didnt']);
    expect(REMINDER_ACTIONS.every((action) => action.options.opensAppToForeground)).toBe(true);
  });
});

describe('digestBody', () => {
  it('never mentions the streak or tells the user what to tap', () => {
    for (const n of [0, 1, 5]) {
      expect(digestBody(n)).not.toMatch(/streak|tap/i);
    }
  });

  it('counts open predictions in plain sentences', () => {
    expect(digestBody(1)).toBe('1 prediction is open.');
    expect(digestBody(3)).toBe('3 predictions are open.');
  });
});

// Roadmap D60 (b), every reminder from 2026-11-25, and every reminder since
// D87 unless the person turns the words on (and the app lock is off): nothing
// written on the lock screen. The stated confidence rides along so a resolve
// from the notification still sees what was said before the outcome (§7.10).
describe('reminderBodyWithoutWords', () => {
  it('names the day it was made and the number, nothing written', () => {
    const made = new Date(2026, 10, 6, 9);
    expect(reminderBodyWithoutWords(made.toISOString(), 70)).toBe(
      `Your prediction from ${made.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · You said 70%`,
    );
  });

  it('falls back without a readable date', () => {
    expect(reminderBodyWithoutWords('nonsense', 55)).toBe('Your prediction · You said 55%');
  });
});
