import type { Prediction } from '@/types';

import { beforeAnswerNote, HABIT_TIP, sameDayHeadsUp } from './beforeAnswer';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m, d, h, 0, 0, 0);
// Tue 10 Nov 2026, 9:30 PM local.
const now = new Date(2026, 10, 10, 21, 30);

const open = (over: Partial<Prediction> = {}): Prediction => ({
  id: 'p1',
  user_id: 'u',
  title: 'Walk 5k',
  category: 'health',
  confidence: 70,
  created_at: at(2026, 10, 1).toISOString(),
  due_date: at(2026, 10, 13).toISOString(),
  status: 'pending',
  resolved_at: null,
  reflection: null,
  integrity_bonus: false,
  ...over,
});

// Record audit 2026-11-23: "won't be scored", not "won't count", since a
// same-day answer still keeps the streak; the same for a rewording.
describe('sameDayHeadsUp', () => {
  it('says the answer won’t be scored, logged or reworded', () => {
    expect(sameDayHeadsUp(false)).toBe(
      'Heads up: an answer today won’t be scored, because you logged it today. Tomorrow it will.',
    );
    expect(sameDayHeadsUp(true)).toBe(
      'Heads up: an answer today won’t be scored, because you reworded it today. Tomorrow it will.',
    );
    expect(sameDayHeadsUp(false)).not.toMatch(/count/);
  });
});

// 1.1.3 (the owner's note #55): Resolve says, itself, what Answer it now's
// confirmation used to.
describe('beforeAnswerNote', () => {
  it('says it is early for an open one not due yet, in the due line’s words', () => {
    expect(beforeAnswerNote(open(), false, now)).toEqual({
      kind: 'early',
      text: 'It’s due in\u00A03\u00A0days. Know already? Go ahead.',
    });
    expect(beforeAnswerNote(open({ due_date: at(2026, 10, 11).toISOString() }), false, now)?.text).toBe(
      'It’s due tomorrow. Know already? Go ahead.',
    );
    // Beyond a week, the date with its weekday (§7.11).
    expect(
      beforeAnswerNote(open({ due_date: at(2026, 10, 27).toISOString() }), false, now)?.text,
    ).toMatch(/^It’s due Nov\s27\s\(Friday\)\. Know already\? Go ahead\.$/);
    // A repeat changes nothing about the early line.
    expect(beforeAnswerNote(open(), true, now)?.kind).toBe('early');
  });

  it('says nothing once it is due, or past due', () => {
    expect(beforeAnswerNote(open({ due_date: at(2026, 10, 10).toISOString() }), false, now)).toBeNull();
    expect(beforeAnswerNote(open({ due_date: at(2026, 10, 9).toISOString() }), false, now)).toBeNull();
  });

  it('gives the same-day note instead of the early line on the day it was logged', () => {
    const today = open({ created_at: at(2026, 10, 10, 9).toISOString() });
    expect(beforeAnswerNote(today, false, now)).toEqual({
      kind: 'same-day',
      text: sameDayHeadsUp(false),
    });
  });

  // D62: the habit tip only when the same words were answered before.
  it('adds the habit tip on a repeat only', () => {
    const today = open({ created_at: at(2026, 10, 10, 9).toISOString() });
    expect(beforeAnswerNote(today, true, now)?.text).toBe(`${sameDayHeadsUp(false)} ${HABIT_TIP}`);
    expect(HABIT_TIP).toBe('For something you do every day, log the next one the evening before.');
  });

  it('says it was reworded, without the habit tip, after new words today', () => {
    const reworded = open({ title_edited_at: at(2026, 10, 10, 9).toISOString() });
    expect(beforeAnswerNote(reworded, true, now)).toEqual({
      kind: 'same-day',
      text: sameDayHeadsUp(true),
    });
  });

  it('keeps the same-day note for a Can’t tell answered that day, never the early line', () => {
    const skipped = open({
      status: 'skipped',
      created_at: at(2026, 10, 10, 9).toISOString(),
      resolved_at: at(2026, 10, 10, 10).toISOString(),
    });
    expect(beforeAnswerNote(skipped, false, now)?.kind).toBe('same-day');
    const skippedEarlier = open({ status: 'skipped', resolved_at: at(2026, 10, 2).toISOString() });
    expect(beforeAnswerNote(skippedEarlier, false, now)).toBeNull();
  });
});
