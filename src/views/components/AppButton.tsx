import React from 'react';
import {
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  StyleProp,
} from 'react-native';
import { COLORS } from '@config/colors.config';
import { TYPO } from '@config/typography.config';
import { SPACING, RADIUS } from '@config/spacing.config';
import { hs } from '@config/measurements.config';
import AppText from './AppText';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

// 1Setu button heights; label uses TYPO.button (smaller on sm).
const SIZE_STYLES: Record<ButtonSize, { minHeight: number; fontSize: number }> = {
  sm: { minHeight: hs(40), fontSize: TYPO.label.fontSize },
  md: { minHeight: hs(48), fontSize: TYPO.button.fontSize },
  lg: { minHeight: hs(52), fontSize: TYPO.button.fontSize },
};

const AppButton: React.FC<AppButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = true,
  leftIcon,
  rightIcon,
  style,
}) => {
  const isDisabled = disabled || loading;
  const variantStyle = getVariantStyle(variant, isDisabled);
  const sizeStyle = SIZE_STYLES[size];

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      activeOpacity={0.75}
      disabled={isDisabled}
      onPress={onPress}
      style={[
        styles.base,
        { minHeight: sizeStyle.minHeight },
        variantStyle.container,
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variantStyle.textColor} />
      ) : (
        <>
          {leftIcon}
          <AppText
            style={[
              { fontSize: sizeStyle.fontSize, color: variantStyle.textColor },
              (leftIcon || rightIcon) ? styles.labelWithIcon : null,
            ]}
            bold
          >
            {label}
          </AppText>
          {rightIcon}
        </>
      )}
    </TouchableOpacity>
  );
};

function getVariantStyle(variant: ButtonVariant, isDisabled: boolean) {
  if (isDisabled) {
    return {
      container: { backgroundColor: COLORS.disabled, borderWidth: 0 },
      textColor: COLORS.text.disabled,
    };
  }

  switch (variant) {
    case 'primary':
      return {
        container: { backgroundColor: COLORS.primary, borderWidth: 0 },
        textColor: COLORS.white,
      };
    // Tonal: brand tint with dark green label, for a second action next to a primary one.
    case 'secondary':
      return {
        container: { backgroundColor: COLORS.primaryLight, borderWidth: 0 },
        textColor: COLORS.primaryDark,
      };
    case 'outline':
      return {
        container: { backgroundColor: COLORS.surface, borderWidth: 1.5, borderColor: COLORS.primary },
        textColor: COLORS.primary,
      };
    case 'ghost':
      return {
        container: { backgroundColor: 'transparent', borderWidth: 0 },
        textColor: COLORS.primary,
      };
    case 'danger':
      return {
        container: { backgroundColor: COLORS.danger.fill, borderWidth: 0 },
        textColor: COLORS.white,
      };
  }
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.lg,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  labelWithIcon: {
    marginHorizontal: SPACING.xs,
  },
});

export default AppButton;
