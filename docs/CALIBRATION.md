# Fairly Sure — Calibration Math Reference

Expands the "Calibration Engine (authoritative)" section of `CLAUDE.md`, which wins on any
conflict: what the code does (`src/engine/calibration.ts`, `chance.ts`, `sameDay.ts`,
`corrections.ts`, `streak.ts`; `src/store/statsStore.ts`), verified against the unit tests.
Engine functions are pure: `Prediction` objects in, numbers out. Each rule's history is in its
D row (`docs/design/UI_ROADMAP.md` §2) and in git.

---

## 1. What counts

**Calibratable** (feeds calibration, Brier and badge counts) only when
`p.status ∈ { 'resolved_yes', 'resolved_no' }`. Not `pending` or `skipped`: counting a skip
would reward dismissing one's own predictions.

**Same-day answers aren't scored** (D41): a Yes or No on the day the prediction was made
(`isSameDayAnswer`) is dropped first (`scoredOnly`), so "scored" below excludes it. "Made" is
`scoredFrom(p)`: `created_at`, or `title_edited_at` after new words (D45). Both days are read in
the UTC offset stored with that moment (migration 018; `scoredFromOffset`, `isOnMadeDay`), else
the phone's zone, so changing zone can't re-score anything; across a DST change the boundary
moves by the change. Offsets sync only with Supabase migration 011 and `UTC_OFFSET_SYNC` on.

**Deletes and category moves go by the logged day** (`isOnLoggedDay`: `created_at` and now in
`created_utc_offset_min`; a rewording never moves it). Counted on Insights, this phone only:

- **Deletions** (`deletionCounts`): a scored Yes or No, or an open or "Can't tell" prediction
  deleted after its logged day (on it, only once due). "Use another number" works only on the
  logged day (`canRenumber`), so it is never counted.
- **Category moves:** a scored answer ending in a different category from its logged day's end
  (`categoryChangeRemembered`, migration 019; `answerCountedAsMoved`, 022). A change while open,
  from the eve of the due day but not on the logged day, counts once as a late change
  (`categoryChangeCounts`) instead.
