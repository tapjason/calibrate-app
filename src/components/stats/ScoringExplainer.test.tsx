import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { cardLeanLine } from '@/components/share/cardCopy';
import { chartRead, chartReadTitle } from '@/components/stats/chartTakeaway';
import { holdRanges } from '@/components/ui/holdRanges';
import { LAST_LINE_SLACK } from '@/components/ui/lastLineSlack';
import { computeCalibrationPoints } from '@/engine/calibration';
import {
  DAILY_GOAL,
  MIN_N_BAND,
  MIN_N_CATEGORY,
  MIN_N_OVERALL,
  REST_DAY_EVERY,
  REST_DAYS_MAX,
  STREAK_CHECKPOINTS,
  STREAK_DAY_MIN,
  type ShareCard,
} from '@/types';

import { BADGE_META } from '@/constants/badges';

import { BADGES_INTRO, badgeRows, scoringSections } from './scoringCopy';
import { ScoringExplainer } from './ScoringExplainer';

const allText = () =>
  scoringSections()
    .flatMap((s) => [s.title, ...s.paragraphs])
    .join('\n');

// Roadmap D80 (the owner, 2026-11-25): medals, said once where badges are
// introduced, and never the word "sharp".
describe('scoringCopy, medals (D80)', () => {
  it('opens Badges with what the medals are', () => {
    expect(BADGES_INTRO).toBe(
      'Badges go Bronze, Silver, Gold, Platinum. Bronze comes with 20 scored answers; Silver and up say how far you can trust your gut in that category.',
    );
    const badges = scoringSections().find((s) => s.title === 'Badges');
    expect(badges?.paragraphs[0]).toBe(BADGES_INTRO);
    expect(badges?.paragraphs[1]).toMatch(/^Each category earns its own badge, so you can be Gold in one and just getting started in another\./);
    expect(badges?.paragraphs[1]).toContain('Above Bronze, the score has to clear the bar at its low end');
  });

  it('says no old tier name and never "sharp"', () => {
    const text = [allText(), ...badgeRows().map((r) => `${r.label} ${r.criteria}`)].join('\n');
    expect(text).not.toMatch(/sharp/i);
    // "a perfectly calibrated forecaster" is a plain word; the tier names aren't.
    expect(text).not.toMatch(/\b(?:Tracker|Forecaster|Oracle)\b/);
    for (const meta of Object.values(BADGE_META)) expect(meta.label).not.toMatch(/sharp/i);
  });
});

