import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { FoldBody } from '@/components/ui/FoldBody';
import { FoldToggle } from '@/components/ui/FoldToggle';
import { holdRanges } from '@/components/ui/holdRanges';
import { lastLineSlack } from '@/components/ui/lastLineSlack';
import { colors, space, type } from '@/constants/theme';

interface ChartKeyProps {
  /** Its first line, on Insights (D94); the scatter's sits under the chart. */
  glance?: string;
  /** What the marks mean (`chartKeyCopy`), or '' with nothing more to name. */
  caption: string;
}

/**
 * "How to read this chart", the key under every chart (DESIGN_SYSTEM §7.2),
 * folded to start (owner, 2026-11-23: 85 words under the chart). It sits
 * outside the chart's own accessible element, so its button stays reachable.
 */
export function ChartKey({ glance, caption }: ChartKeyProps) {
  const [shown, setShown] = useState(false);
  return (
    <>
      {/* "Hide the key", not "Hide": the open toggle's only name (code
          review 2026-11-23). */}
      <FoldToggle
        label="How to read this chart"
        openLabel="Hide the key"
        expanded={shown}
        onPress={() => setShown((v) => !v)}
        style={styles.toggle}
        testID="chart-key-toggle"
      />
      <FoldBody expanded={shown}>
        {glance ? (
          <Text style={styles.line} testID="chart-glance">
            {holdRanges(glance)}
          </Text>
        ) : null}
        {caption ? (
          <Text style={styles.line} testID="chart-caption">
            {caption}
          </Text>
        ) : null}
      </FoldBody>
    </>
  );
}

const styles = StyleSheet.create({
  toggle: { marginTop: space.xs },
  // `lastLineSlack`: under the chart, far enough down Insights that iOS could
  // leave a caption's last line undrawn (How scoring works, 1.3.0).
  line: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary, marginTop: space.xs },
});
