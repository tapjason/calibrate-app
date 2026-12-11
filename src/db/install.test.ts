// 1.3.0, plan A4: whether the database shows earlier use, which decides, at a
// launch with no settings record, that an install is fresh.

import type { PracticeAnswer, Prediction } from '@/types';

import { wipeEverythingOnDevice } from './account';
import { enqueueEvent } from './analytics';
import { saveAgeBucket } from './ageBucket';
import { setDbForTests } from './client';
import { upsertEntitlement } from './entitlements';
import { hasEarlierUseOnDevice } from './install';
import { savePracticeAnswer } from './practice';
import { deletePrediction, insertPrediction } from './predictions';
import { createTestDb } from './testing';
import { saveWarmupProgress, saveWarmupRecord } from './warmup';

const prediction = (id: string, user_id: string): Prediction => ({
  id,
  user_id,
  title: 't',
  category: 'work',
  confidence: 50,
  created_at: '2026-01-01T00:00:00.000Z',
  due_date: '2026-02-01T00:00:00.000Z',
  status: 'pending',
  resolved_at: null,
  reflection: null,
  integrity_bonus: false,
});

const practiceAnswer: PracticeAnswer = {
  day: 20_734,
  slot: 0,
  question: {
    id: 'north:Rome|New York',
    kind: 'north',
    prompt: 'Which is farther north?',
    options: ['Rome', 'New York'],
    correctIndex: 0,
    fact: 'Rome is about 1° farther north than New York (41.9°N against 40.7°N).',
  },
  picked: 0,
  correct: true,
  confidence: 70,
  answered_at: '2026-10-08T12:00:00.000Z',
};

beforeEach(async () => {
  setDbForTests(await createTestDb());
});

afterEach(() => {
  setDbForTests(null);
});

describe('hasEarlierUseOnDevice', () => {
  it('is false on an empty database', async () => {
    await expect(hasEarlierUseOnDevice()).resolves.toBe(false);
  });

  it('is true with a finished Warm-up', async () => {
    await saveWarmupRecord({ completed_at: '2026-11-01T09:00:00.000Z', answers: [{ confidence: 70, correct: true }] });
    await expect(hasEarlierUseOnDevice()).resolves.toBe(true);
  });

  it('is true with a Warm-up begun (a pick, no answer yet)', async () => {
    await saveWarmupProgress({
      question_ids: [],
      answers: [],
      pick: { question_id: 'q1', option: 0, confidence: null },
    });
    await expect(hasEarlierUseOnDevice()).resolves.toBe(true);
  });

  it('is true with a prediction under any account', async () => {
    await insertPrediction(prediction('a', 'someone-else'));
    await expect(hasEarlierUseOnDevice()).resolves.toBe(true);
  });

  it('is true with only a deletion’s tombstone left', async () => {
    await insertPrediction(prediction('a', 'local-guest'));
    await deletePrediction('a', { counted: true });
    await expect(hasEarlierUseOnDevice()).resolves.toBe(true);
  });

  it('is true with a trivia answer', async () => {
    await savePracticeAnswer(practiceAnswer);
    await expect(hasEarlierUseOnDevice()).resolves.toBe(true);
  });

  it('ignores what a first launch can write before the settings are read', async () => {
    await enqueueEvent({
      id: 'e1',
      user_id: 'local-guest',
      name: 'warmup_started',
      props: {},
      created_at: '2026-12-11T09:00:00.000Z',
    });
    await saveAgeBucket({ lowerBound: 18, upperBound: null });
    await upsertEntitlement({ is_plus: false, source: 'none', expires_at: null });
    await expect(hasEarlierUseOnDevice()).resolves.toBe(false);
  });

  it('is false again after Erase', async () => {
    await saveWarmupRecord({ completed_at: '2026-11-01T09:00:00.000Z', answers: [{ confidence: 70, correct: true }] });
    await insertPrediction(prediction('a', 'local-guest'));
    await savePracticeAnswer(practiceAnswer);
    await wipeEverythingOnDevice();
    await expect(hasEarlierUseOnDevice()).resolves.toBe(false);
  });

  it('throws when the database is not open', async () => {
    setDbForTests(null);
    await expect(hasEarlierUseOnDevice()).rejects.toThrow();
  });
});
