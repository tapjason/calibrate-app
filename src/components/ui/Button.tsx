import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { colors, radius, type } from '@/constants/theme';

import { lastLineSlack } from './lastLineSlack';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  testID?: string;
  /** Spoken instead of `label` — for labels like "+5" that mean nothing aloud. */
  accessibilityLabel?: string;
  /** What the tap does, where the label alone doesn't say it. */
  accessibilityHint?: string;
  /**
   * The button sits on a `surfaceSunken` card (a nudge, a prompt). A secondary
   * button's outline then takes `textTertiary`: `controlBorder` is 2.93:1 on
   * the sunken fill in light, under the 3:1 a control's edge needs (step 195).
   */
  onSunken?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// DESIGN_SYSTEM §6.1 `press`: scale 0.97 on a stiff spring, ~120 ms. Under
// Reduce Motion it becomes a plain opacity dip — feedback without movement.
const PRESS_SCALE = 0.97;
const SPRING = { damping: 20, stiffness: 320 };
const DISABLED_OPACITY = 0.4;

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  testID,
  accessibilityLabel,
  accessibilityHint,
  onSunken = false,
}: ButtonProps) {
  const reduceMotion = useReducedMotion();
  const pressed = useSharedValue(0);

  // The dimming lives here, with the press, not in a static style: under
  // Reduce Motion the press dip set an opacity of its own, which came later
  // in the style list and drew a disabled button at full strength (blind
  // playtest 2026-11-01, run 4).
  const rest = disabled ? DISABLED_OPACITY : 1;
  const pressStyle = useAnimatedStyle(() =>
    reduceMotion
      ? { opacity: rest * (1 - pressed.value * 0.2) }
      : { opacity: rest, transform: [{ scale: 1 - pressed.value * (1 - PRESS_SCALE) }] },
  );

  return (
    <AnimatedPressable
      testID={testID}
      onPress={onPress}
      onPressIn={() => {
        pressed.value = reduceMotion ? 1 : withSpring(1, SPRING);
      }}
      onPressOut={() => {
        pressed.value = reduceMotion ? 0 : withSpring(0, SPRING);
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      style={[
        styles.base,
        styles[variant],
        onSunken && variant === 'secondary' && styles.secondaryOnSunken,
        pressStyle,
      ]}
    >
      <Text style={[styles.labelBase, styles[`label_${variant}`]]}>{label}</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    // 44pt: Apple's minimum comfortable tap target.
    minHeight: 44,
    paddingVertical: 12,
    paddingHorizontal: 20,
    // Capsule (DESIGN_SYSTEM §4).
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // One tinted primary per screen: action fill, white label 6.29:1.
  primary: { backgroundColor: colors.action },
  // Neutral: surface fill with a 3:1 outline so it reads as a control on
  // white as well as on the canvas. Resolve's Yes and No both use this.
  secondary: {
    backgroundColor: colors.surface,
    borderColor: colors.controlBorder,
    borderWidth: 1,
  },
  // On a sunken card: 4.66:1 there in light, 4.92:1 in dark (theme.test.ts).
  secondaryOnSunken: { borderColor: colors.textTertiary },
  // Destructive actions only (erase, delete) — never an outcome. Outlined,
  // not filled: HIG Buttons, "Don't assign the primary role to a button that
  // performs a destructive action" (roadmap step 81). The red label and
  // outline still mark it; nothing on its screen is a filled primary.
  danger: {
    backgroundColor: colors.surface,
    borderColor: colors.destructive,
    borderWidth: 1,
  },
  // Centred, so a label that wraps at a large text size ("Save, due" over
  // "Tue, Nov 17", roadmap D55) stays centred in the capsule. `lastLineSlack`
  // (the capsule pads, the label doesn't): a wrapped label far down a page,
  // the paywall's "Start 1 month free, then …" with its price, could lose its
  // last line on iOS (How scoring works, 1.3.0).
  labelBase: { ...type.headline, ...lastLineSlack, textAlign: 'center' },
  label_primary: { color: colors.onAction },
  label_secondary: { color: colors.textPrimary },
  label_danger: { color: colors.destructive },
});
