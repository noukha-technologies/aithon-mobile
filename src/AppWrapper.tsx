import React, { useEffect, useRef, useState } from 'react';
import { Provider } from 'react-redux';
import { store, persistor } from './redux/store';
import { PersistGate } from 'redux-persist/integration/react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import Toast from 'react-native-toast-message';
import { toastConfig } from '@config/toast.config';
import { useAppDispatch } from './redux/hooks';
import { initializeAuth } from './redux/slices/auth/auth.thunk';
import { ActivityIndicator, Animated, StyleSheet, View } from 'react-native';
import LottieView from 'lottie-react-native';
import { COLORS } from '@config/colors.config';
import BootSplash from 'react-native-bootsplash';
import { NetworkBanner } from './views/components/NetworkBanner';

// After the native splash, play the CareAI logo once over the app (which loads underneath), then fade out.
const AnimatedSplash = ({ onDone }: { onDone: () => void }) => {
  const opacity = useRef(new Animated.Value(1)).current;
  const fadeOut = () => Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }).start(onDone);
  return (
    <Animated.View style={[styles.splash, { opacity }]} pointerEvents="none">
      <LottieView
        source={require('@assets/careai_logo_animation.json')}
        autoPlay
        loop={false}
        onAnimationFinish={fadeOut}
        style={styles.logo}
        resizeMode="contain"
      />
    </Animated.View>
  );
};

const AppContent = ({ children }: { children: React.ReactNode }) => {
  const [splash, setSplash] = useState(true);
  useEffect(() => {
    BootSplash.hide({ fade: true });
  }, []);

  return (
    <>
      {children}
      {splash && <AnimatedSplash onDone={() => setSplash(false)} />}
    </>
  );
};

const LoadingView = () => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
    <ActivityIndicator size="large" color={COLORS.primary} />
  </View>
);

export const AppWrapper = ({ children }: { children: React.ReactNode }) => {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Provider store={store}>
        <PersistGate loading={<LoadingView />} persistor={persistor}>
          <SafeAreaProvider>
            <BottomSheetModalProvider>
              <AppContent>
                {children}
              </AppContent>
              <NetworkBanner />
              <Toast config={toastConfig} />
            </BottomSheetModalProvider>
          </SafeAreaProvider>
        </PersistGate>
      </Provider>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  splash: { ...StyleSheet.absoluteFill, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center' },
  logo: { width: '80%', aspectRatio: 1280 / 400 },
});
