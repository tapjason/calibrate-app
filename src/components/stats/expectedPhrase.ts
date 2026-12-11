// Presentation helper: an expected count in words, shared by Wrapped, practice
// and the chart's headline (roadmap D57).
//
// The function lives in src/constants/expectedPhrase.ts since 1.3.0 B2, so
// the weekly digest (src/notifications, L5) words the week as the week card
// does without importing a component file. This path stays for the
// components that import it.

export { expectedPhrase } from '@/constants/expectedPhrase';
