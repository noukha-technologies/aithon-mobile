import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { AppWrapper } from './AppWrapper';
import AppNavigator from './navigation/NavigationRoutes';
import { notificationInitialize } from './notifications/initialize';

function App() {
  useEffect(() => {
    // Initialize notification listeners and permissions
    notificationInitialize.initialize();
  }, []);

  return (
    <AppWrapper>
      {/* Screens are white; Android 15+ draws the app under a transparent status bar, so the icons must be dark. */}
      <StatusBar barStyle="dark-content" />
      <AppNavigator />
    </AppWrapper>
  );
}

export default App;