describe('scoringCopy (roadmap step 29)', () => {
  // The page explains the engine, so it must quote the engine's own numbers.
  it('states the minimums from the shared constants', () => {
    const text = allText();
    expect(text).toContain(`Why it waits for ${MIN_N_OVERALL}`);
    expect(text).toContain(`until ${MIN_N_OVERALL} answers are scored`);
    expect(text).toContain(`until ${MIN_N_CATEGORY} have in that category`);
    expect(text).toContain(`until it holds ${MIN_N_BAND}`);
  });

  // Record audit of 1.2.0: the lean rule has two halves (direction.ts):
  // outside luck's 80% and more than 5 points off (exactly 5 is calibrated).
  // Both places that state the rule state all of it.
  it('says a lean needs more than luck gives and more than 5 points', () => {
    expect(allText()).toContain(
      'A range leans when its calls came true clearly more or less often than you said, by more than luck gives and by more than 5 points.',
    );
    expect(allText()).toContain(
      'the app calls a lean only for a dot outside it and more than 5 points from what you said.',
    );
  });

  // Audit ruling S-5 (1.3.0): a pooled lean exists where no range has 10
  // (D89), said with the paragraph on when a range leans, not with the
  // chart's dots.
  // The bar is never less than 80% of the outcomes (`chanceRange`); the
  // give-or-take is the middle 80% itself.
  it('says "at least" of the grey bar and not of the give-or-take', () => {
    const waits = scoringSections().find((s) => s.title.startsWith('Why it waits for'));
    const paragraph = waits?.paragraphs.find((p) => p.includes('grey bar'));
    expect(paragraph).toContain('dot lands at least 8 times in 10 with that many predictions');
    expect(paragraph).toContain('on the same habits with different luck, 8 times in 10. ');
  });

  it('says a lean with no range at 10 is read from all the answers, "on average"', () => {
    const clause = `With fewer than ${MIN_N_BAND} answers in every range, a lean is read from all of them together and says "on average".`;
    const section = scoringSections().find((s) => s.title === `Why it waits for ${MIN_N_OVERALL}`)!;
    const paragraph = section.paragraphs.find((p) => p.includes(clause));
    expect(paragraph).toMatch(/^So your rating stays "calibrating"/);
    expect(paragraph).not.toMatch(/grey bar/);
    expect(allText().split(clause)).toHaveLength(2);
  });

  // D69 (e): another category close to the due day is counted on Insights,
  // beside a late move and new words, so the page names all three. Round 7:
  // "that close" pointed back at the delete's old window, which is gone, so
  // the window is named.
  it('names every late change Insights counts', () => {
    expect(allText()).toContain(
      'The same goes for a due date moved later, new words or another category, from the day before the due day.',
    );
  });

  // Review round 7 (owner decision 2026-11-19): an open prediction deleted on
  // any day after the day it was logged is counted, not only from the eve;
  // and, on the day it was logged too, one already due (`deletionCounts`). A
  // Can't tell is counted the same way (the owner's list item 20).
  it('says which deletions Insights counts, by the round 7 rule', () => {
    const text = allText();
    expect(text).toContain(
      "If it had a scored answer, or was still open or Can’t tell and either logged before the day it was deleted or already due, Insights says how many were, so a deleted miss is still counted.",
    );
    expect(text).not.toContain('was due that day or the next');
  });

  // Review 2026-11-19 (D71 (a)): Erase clears the integrity counts now, so
  // the page no longer claims a miss can never disappear, and says what
  // clears them. Account deletion clears them too (re-review 2026-11-19).
  it('says what clears the counts, and claims no more than it keeps', () => {
    const text = allText();
    expect(text).not.toMatch(/can['’]t disappear without a trace/);
    expect(text).toContain(
      'Only this phone keeps these counts; erasing your data here, deleting your account or deleting the app clears them.',
    );
    expect(text).not.toContain('or deleting the app, clears them');
  });

  // Step 184 (D65), widened in review rounds 6 and 7: the store's rule, in
  // the answered hint's words. Said before the day-logged sentence, which
  // exempts a category fixed on the day a prediction was logged from this
  // count too. "Logged", not "made": new words don't move that day (round 7).
  it('names the moved answers Insights counts, before the slip the day it was logged', () => {
    const sentence =
      'Insights also counts a scored answer that ends up in a different category from the one it had at the end of the day it was logged; a category change made while it was open, that close to the due day, is counted once, as a late change.';
    const slip = "A change on the day a prediction was logged isn’t counted while it isn’t due yet: that’s fixing a slip.";
    const counted = scoringSections()
      .find((s) => s.title === "What doesn’t count")
      ?.paragraphs.find((p) => p.includes(sentence));
    expect(counted).toBeDefined();
    expect(counted).toContain(
      `from the day before the due day. ${sentence} ${slip} Only this phone keeps these counts; erasing your data here, deleting your account or deleting the app clears them.`,
    );
    expect(allText()).not.toMatch(/day a prediction was made/);
  });

  // D76: the Warm-up's bridge no longer gives the study's figures, so the
  // page does, where it says what the rating measures (D90's name).
  it('gives the planning study’s figures', () => {
    const measures = scoringSections().find((s) => s.title === 'What your rating measures');
    expect(measures?.paragraphs).toContain(
      'People are most overconfident about their own plans. In one study, students who expected to finish a big school project in 34 days took 56.',
    );
  });

  // D76: an answer's details now say only that a category move is counted;
  // the whole rule, as the details said it until then, is here.
  it('keeps the whole category-move rule the answered details used to give', () => {
    const text = allText();
    // A scored answer that ends up elsewhere than at the end of its logged day.
    expect(text).toContain(
      'Insights also counts a scored answer that ends up in a different category from the one it had at the end of the day it was logged',
    );
    // A change while open, from the eve of the due day, counted once as late.
    expect(text).toContain('another category, from the day before the due day');
    expect(text).toContain('a category change made while it was open, that close to the due day, is counted once, as a late change');
    // Never on the day it was logged while it isn't due yet.
    expect(text).toContain("A change on the day a prediction was logged isn’t counted while it isn’t due yet");
  });

  // Rest days are said under Your streak, where the voice pass sends the
  // streak row's rest-day words (D76).
  it('explains rest days under Your streak', () => {
    const streak = scoringSections().find((s) => s.title === 'Your streak');
    expect(streak?.paragraphs.join(' ')).toMatch(/save a rest day, up to \d+\. A day that doesn’t count uses one/);
  });

  // Roadmap D60: badges follow the record both ways, and the page says so
  // (blind playtest 2026-11-13c, finding 16: two testers had to guess).
  it('says a badge can go back', () => {
    expect(allText()).toContain('A badge follows the record both ways');
  });

  // Roadmap D2 and D17: what makes a day count, and the day's goal, from the
  // engine's own constants.
  it('says what a streak day takes, and the goal beside it', () => {
    expect(STREAK_DAY_MIN).toBe(1);
    expect(allText()).toContain('A day counts when you log or answer at least one prediction in it');
    expect(DAILY_GOAL).toBe(3);
    // Spelled out: it starts the sentence (roadmap step 95).
    expect(allText()).toContain('Three a day is the daily goal.');
    expect(allText()).toContain("the streak doesn’t need it");
  });

  // Decided 2026-10-07 (roadmap step 87): rest days, from the engine's constants.
  it('says how rest days are saved and spent', () => {
    expect(allText()).toContain(
      `Every ${REST_DAY_EVERY} days that count save a rest day, up to ${REST_DAYS_MAX}.`,
    );
    expect(allText()).toContain('Every 7 days that count save a rest day, up to 2.');
  });

  // Decided 2026-10-06: the checkpoints, from the engine's own list.
  it('names the streak milestones', () => {
    expect(allText()).toContain(
      `The milestones are ${STREAK_CHECKPOINTS.slice(0, -1).join(', ')} and ${STREAK_CHECKPOINTS[STREAK_CHECKPOINTS.length - 1]} days, then every year after that.`,
    );
    expect(allText()).toContain('The milestones are 7, 30, 100 and 365 days');
  });

  // CLAUDE.md §9: practice stays out of the score like the Warmup (step 95).
  it('names the daily practice among what does not count', () => {
    expect(allText()).toContain(
      'And the Warmup and the daily trivia, which are kept apart from your real record.',
    );
  });

  // CLAUDE.md's bucket convention: lower bound inclusive, top band closed.
  it('describes the five bands and their edges as the engine draws them', () => {
    const text = allText();
    expect(text).toContain('0–20%, 20–40%, 40–60%, 60–80% and 80–100%');
    expect(text).toContain('exactly 20% goes in 20–40%, and 100% goes in 80–100%');
  });

  // CLAUDE.md's worked examples: 0.90 vs 0.50 → 60; misses 5, 20, 35 in
  // bands of 20, 10, 20 → a count-weighted 20 → 80 (roadmap D24).
  it("uses CLAUDE.md's worked examples", () => {
    const text = allText();
    expect(text).toContain('a 40-point miss, and a rating of 60');
    expect(text).toContain(
      'misses of 5, 20 and 35 points in ranges of 20, 10 and 20 calls, the average miss is 20, so your rating is 80',
    );
    expect(text).toContain('with each range counting in proportion to the calls in it');
  });

  // D90 (1.3.0 playtest): the overall number is "your rating" on this page,
  // and the formula's paragraph says once that a category's score is the same
  // sum over its own answers.
  it('names the overall number "your rating", and a category’s number its score', () => {
    const worked = scoringSections().find((s) => s.title === 'How it’s worked out');
    expect(worked?.paragraphs[1]).toContain(
      'The gap is the miss. Your rating is 100 minus your average miss, with each range counting in proportion to the calls in it: a range of fifty counts for more than a range of one. A category’s score is worked out the same way from its own answers.',
    );
    const text = allText();
    expect(text).toContain('The streak is about the habit, not your rating:');
    expect(text).toContain('answers, which stay out of your rating, the streak and your recaps.');
    expect(text).toContain('and it made your rating easy to pad.');
    expect(text).toContain('A deleted prediction leaves your rating.');
    expect(text).toContain('half the spread of the middle 80% of those ratings, either side of your rating.');
    expect(text.match(/A category’s score is worked out the same way/g)).toHaveLength(1);
  });

  // Roadmap D24: one paragraph on the Brier score, with what good looks like.
  it('explains the Brier score in one paragraph', () => {
    const brier = scoringSections().find((s) => s.title === 'The Brier score');
    expect(brier?.paragraphs).toHaveLength(1);
    // Roadmap D35: against the person's own base rate, not always saying 50%.
    expect(brier?.paragraphs[0]).toContain('how often your calls came true');
  });

  // Roadmap D23: no bonus for a number, anywhere in the explanation.
  it('no longer mentions the integrity bonus', () => {
    expect(allText()).not.toMatch(/integrity|bonus|35%/i);
  });

  it('lists the five badges in ladder order with their criteria', () => {
    expect(badgeRows().map((r) => r.label)).toEqual([
      'Getting started',
      'Bronze',
      'Silver',
      'Gold',
      'Platinum',
    ]);
    expect(badgeRows()[2].criteria).toBe('Above 70 at its low end, with 20 or more scored answers');
    expect(badgeRows()[0].criteria).toBe('Fewer than 20 scored here');
  });
});

describe('ScoringExplainer', () => {
  // The way out is ScoringSheet's pinned bar (blind playtest 2026-11-12e,
  // finding 1), tested there.
  it('renders every section and the badge legend, with no × in the scroll', () => {
    render(<ScoringExplainer />);
    for (const section of scoringSections()) {
      expect(screen.getByText(section.title)).toBeTruthy();
    }
    expect(screen.getByTestId('scoring-badge-oracle').props.accessibilityLabel).toBe(
      'Platinum: Above 90 at its low end, with 100 or more scored answers',
    );
    expect(screen.queryByTestId('scoring-close')).toBeNull();
  });

  // 1.3.0, on a simulator: the Badges intro laid out four lines and drew
  // three, its frame a hair under 88 pt (lastLineSlack.ts). Jest draws
  // nothing; it holds that every text here carries the slack and that the
  // intro is all there. That iOS draws "category." is seen only on a device.
  it('gives every text the last-line slack, and keeps the Badges intro whole', () => {
    render(<ScoringExplainer />);
    expect(screen.getByText(BADGES_INTRO)).toBeTruthy();
    type Instance = ReturnType<typeof screen.getByTestId>;
    const texts = screen.root.findAll((node: Instance) => node.type === 'Text');
    // The title, each heading and paragraph, and the five badge rows' two lines.
    const paragraphs = scoringSections().reduce((n, s) => n + 1 + s.paragraphs.length, 0);
    expect(texts).toHaveLength(1 + paragraphs + 2 * badgeRows().length);
    for (const text of texts) {
      expect(StyleSheet.flatten(text.props.style).paddingBottom).toBe(LAST_LINE_SLACK);
    }
  });

  // Roadmap D27: from Today's identity line the sheet opens at Badges.
  it('reports where the Badges section starts', () => {
    const onSectionLayout = jest.fn();
    render(<ScoringExplainer onSectionLayout={onSectionLayout} />);
    fireEvent(screen.getByTestId('scoring-section-badges'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 840, width: 375, height: 300 } },
    });
    expect(onSectionLayout).toHaveBeenCalledWith('Badges', 840);
  });

  // At 320 and 375pt the list of bands broke "0–" / "20%" (DESIGN_SYSTEM §7.9).
  it('holds every range in the bands paragraph together', () => {
    render(<ScoringExplainer />);
    expect(
      screen.getByText(holdRanges('0–20%, 20–40%, 40–60%, 60–80% and 80–100%'), { exact: false }),
    ).toBeTruthy();
  });

  // Roadmap D60 (c): a tester from a friend's 🟩🟧 read them as Wordle (blind
  // playtest 2026-11-13b, run 5). Their meaning, in the key's own words.
  it('says what the shared squares mean, and when they come', () => {
    const squares = scoringSections().find((s) => s.title === 'The squares on a shared card');
    const text = squares?.paragraphs.join(' ') ?? '';
    for (const part of ['🟩 no clear lean', '🟧 too sure', '🟦 too cautious', `⬜ a range with fewer than ${MIN_N_BAND}`, "They aren’t right and wrong"]) {
      expect(text).toContain(part);
    }
  });

  // The image lost its strip of marks in 1.2.0 (D86): it says its read in one
  // sentence, so the strip's key went from here too. The review of 1.2.0: the
  // example quoted "too sure", which a one-sided card never prints, so it is
  // now held to what the card's own functions word for a one-sided read.
  it('says the image sums up its read in one sentence, quoting the card’s own words, with no strip', () => {
    const squares = scoringSections().find((s) => s.title === 'The squares on a shared card');
    const text = squares?.paragraphs.join(' ') ?? '';
    // One range too sure, through the engine, so the luck rule (D35) decides.
    const buckets = computeCalibrationPoints(
      Array.from({ length: 60 }, (_, i) => ({ confidence: 88, yes: i < 45 })),
    ).buckets;
    const read = chartRead(buckets);
    expect(read?.kind).toBe('lean');
    const said = `${chartReadTitle(read!, 'me')}.`;
    // What the card itself prints over the same buckets.
    const card: ShareCard = {
      categories: [{ category: 'health', badge_level: 'sharp' }],
      rating: 87,
      total_resolved: 60,
    };
    expect(cardLeanLine(card, buckets)).toBe(said);
    expect(text).toContain(`The image sums it up in one sentence, like “${said}”`);
    expect(text).toContain('The image sums it up in one sentence, like “I’m overconfident at 80–100%.”');
    for (const gone of ['strip', '○', '▼', '▲', '•', ' – none', 'The image says the same']) {
      expect(text).not.toContain(gone);
    }
  });
});
