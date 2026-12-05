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
import PhoneNumberInput, { PhoneNumberValue } from '@views/components/PhoneNumberInput';
import { isIndianMobile, toE164 } from '@utils/phone';

type FieldErrors = { name?: string; phone?: string; age?: string; password?: string; confirm?: string };

const RegisterScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const dispatch = useAppDispatch();
  const loading = useAppSelector(selectAuthLoading);
  const serverError = useAppSelector(selectAuthError);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState<PhoneNumberValue>({ countryCode: '+91', number: '' });
  const [age, setAge] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  const clearField = (field: keyof FieldErrors) =>
    setErrors((e) => ({ ...e, [field]: undefined }));

  // Same rules as the backend, so most mistakes are caught before the request.
  const handleRegister = () => {
    const next: FieldErrors = {};
    if (!name.trim()) next.name = 'Enter your name';
    if (!isIndianMobile(phone.number)) next.phone = 'Enter a 10 digit mobile number';
    const ageNum = Number(age);
    if (!Number.isInteger(ageNum) || ageNum < 13 || ageNum > 120) next.age = 'Enter an age from 13 to 120';
    if (password.length < 8 || password.length > 72) next.password = 'Use 8 to 72 characters';
    if (confirm !== password) next.confirm = 'Passwords do not match';
    setErrors(next);
    if (Object.keys(next).length) return;

    Keyboard.dismiss();
    // On success the user is logged in and the navigator switches to 'Main'.
    dispatch(register({ name, phone: toE164(phone), age: Number(age), password }));
  };

  return (
    <KeyboardAvoidingView
      style={styles.mainContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + 30, paddingBottom: insets.bottom + 30 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <AppText bold size={32} style={styles.title}>Create Account</AppText>
          <AppText variant="secondary" size={16}>Sign up to get started</AppText>
        </View>

        <View style={styles.form}>
          <AppInput
            label="Name"
            placeholder="Enter your name"
            value={name}
            onChangeText={(v) => { setName(v); clearField('name'); }}
            autoComplete="name"
            error={errors.name}
          />
          <PhoneNumberInput
            label="Mobile number"
            value={phone}
            onChange={(v) => { setPhone(v); clearField('phone'); }}
            error={errors.phone}
          />
          <AppInput
            label="Age"
            placeholder="e.g. 34"
            value={age}
            onChangeText={(v) => { setAge(v.replace(/\D/g, '')); clearField('age'); }}
            keyboardType="number-pad"
            maxLength={3}
            error={errors.age}
          />
          <AppInput
            label="Password"
            placeholder="At least 8 characters"
            value={password}
            onChangeText={(v) => { setPassword(v); clearField('password'); }}
            secureTextEntry
            autoComplete="new-password"
            error={errors.password}
          />
          <AppInput
            label="Confirm password"
            placeholder="Type the password again"
            value={confirm}
            onChangeText={(v) => { setConfirm(v); clearField('confirm'); }}
            secureTextEntry
            autoComplete="new-password"
            error={errors.confirm}
          />

          {serverError ? (
            <AppText variant="error" style={styles.serverError}>{serverError}</AppText>
          ) : null}

          <AppButton label="Sign up" onPress={handleRegister} loading={loading} disabled={loading} fullWidth size="lg" />

          <TouchableOpacity style={styles.linkRow} onPress={() => navigation.goBack()}>
            <AppText variant="secondary">Already have an account? </AppText>
            <AppText variant="green" bold>Login</AppText>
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
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
});

export default RegisterScreen;
