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
import { COLORS } from '@config/colors.config';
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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LoginScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const dispatch = useAppDispatch();
  const loading = useAppSelector(selectAuthLoading);
  const serverError = useAppSelector(selectAuthError);

  // Dev convenience: prefilled from DEV_LOGIN_EMAIL / DEV_LOGIN_PASSWORD in the (git-ignored) env file.
  const [email, setEmail] = useState(Config.DEV_LOGIN_EMAIL ?? '');
  const [password, setPassword] = useState(Config.DEV_LOGIN_PASSWORD ?? '');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  // Clear any old error when this screen opens.
  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  const handleLogin = () => {
    const next: typeof errors = {};
    if (!EMAIL_RE.test(email.trim())) next.email = 'Enter a valid email';
    if (!password) next.password = 'Enter your password';
    setErrors(next);
    if (Object.keys(next).length) return;

    Keyboard.dismiss();
    // On success the navigator switches to 'Main' because the user is now set.
    dispatch(login({ email, password }));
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
          <AppText bold size={32} style={styles.title}>Welcome Back</AppText>
          <AppText variant="secondary" size={16}>Sign in to continue</AppText>
        </View>

        <View style={styles.form}>
          <AppInput
            label="Email"
            placeholder="Enter your email"
            value={email}
            onChangeText={(v) => { setEmail(v); setErrors((e) => ({ ...e, email: undefined })); }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            error={errors.email}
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
