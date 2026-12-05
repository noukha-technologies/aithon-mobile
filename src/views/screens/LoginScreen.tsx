import React, { useEffect, useState } from 'react';
import {
  StatusBar,
  StyleSheet,
  View,
  TouchableOpacity,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import Config from 'react-native-config';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '@config/colors.config';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@navigation/types';
import { useAppDispatch, useAppSelector } from '@redux/hooks';
import { clearError } from '@redux/slices/auth/auth.slice';
import { login } from '@redux/slices/auth/auth.thunk';
import { selectAuthError, selectAuthLoading } from '@redux/slices/auth/auth.selector';
import OtpInput from '@views/components/OtpInput';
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

  // Runs by itself when the last OTP box is filled; the button is there for a retry.
  const verify = (entered = code) => {
    if (entered.length !== OTP_LENGTH) return setErrors({ code: `Enter the ${OTP_LENGTH} digit OTP` });
    Keyboard.dismiss();
    // On success the navigator switches to the app because the user is now set.
    dispatch(login({ phone: otp.sentTo!, otp: entered }));
  };

  const changeNumber = () => {
    otp.reset();
    setCode('');
    dispatch(clearError());
  };

  const error = otp.error ?? serverError;

  return (
    <KeyboardAvoidingView style={styles.mainContainer} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={[styles.container, { paddingTop: insets.top + 30, paddingBottom: insets.bottom + 30 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <AppText bold size={32} style={styles.title}>
            Welcome Back
          </AppText>
          <AppText variant="secondary" size={16}>
            {otp.sentTo ? `Enter the OTP sent to ${otp.sentTo}` : 'Log in with your mobile number'}
          </AppText>
        </View>

        <View style={styles.form}>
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
                <AppText variant="error" style={styles.serverError}>
                  {error}
                </AppText>
              ) : null}
              <AppButton label="Send OTP" onPress={sendOtp} loading={otp.sending} disabled={otp.sending} fullWidth size="lg" />
            </>
          ) : (
            <>
              <OtpInput
                value={code}
                onChange={(v) => {
                  setCode(v);
                  setErrors({});
                  dispatch(clearError());
                }}
                onComplete={verify}
                length={OTP_LENGTH}
                autoFocus
                disabled={loading}
                error={errors.code}
              />
              {otp.simulated && (
                <AppText variant="secondary" size={13} style={styles.center}>
                  Demo: no SMS is sent yet. The OTP is 1234.
                </AppText>
              )}
              {error ? (
                <AppText variant="error" style={styles.serverError}>
                  {error}
                </AppText>
              ) : null}
              <AppButton label="Verify and log in" onPress={() => verify()} loading={loading} disabled={loading} fullWidth size="lg" />
              <View style={styles.otpLinks}>
                <TouchableOpacity onPress={changeNumber} accessibilityRole="button">
                  <AppText variant="green" bold>
                    Change number
                  </AppText>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => otp.send(otp.sentTo!)} disabled={otp.sending} accessibilityRole="button">
                  <AppText variant="green" bold>
                    {otp.sending ? 'Sending…' : 'Resend OTP'}
                  </AppText>
                </TouchableOpacity>
              </View>
            </>
          )}

          <TouchableOpacity style={styles.linkRow} onPress={() => navigation.navigate('Register')}>
            <AppText variant="secondary">Don't have an account? </AppText>
            <AppText variant="green" bold>
              Sign up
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
    backgroundColor: COLORS.white,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 30,
    justifyContent: 'center',
  },
  header: {
    marginBottom: 40,
  },
  title: {
    color: COLORS.secondary,
    marginBottom: 8,
  },
  form: {
    gap: 20,
  },
  serverError: {
    textAlign: 'center',
  },
  center: {
    textAlign: 'center',
  },
  otpLinks: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
});

export default LoginScreen;