- **Late due-date moves and rewordings** (`postponementCounts`, `rewordingCounts`): from the eve
  of the due day (the phone's day), never on the day made (the offset reading above).

| Aggregate | Pending | Skipped | Yes/no |
|---|:---:|:---:|:---:|
| `total_predictions`, `predictions_made` | ✅ | ✅ | ✅ |
| `total_resolved`, `predictions_resolved` | ❌ | ❌ | scored only |
| Buckets, Brier | ❌ | ❌ | scored only |
| Streak | day logged | day logged | days logged and answered (same-day too) |

---

## 2. Confidence buckets

```
[0,20)   [20,40)   [40,60)   [60,80)   [80,100]
```

`bucketIndex = floor(confidence / 20)`, `confidence ≥ 100` into the top, so `20 → [20,40)` and
`80 → [80,100]`. Only buckets with a calibratable prediction exist: empty ones are absent, not
zero-error. `BucketStat.high` is `(index+1) × 20`, inclusive only for the top.

---

## 3. Per-bucket statistics

```
stated_confidence_mean = mean(confidence of predictions in bucket)   // 0..100
actual_rate            = resolved_yes / total_resolved_in_bucket     // 0..1
bucket_error           = | stated_confidence_mean / 100 − actual_rate |  // 0..1
```

The mean of the stated confidences, not the midpoint (the standard reliability diagram).

---

## 4. Overall rating

```
rating = 100 − ( Σ(n_b × bucket_error_b) / N × 100 )

  over non-empty buckets b; n_b = yes/no predictions in b; N = Σ n_b
```

- `[0, 100]` by the algebra; the clamp only guards float drift. Stored unrounded in
  `calibration_rating` and, per category, `calibration_score`.
- **Weighted by count** (D24): equal to the old unweighted mean for one bucket or equal sizes.
- **Empty:** `computeCalibration([])` → `{ rating: 0, buckets: [] }`; check `buckets.length`.
- **Absolute, not squared:** squared error squeezes most people into 84–100 (90% said, 50%
  right scores 84, under Gold's 85); absolute drops about a point per point off.

### Worked examples (required fixtures)

| Scenario | stated_mean | actual_rate | bucket_error | rating |
|----------|:---:|:---:|:---:|:---:|
| Perfect (10 preds @ 90%, 9 yes) | 0.90 | 0.90 | 0.00 | **100** |
| Slightly off (@ 90%, 85% yes) | 0.90 | 0.85 | 0.05 | **95** |
| Moderately overconfident (@ 80%, 60% yes) | 0.80 | 0.60 | 0.20 | **80** |
| Badly overconfident (@ 90%, 50% yes) | 0.90 | 0.50 | 0.40 | **60** |
| Underconfident (@ 60%, 85% yes) | 0.60 | 0.85 | 0.25 | **75** |
| Multi-bucket (errors 0.05 n=20, 0.20 n=10, 0.35 n=20) | — | — | weighted mean 0.20 | **80** |
| Weighting matters (errors 0.05 n=50, 0.45 n=1) | — | — | weighted mean 0.0578 | **94.2** (unweighted: 75) |

### Give-or-take

`computeRatingRange` resamples the scored answers (`RATING_RESAMPLES`, 400, deterministic) and
sets half the middle 80%'s width either side of the rounded rating ("87, give or take 3"):
centred on the rating, since resampling only adds error. Whole points, `0..100`; `null` with
nothing scored. Each category has its own, which its badge uses (§5).

### Brier score (secondary)

```
brier = (1/N) × Σ over yes/no predictions of (confidence/100 − outcome)²
        outcome = 1 for resolved_yes, 0 for resolved_no
```

`computeBrier`; `null` with nothing resolved; lower is better; rewards sharpness too. Shown from
`BRIER_MIN_N` (50) scored answers (D62). Yardstick (D35): `computeBrierBaseline` = `p(1 − p)`,
`p` the share that happened. `brierEdge`: `'alike'` under `BRIER_EDGE_MIN` (0.01);
`'about_same'` when a paired bootstrap's middle 80% of the gap holds 0; else `'better'` or
`'worse'`. Fixtures: 10 @ 90%, 9 yes → **0.09**; 10 @ 50% → **0.25**; 1 @ 100%, no → **1**.

---

## 4a. Minimum-N gating

```
MIN_N_OVERALL  = 20   // UserStat.rating_is_provisional  = total_resolved < 20
MIN_N_CATEGORY = 20   // CategoryStat.score_is_provisional = predictions_resolved < 20 (D46)
```

`isRatingProvisional` and `isScoreProvisional` are pure; the store persists them. A provisional
score is computed, never headlined. Every badge above `tracker` needs ≥ 20 resolved, so the
badge gates enforce "nothing above tracker while provisional".

---

## 5. Badge levels (per category)

`evaluateBadge(predictionsResolved, calibrationScore, giveOrTake = 0)` returns the highest
badge, top-down, at the score's **low end** (D35): `low = calibrationScore − max(0, giveOrTake)`.

| Badge (shown as) | Criteria |
|---|---|
| `oracle` (Platinum) | `low > 90` **and** `resolved ≥ 100` |
| `sharp` (Gold) | `low > 85` **and** `resolved ≥ 50` |
| `forecaster` (Silver) | `low > 70` **and** `resolved ≥ 20` |
| `tracker` (Bronze) | `resolved ≥ 20` |
| `guesser` (Getting started) | default floor |

Scores strict `>` (a low end of exactly 85 isn't Gold); counts inclusive `≥`. `nextBadge` (same
arguments) returns the next rung on `guesser → tracker → forecaster → sharp → oracle`, purely
positionally, with its thresholds: tracker `needResolved: 20`; forecaster `20` and
`needScore: 70`; sharp `50`, `85`; oracle `100`, `90`; `null` after oracle.

---

## 6. Streak

`streakStatus(predictions, now)` (`computeStreak` is its length) counts **local calendar days**
with at least `STREAK_DAY_MIN` (1) done: a prediction counts on its day logged and on its day
answered yes or no. A skip earns nothing; a same-day answer counts. `DAILY_GOAL` (3) fills dots.

- **Rest days:** every `REST_DAY_EVERY` (7) counted days save one, up to `REST_DAYS_MAX` (2); a
  missed past day spends one without adding to the streak; with none left the run ends.
  Replayed from the first counted day, never stored, so every device agrees.
- **Expiry:** with `now`, today isn't judged until it's over; an uncovered missed day reads `0`.
- **Day key:** the device's local day (`localTime.ts`), compared as dates (DST-proof); a UTC day
  once broke a Pacific user's streak. The same rule drives `patterns.ts`, `trends.ts`,
  `wrapped.ts`. Jest pins UTC; other zones use `__setTimeZoneForTests`.
- **Checkpoints:** 7, 30, 100, 365 days, then yearly (`isStreakCheckpoint`). Empty → `0`.

---

## 7. Integrity bonus (dropped, D23)

Still set and synced: `integrity_bonus = (35 ≤ confidence ≤ 65)`. Nothing shows or rewards it;
the `prediction_logged` event carries it as a coverage measure.
