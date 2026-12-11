// The way from Today's own line to Insights with "See what’s here so far"
// open (1.3.0 B1; D85). A route parameter, read once by the Insights tab and
// cleared there, the way History reads and clears `range`: the fold is still
// closed on every visit made from the tab bar.

/** The parameter Insights reads: `1` opens the fold. */
export const EARLY_PARAM = 'early';

/** Where Today's own line goes: the Insights tab, its fold open. */
export const INSIGHTS_SO_FAR_PATH = `/insights?${EARLY_PARAM}=1`;

/** Whether a route parameter asks for the fold open. */
export function asksForEarly(value: string | string[] | undefined): boolean {
  return value === '1';
}
