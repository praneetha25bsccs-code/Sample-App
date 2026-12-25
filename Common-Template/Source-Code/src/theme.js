/**
 * MovingMate — Home-Relocation Design System
 * Friendly, modern, and colourful palette with WCAG AA+ readable contrast.
 */

export const colors = {
  // Core colours
  /** Warm linen cream canvas reminiscent of a bright, welcoming new home. */
  background: '#FAF7F2',
  /** Crisp white surface for cards, checklists, and packed-box summaries. */
  card: '#FFFFFF',
  /** Energetic moving-day sky blue for primary actions and active states. */
  primary: '#2B6FE8',
  /** Soft tint of primary for highlights, icon badges, and selected states. */
  primaryLight: '#EAF1FE',
  /** Deep warm slate for headings and primary body copy. */
  text: '#1F2937',
  /** Friendly slate gray for captions, helper text, and secondary metadata. */
  mutedText: '#5C6678',

  // Semantic status colours
  /** Fresh garden green for completed tasks, packed boxes, and confirmations. */
  success: '#16804B',
  successLight: '#E6F5EC',
  successDark: '#126B3E',

  /** Warm moving-tape orange for pending items, reminders, and cautions. */
  warning: '#F28C28',
  warningLight: '#FFF2E3',
  warningDark: '#9A4A06',

  /** Fragile-sticker coral red for overdue tasks, errors, and destructive actions. */
  danger: '#D63D42',
  dangerLight: '#FDEBEB',
  dangerDark: '#B42D32',

  // Supporting relocation accents & neutrals
  /** Warm porch teal used as a playful secondary accent. */
  secondary: '#14919B',
  secondaryLight: '#E6F6F7',
  /** Soft cardboard-cream hairline for card outlines, dividers, and inputs. */
  border: '#E8E1D7',
  /** Subtle tinted surface for nested panels and input fills. */
  surfaceSubtle: '#F3EFE8',
  /** Pure white for text/icons on primary, success, or danger fills. */
  white: '#FFFFFF',
};

/** Consistent 4-point spacing scale used across layouts and components. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 40,
};

/** Friendly rounded corner tokens for cards, buttons, inputs, and chips. */
export const borderRadius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
};

/** Typography size scale for clear hierarchy on mobile screens. */
export const fontSizes = {
  xs: 11,
  sm: 12,
  md: 14,
  base: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  display: 30,
};

export const theme = {
  colors,
  spacing,
  borderRadius,
  fontSizes,
};

export default theme;
