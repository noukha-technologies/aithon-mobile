import React, { useRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import AppText from './AppText';
import { COLORS } from '@config/colors.config';
import { FONT_SIZES } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (code: string) => void; // called once all boxes are filled
  length?: number;
  error?: string;
  autoFocus?: boolean;
  disabled?: boolean;
}

// One box per digit. A single hidden TextInput does the typing, so paste and SMS autofill keep working.
const OtpInput: React.FC<OtpInputProps> = ({ value, onChange, onComplete, length = 4, error, autoFocus, disabled }) => {
  const input = useRef<React.ElementRef<typeof TextInput>>(null);

  const handleChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, length);
    onChange(digits);
    if (digits.length === length) onComplete?.(digits);
  };

  return (
    <View style={styles.wrap}>
      <Pressable
        style={styles.row}
        onPress={() => input.current?.focus()}
        accessibilityRole="none"
        accessibilityLabel={`OTP, ${length} digits`}
      >
        {Array.from({ length }, (_, i) => {
          const active = !disabled && i === Math.min(value.length, length - 1);
          return (
            <View key={i} style={[styles.box, active && styles.boxActive, !!error && styles.boxError]}>
              <AppText bold size={FONT_SIZES.xxl}>
                {value[i] ?? ''}
              </AppText>
            </View>
          );
        })}
      </Pressable>
      <TextInput
        ref={input}
        value={value}
        onChangeText={handleChange}
        maxLength={length}
        keyboardType="number-pad"
        autoComplete="sms-otp"
        textContentType="oneTimeCode"
        autoFocus={autoFocus}
        editable={!disabled}
        caretHidden
        style={styles.hidden}
        accessibilityLabel="OTP"
      />
      {!!error && (
        <AppText variant="error" size={FONT_SIZES.xs} style={styles.center}>
          {error}
        </AppText>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: SPACING.sm },
  row: { flexDirection: 'row', justifyContent: 'center', gap: SPACING.md },
  box: {
    width: 56,
    height: 64,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: { borderColor: COLORS.primary },
  boxError: { borderColor: COLORS.status.error },
  // Off-screen but focusable, so the keyboard and autofill still target it.
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
  center: { textAlign: 'center' },
});

export default OtpInput;
