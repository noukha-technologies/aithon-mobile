import { ms, ws } from './measurements.config';

// 4px base spacing scale. Always compose layout spacing from these
// instead of ad-hoc numbers so density stays consistent across screens.
// Screen gutter is SPACING.lg (16), as in the 1Setu apps.
export const SPACING = {
  xs: ws(4),
  sm: ws(8),
  md: ws(12),
  lg: ws(16),
  xl: ws(24),
  xxl: ws(32),
  xxxl: ws(48),
};

// 1Setu radii: md inputs and small tiles, lg cards and buttons, xl panels and sheets, full pills.
export const RADIUS = {
  sm: ms(6),
  md: ms(8),
  lg: ms(12),
  xl: ms(16),
  full: 999,
};
