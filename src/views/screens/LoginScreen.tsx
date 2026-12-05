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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LottieView from 'lottie-react-native';
import { COLORS } from '@config/colors.config';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@navigation/types';
import { useAppDispatch, useAppSelector } from '@redux/hooks';
import { clearError } from '@redux/slices/auth/auth.slice';
import { login } from '@redux/slices/auth/auth.thunk';
import { isIndianMobile } from '@api/auth/auth.service';
import { selectAuthError, selectAuthLoading } from '@redux/slices/auth/auth.selector';
import AppInput from '@views/components/AppInput';
import AppButton from '@views/components/AppButton';
import AppText from '@views/components/AppText';

const LoginScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const dispatch = useAppDispatch();
  const loading = useAppSelector(selectAuthLoading);
  const serverError = useAppSelector(selectAuthError);

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ phone?: string; password?: string }>({});

  // Clear any old error when this screen opens.
  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  const handleLogin = () => {
    const next: typeof errors = {};
    if (!isIndianMobile(phone)) next.phone = 'Enter a valid 10 digit mobile number';
    if (!password) next.password = 'Enter your password';
    setErrors(next);
    if (Object.keys(next).length) return;

    Keyboard.dismiss();
    // On success the navigator switches to 'Main' because the user is now set.
    dispatch(login({ phone, password }));
  };

  const testCrash = () => {
    Alert.alert(
        "Test Crash",
        "The app will now crash to test Firebase Crashlytics integration.",
        [
            { text: "Cancel", style: "cancel" },
            { text: "Crash", onPress: () => crashlytics().crash() }
        ]
    );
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
          {/* Plays once and stops on the finished logo. */}
          <LottieView
            source={require('../../assets/careai_logo_stacked.json')}
            autoPlay
            loop={false}
            style={styles.logo}
          />
          <AppText bold size={32} style={styles.title}>Welcome Back</AppText>
          <AppText variant="secondary" size={16}>Sign in to continue</AppText>
        </View>

        <View style={styles.form}>
          <AppInput
            label="Mobile number"
            placeholder="10 digit mobile number"
            value={phone}
            onChangeText={(v) => { setPhone(v); setErrors((e) => ({ ...e, phone: undefined })); }}
            keyboardType="phone-pad"
            autoComplete="tel"
            maxLength={14}
            error={errors.phone}
          />

          <AppInput
            label="Password"
            placeholder="Enter your password"
            value={password}
            onChangeText={(v) => { setPassword(v); setErrors((e) => ({ ...e, password: undefined })); }}
            secureTextEntry
            autoComplete="password"
            error={errors.password}
          />

          {serverError ? (
            <AppText variant="error" style={styles.serverError}>{serverError}</AppText>
          ) : null}

          <AppButton label="Login" onPress={handleLogin} loading={loading} disabled={loading} fullWidth size="lg" />

          <TouchableOpacity style={styles.linkRow} onPress={() => navigation.navigate('Register')}>
            <AppText variant="secondary">Don't have an account? </AppText>
            <AppText variant="green" bold>Sign up</AppText>
          </TouchableOpacity>

          <TouchableOpacity style={styles.crashButton} onPress={testCrash}>
            <AppText variant="secondary" style={styles.crashButtonText}>Test Crash</AppText>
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
  logo: {
    width: 180,
    height: 180,
    alignSelf: 'center',
    marginBottom: 16,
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
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  crashButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  crashButtonText: {
    textDecorationLine: 'underline',
  },
});

export default LoginScreen;
