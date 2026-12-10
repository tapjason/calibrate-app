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

// Code review of 1.2.0's release gate, finding 3: the cut was by UTF-16
// units, so a family emoji, a flag or a skin tone could be cut inside. It now
// falls between characters as a person sees them; the limit is still 80
// units, and plain text is cut exactly where it was.
describe('reminderBody: whole characters at the cut', () => {
  // " · You said 50%" is 15 units: 65 are left, 64 for the title and 1 for "…".
  const FAMILY = '👨‍👩‍👧‍👦'; // 11 units: four people joined by three ZWJs
  const FLAG = '🇯🇵'; // 4 units: two regional indicators
  const THUMB = '👍🏽'; // 4 units: the hand and its skin tone

  /** The cut before this fix, kept here to hold plain text to it. */
  function previousReminderBody(title: string, confidence: number): string {
    const suffix = ` · You said ${confidence}%`;
    const room = 80 - suffix.length;
    if (title.length <= room) return title + suffix;
    let head = title.slice(0, room - 1);
    if (/[\uD800-\uDBFF]$/.test(head)) head = head.slice(0, -1);
    return head.trimEnd() + '…' + suffix;
  }

  function cases() {
    it('drops a family emoji the cut would fall inside, whole', () => {
      expect(FAMILY).toHaveLength(11);
      const body = reminderBody(`${'d'.repeat(60)}${FAMILY} and more`, 50);
      // The unit cut left the man and a dangling joiner.
      expect(previousReminderBody(`${'d'.repeat(60)}${FAMILY} and more`, 50)).toContain('👨‍…');
      expect(body).toBe(`${'d'.repeat(60)}… · You said 50%`);
      expect(body).not.toContain('‍');
    });

    it('keeps a family emoji that fits, whole, at the 80-unit limit', () => {
      const body = reminderBody(`${'d'.repeat(53)}${FAMILY} and more`, 50);
      expect(body).toBe(`${'d'.repeat(53)}${FAMILY}… · You said 50%`);
      expect(body).toHaveLength(80);
    });

    it('drops a flag the cut would fall inside, whole', () => {
      const title = `${'e'.repeat(62)}${FLAG} trip`;
      // The unit cut kept one regional indicator: a lone letter box.
      expect(previousReminderBody(title, 50)).toBe(`${'e'.repeat(62)}🇯… · You said 50%`);
      expect(reminderBody(title, 50)).toBe(`${'e'.repeat(62)}… · You said 50%`);
      expect(reminderBody(`${'e'.repeat(60)}${FLAG} trip`, 50)).toBe(`${'e'.repeat(60)}${FLAG}… · You said 50%`);
    });

    it('drops an emoji with a skin tone the cut would fall inside, whole', () => {
      const title = `${'f'.repeat(62)}${THUMB} again`;
      // The unit cut kept the hand without the tone the person chose.
      expect(previousReminderBody(title, 50)).toBe(`${'f'.repeat(62)}👍… · You said 50%`);
      expect(reminderBody(title, 50)).toBe(`${'f'.repeat(62)}… · You said 50%`);
      expect(reminderBody(`${'f'.repeat(60)}${THUMB} again`, 50)).toBe(`${'f'.repeat(60)}${THUMB}… · You said 50%`);
    });

    it('never cuts the number, and stays within 80 units, whatever the title', () => {
      for (const confidence of [0, 5, 50, 100]) {
        for (let pad = 40; pad <= 70; pad += 1) {
          for (const tail of [FAMILY, FLAG, THUMB, '😀', 'é']) {
            const body = reminderBody(`${'g'.repeat(pad)}${tail}${tail} more`, confidence);
            expect(body.length).toBeLessThanOrEqual(80);
            expect(body.endsWith(` · You said ${confidence}%`)).toBe(true);
            // No half of anything: no lone surrogate, no joiner or tone at the cut.
            expect(body).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/);
            expect(body).not.toMatch(/‍…/);
          }
        }
      }
    });
  }

  describe('with Intl.Segmenter', () => {
    cases();
  });

  // Hermes may have no Intl.Segmenter: the fallback must cut as well.
  describe('without Intl.Segmenter (the fallback)', () => {
    const intl = Intl as unknown as { Segmenter?: unknown };
    const original = intl.Segmenter;
    beforeAll(() => {
      intl.Segmenter = undefined;
    });
    afterAll(() => {
      intl.Segmenter = original;
    });
    cases();
  });

  it('cuts plain text byte for byte where it did before', () => {
    // A fixed pseudo-random mix of letters, accents, other scripts,
    // punctuation, curly quotes and runs of spaces, at every length to 150.
    const pieces = ['a', 'Z', '7', ' ', '  ', 'é', 'ü', 'ñ', 'ß', 'д', '中', 'の', '’', '“', '”', '.', ',', '?', '-', 'word', 'longer words'];
    let seed = 20261206;
    const next = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed;
    };
    let checked = 0;
    for (let length = 1; length <= 150; length += 1) {
      for (let variant = 0; variant < 6; variant += 1) {
        let title = '';
        while (title.length < length) title += pieces[next() % pieces.length];
        title = title.slice(0, length);
        for (const confidence of [0, 5, 50, 95, 100]) {
          expect(reminderBody(title, confidence)).toBe(previousReminderBody(title, confidence));
          checked += 1;
        }
      }
    }
    expect(checked).toBe(150 * 6 * 5);
  });

  it('cuts a title of single emoji where it did before', () => {
    // The old surrogate check already kept these whole.
    for (let pad = 55; pad <= 68; pad += 1) {
      const title = `${'h'.repeat(pad)}😀🏃🎉 done`;
      expect(reminderBody(title, 70)).toBe(previousReminderBody(title, 70));
    }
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
