/**
 * Lexend, the 1Setu apps' typeface (src/assets/fonts/lexend, see react-native.config.js).
 * Custom fonts ignore `fontWeight` on Android, so a weight is always picked by family.
 */
export const FONTS = {
  regular: 'Lexend-Regular',
  medium: 'Lexend-Medium',
  semiBold: 'Lexend-SemiBold',
  bold: 'Lexend-Bold',
};

/** Maps a `fontWeight` to its Lexend face, so legacy `fontWeight` styles still render the right weight. */
export const fontForWeight = (weight?: string | number) => {
  const w = Number(weight === 'bold' ? 700 : weight === 'normal' ? 400 : weight ?? 400);
  if (w >= 700) return FONTS.bold;
  if (w >= 600) return FONTS.semiBold;
  if (w >= 500) return FONTS.medium;
  return FONTS.regular;
};
