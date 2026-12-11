// The one read of a record's lean (D89; src/engine/read.ts), as a store-level
// module like ./text.ts: components word the read without importing the
// engine (src/components/layering.test.ts) or a store they don't need.

export { bothSides, chartRead, closeToSaid, headlineRange, pooledAnswers, recordRead } from '@/engine/read';
export type { ChartRead, PooledAnswers, RecordRead } from '@/engine/read';
