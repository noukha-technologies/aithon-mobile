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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '@config/colors.config';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@navigation/types';
import { useAppDispatch, useAppSelector } from '@redux/hooks';
import { clearError } from '@redux/slices/auth/auth.slice';
import { register } from '@redux/slices/auth/auth.thunk';
import { selectAuthError, selectAuthLoading } from '@redux/slices/auth/auth.selector';
import AppInput from '@views/components/AppInput';
import AppButton from '@views/components/AppButton';
import AppText from '@views/components/AppText';
import OtpInput from '@views/components/OtpInput';
import PhoneNumberInput, { PhoneNumberValue } from '@views/components/PhoneNumberInput';
import { useOtp } from '@hooks/useOtp';
import { isIndianMobile, OTP_LENGTH, toE164 } from '@utils/phone';

type FieldErrors = { name?: string; phone?: string; age?: string; code?: string };

// Sign up = name, mobile number, age → OTP (simulated: always 1234 until an SMS provider is added).
const RegisterScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const dispatch = useAppDispatch();
  const loading = useAppSelector(selectAuthLoading);
  const serverError = useAppSelector(selectAuthError);
  const otp = useOtp();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState<PhoneNumberValue>({ countryCode: '+91', number: '' });
  const [age, setAge] = useState('');
  const [code, setCode] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  const clearField = (field: keyof FieldErrors) => setErrors((e) => ({ ...e, [field]: undefined }));

  // Same rules as the backend, so most mistakes are caught before the request.
  const sendOtp = async () => {
    const next: FieldErrors = {};
    if (!name.trim()) next.name = 'Enter your name';
    if (!isIndianMobile(phone.number)) next.phone = 'Enter a 10 digit mobile number';
    const ageNum = Number(age);
    if (!Number.isInteger(ageNum) || ageNum < 13 || ageNum > 120) next.age = 'Enter an age from 13 to 120';
    setErrors(next);
    if (Object.keys(next).length) return;
    dispatch(clearError());
    Keyboard.dismiss();
    await otp.send(toE164(phone));
  };

  // Runs by itself when the last OTP box is filled; the button is there for a retry.
  const verify = (entered = code) => {
    if (entered.length !== OTP_LENGTH) return setErrors({ code: `Enter the ${OTP_LENGTH} digit OTP` });
    Keyboard.dismiss();
    // On success the user is logged in and the navigator switches to the app.
    dispatch(register({ name, phone: otp.sentTo!, age: Number(age), otp: entered }));
  };

  const editDetails = () => {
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
            Create Account
          </AppText>
          <AppText variant="secondary" size={16}>
            {otp.sentTo ? `Enter the OTP sent to ${otp.sentTo}` : 'Sign up to get started'}
          </AppText>
        </View>

        <View style={styles.form}>
          {!otp.sentTo ? (
            <>
              <AppInput
                label="Name"
                placeholder="Enter your name"
                value={name}
                onChangeText={(v) => {
                  setName(v);
                  clearField('name');
                }}
                autoComplete="name"
                error={errors.name}
              />
              <PhoneNumberInput
                label="Mobile number"
                value={phone}
                onChange={(v) => {
                  setPhone(v);
                  clearField('phone');
                }}
                error={errors.phone}
              />
              <AppInput
                label="Age"
                placeholder="e.g. 34"
                value={age}
                onChangeText={(v) => {
                  setAge(v.replace(/\D/g, ''));
                  clearField('age');
                }}
                keyboardType="number-pad"
                maxLength={3}
                error={errors.age}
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
              <AppButton label="Verify and sign up" onPress={() => verify()} loading={loading} disabled={loading} fullWidth size="lg" />
              <View style={styles.otpLinks}>
                <TouchableOpacity onPress={editDetails} accessibilityRole="button">
                  <AppText variant="green" bold>
                    Edit details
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

          <TouchableOpacity style={styles.linkRow} onPress={() => navigation.goBack()}>
            <AppText variant="secondary">Already have an account? </AppText>
            <AppText variant="green" bold>
              Login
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
    marginBottom: 32,
  },
  title: {
    color: COLORS.secondary,
    marginBottom: 8,
  },
  form: {
    gap: 18,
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

export default RegisterScreen;
