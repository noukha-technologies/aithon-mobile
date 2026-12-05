import React from 'react';
import { StyleProp, StyleSheet, Text, TextStyle } from 'react-native';
import { COLORS } from '@config/colors.config';
import { fontForWeight, FONTS } from '@config/fonts.config';
import { TYPO } from '@config/typography.config';

interface AppTextProps {
  text?: string;
  children?: React.ReactNode;
  style?: StyleProp<TextStyle>;
  variant?: 'primary' | 'secondary' | 'white' | 'green' | 'error';
  size?: number;
  /** SemiBold, the weight 1Setu uses for titles. */
  bold?: boolean;
  numberOfLines?: number;
}

const VARIANT_COLOR = {
  primary: COLORS.text.primary,
  secondary: COLORS.text.secondary,
  white: COLORS.text.white,
  green: COLORS.text.green,
  error: COLORS.text.error,
};

// Body text in Lexend by default. A `fontWeight` in `style` picks the matching Lexend face,
// because Android ignores fontWeight on custom fonts.
const AppText: React.FC<AppTextProps> = ({ text, children, style, variant = 'primary', size, bold, numberOfLines }) => {
  const flat = StyleSheet.flatten([
    TYPO.body,
    { color: VARIANT_COLOR[variant] },
    size != null && { fontSize: size },
    bold && { fontFamily: FONTS.semiBold },
    style,
  ]);
  const custom = StyleSheet.flatten(style);
  const fontFamily = custom?.fontFamily ?? (custom?.fontWeight ? fontForWeight(custom.fontWeight) : flat?.fontFamily);

  return (
    <Text style={[flat, { fontFamily, fontWeight: undefined }]} numberOfLines={numberOfLines}>
      {text || children}
    </Text>
  );
};

export default AppText;
