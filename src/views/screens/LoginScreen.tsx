import React, { useEffect, useState } from 'react';
import {
  StatusBar,
  StyleSheet,
  View,
  TouchableOpacity,
  Keyboard,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import crashlytics from '@react-native-firebase/crashlytics';
import Config from 'react-native-config';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HeartPulse } from 'lucide-react-native';
import { COLORS } from '@config/colors.config';
import { TYPO } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';
import { ms } from '@config/measurements.config';
import { Card } from '@views/components/CareUI';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@navigation/types';
import { useAppDispatch, useAppSelector } from '@redux/hooks';
import { clearError } from '@redux/slices/auth/auth.slice';
import { login } from '@redux/slices/auth/auth.thunk';
import { selectAuthError, selectAuthLoading } from '@redux/slices/auth/auth.selector';
import AppInput from '@views/components/AppInput';
import AppButton from '@views/components/AppButton';
import AppText from '@views/components/AppText';
import PhoneNumberInput, { PhoneNumberValue } from '@views/components/PhoneNumberInput';
import { useOtp } from '@hooks/useOtp';
import { isIndianMobile, OTP_LENGTH, toE164 } from '@utils/phone';

// Login = mobile number → OTP (simulated: always 1234 until an SMS provider is added).
const LoginScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const dispatch = useAppDispatch();
  const loading = useAppSelector(selectAuthLoading);
  const serverError = useAppSelector(selectAuthError);
  const otp = useOtp();

  // Dev convenience: number prefilled from DEV_LOGIN_PHONE in the (git-ignored) env file.
  const [phone, setPhone] = useState<PhoneNumberValue>({ countryCode: '+91', number: Config.DEV_LOGIN_PHONE ?? '' });
  const [code, setCode] = useState('');
  const [errors, setErrors] = useState<{ phone?: string; code?: string }>({});

  // Clear any old error when this screen opens.
  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  const sendOtp = async () => {
    if (!isIndianMobile(phone.number)) return setErrors({ phone: 'Enter a 10 digit mobile number' });
    setErrors({});
    dispatch(clearError());
    Keyboard.dismiss();
    await otp.send(toE164(phone));
  };

  const verify = () => {
    if (code.length !== OTP_LENGTH) return setErrors({ code: `Enter the ${OTP_LENGTH} digit OTP` });
    Keyboard.dismiss();
    // On success the navigator switches to the app because the user is now set.
    dispatch(login({ phone: otp.sentTo!, otp: code }));
  };

  const changeNumber = () => {
    otp.reset();
    setCode('');
    dispatch(clearError());
  };

  const testCrash = () => {
    Alert.alert('Test Crash', 'The app will now crash to test Firebase Crashlytics integration.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Crash', onPress: () => crashlytics().crash() },
    ]);
  };

  const error = otp.error ?? serverError;

  return (
    <KeyboardAvoidingView style={styles.mainContainer} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={[styles.container, { paddingTop: insets.top + SPACING.xl, paddingBottom: insets.bottom + SPACING.xl }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.brandTile}>
            <HeartPulse size={ms(28)} color={COLORS.primary} />
          </View>
          <AppText style={styles.title}>
            Welcome Back
          </AppText>
          <AppText style={styles.subtitle}>
            {otp.sentTo ? `Enter the OTP sent to ${otp.sentTo}` : 'Log in with your mobile number'}
          </AppText>
        </View>

        <View style={styles.form}>
          <Card style={styles.card}>
          {!otp.sentTo ? (
            <>
              <PhoneNumberInput
                label="Mobile number"
                value={phone}
                onChange={(v) => {
                  setPhone(v);
                  setErrors({});
                }}
                error={errors.phone}
              />
              {error ? (
                <AppText style={styles.serverError}>
                  {error}
                </AppText>
              ) : null}
              <AppButton label="Send OTP" onPress={sendOtp} loading={otp.sending} disabled={otp.sending} fullWidth size="lg" />
            </>
          ) : (
            <>
              <AppInput
                label="OTP"
                placeholder={'•'.repeat(OTP_LENGTH)}
                value={code}
                onChangeText={(v) => {
                  setCode(v.replace(/\D/g, ''));
                  setErrors({});
                }}
                keyboardType="number-pad"
                maxLength={OTP_LENGTH}
                autoComplete="sms-otp"
                textContentType="oneTimeCode"
                autoFocus
                error={errors.code}
              />
              {otp.simulated && (
                <AppText style={styles.hint}>
                  Demo: no SMS is sent yet. The OTP is 1234.
                </AppText>
              )}
              {error ? (
                <AppText style={styles.serverError}>
                  {error}
                </AppText>
              ) : null}
              <AppButton label="Verify and log in" onPress={verify} loading={loading} disabled={loading} fullWidth size="lg" />
              <View style={styles.otpLinks}>
                <TouchableOpacity onPress={changeNumber} accessibilityRole="button">
                  <AppText style={styles.link}>
                    Change number
                  </AppText>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => otp.send(otp.sentTo!)} disabled={otp.sending} accessibilityRole="button">
                  <AppText style={styles.link}>
                    {otp.sending ? 'Sending…' : 'Resend OTP'}
                  </AppText>
                </TouchableOpacity>
              </View>
            </>
          )}
          </Card>

          <TouchableOpacity style={styles.linkRow} onPress={() => navigation.navigate('Register')}>
            <AppText style={styles.linkLead}>Don't have an account? </AppText>
            <AppText style={styles.link}>
              Sign up
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity style={styles.crashButton} onPress={testCrash}>
            <AppText variant="secondary" style={styles.crashButtonText}>
              Test Crash
            </AppText>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'center',
  },
  header: {
    marginBottom: SPACING.xl,
    gap: SPACING.sm,
  },
  brandTile: {
    width: ms(56),
    height: ms(56),
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  title: {
    ...TYPO.display,
    color: COLORS.text.primary,
  },
  subtitle: {
    ...TYPO.body,
    color: COLORS.text.secondary,
  },
  form: {
    gap: SPACING.lg,
  },
  card: {
    padding: SPACING.lg,
    gap: SPACING.lg,
  },
  serverError: {
    ...TYPO.caption,
    color: COLORS.text.error,
    textAlign: 'center',
  },
  hint: {
    ...TYPO.caption,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },
  link: {
    ...TYPO.bodyStrong,
    color: COLORS.primary,
  },
  linkLead: {
    ...TYPO.body,
    color: COLORS.text.secondary,
  },
  otpLinks: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: ms(44),
  },
  crashButton: {
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  crashButtonText: {
    ...TYPO.caption,
    color: COLORS.text.muted,
    textDecorationLine: 'underline',
  },
});

export default LoginScreen;
