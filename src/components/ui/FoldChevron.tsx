import { Icon } from '@/components/ui/Icon';
import { colors } from '@/constants/theme';

/** The chevron's size, so a row without one can keep its place (`CategoryBadge`). */
export const FOLD_CHEVRON_SIZE = 14;

interface FoldChevronProps {
  /** Down while the fold is closed, up while it is open. */
  expanded: boolean;
  testID?: string;
}

/**
 * The fold pattern's chevron (DESIGN_SYSTEM §7.1, "More about your record"):
 * 14 pt in `textSecondary`, beside the words that open the fold. Decorative,
 * as every `Icon` is: the button it sits in says expanded or collapsed.
 */
export function FoldChevron({ expanded, testID }: FoldChevronProps) {
  return (
    <Icon
      sf={expanded ? 'chevron.up' : 'chevron.down'}
      fallback={expanded ? 'chevron-up' : 'chevron-down'}
      size={FOLD_CHEVRON_SIZE}
      color={colors.textSecondary}
      testID={testID}
    />
  );
}
