import { TextStyle } from 'react-native';
import { FONTS } from './fonts.config';
import { ms } from './measurements.config';

/**
 * The type scale, role for role from the 1Setu customer app (Lexend).
 * Pick a role by what the text is, not how big it should look:
 * `title: { ...TYPO.pageTitle, color: COLORS.text.primary }`.
 */
export const TYPO = {
  /** Login / onboarding headline. The largest text in the app. */
  display: { fontSize: ms(26), fontFamily: FONTS.bold },
  /** Sheet and dialog titles, empty-state headings, the patient name on Home. */
  screenTitle: { fontSize: ms(22), fontFamily: FONTS.bold },
  /** The title in a screen's top bar. */
  pageTitle: { fontSize: ms(20), fontFamily: FONTS.semiBold },
  /** Big number in a stat tile. */
  statValue: { fontSize: ms(18), fontFamily: FONTS.bold },
  /** Headings within a screen ("Recently added", "Family"). */
  sectionTitle: { fontSize: ms(16), fontFamily: FONTS.semiBold },
  /** Lead line of a card or list row. */
  cardTitle: { fontSize: ms(15), fontFamily: FONTS.semiBold },
  /** Paragraphs, subtitles, input text. */
  body: { fontSize: ms(14), fontFamily: FONTS.regular },
  /** A value read back, emphasised body. */
  bodyStrong: { fontSize: ms(14), fontFamily: FONTS.semiBold },
  /** Form field labels. */
  label: { fontSize: ms(14), fontFamily: FONTS.medium },
  /** Metadata, hints, timestamps. */
  caption: { fontSize: ms(12), fontFamily: FONTS.regular },
  /** Pills, badges and status chips. */
  chip: { fontSize: ms(12), fontFamily: FONTS.medium },
  /** Button labels. */
  button: { fontSize: ms(16), fontFamily: FONTS.semiBold },
  /** Bottom tab labels. Not a 1Setu role: the tab bar needs a size below caption. */
  tab: { fontSize: ms(11), fontFamily: FONTS.medium },
} satisfies Record<string, TextStyle>;

export type TypoRole = keyof typeof TYPO;

// Legacy sizes, still used by screens not yet moved to TYPO. New code uses TYPO.
export const FONT_SIZES = {
  xs: ms(11),
  sm: ms(13),
  base: ms(14),
  md: ms(16),
  lg: ms(18),
  xl: ms(20),
  xxl: ms(24),
  xxxl: ms(32),
};

export const FONT_WEIGHTS = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

export const LINE_HEIGHTS = {
  tight: 1.2,
  normal: 1.4,
  relaxed: 1.6,
};
