import { colors } from './colors';
import { typography, fontSizes, fontWeights } from './typography';
import { spacing, borderRadius, shadows } from './spacing';

export const theme = {
  colors,
  typography,
  fontSizes,
  fontWeights,
  spacing,
  borderRadius,
  shadows,
  
  // Component-specific styles
  components: {
    header: {
      height: 60,
      backgroundColor: colors.cardBackground,
    },
    bottomNav: {
      height: 80,
      backgroundColor: colors.cardBackground,
    },
    card: {
      borderRadius: borderRadius.lg,
      padding: spacing.base,
      backgroundColor: colors.cardBackground,
      ...shadows.base,
    },
    input: {
      height: 52,
      borderRadius: borderRadius.base,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: spacing.base,
    },
    button: {
      height: 52,
      borderRadius: borderRadius.base,
    },
    buttonSmall: {
      height: 40,
      borderRadius: borderRadius.md,
    },
  },
} as const;

export type Theme = typeof theme;
export default theme;