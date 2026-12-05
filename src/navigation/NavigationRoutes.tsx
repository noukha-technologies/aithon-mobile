import React, { useEffect } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { RootStackParamList, BottomTabParamList } from "./types";

import LoginScreen from "@views/screens/LoginScreen";
import RegisterScreen from "@views/screens/RegisterScreen";
import HomeScreen from "@views/screens/HomeScreen";
import RecordsScreen from "@views/screens/RecordsScreen";
import AddRecordScreen from "@views/screens/AddRecordScreen";
import FamilyScreen from "@views/screens/FamilyScreen";
import SetupScreen from "@views/screens/SetupScreen";
import FolderScreen from "@views/screens/FolderScreen";
import RecordScreen from "@views/screens/RecordScreen";
import EmergencyScreen from "@views/screens/EmergencyScreen";
import DoctorModeScreen from "@views/screens/DoctorModeScreen";
import VoiceScreen from "@views/screens/VoiceScreen";
import ProfileScreen from "@views/screens/ProfileScreen";
import { CareProvider, useCare } from "@hooks/useCare";
import CustomTabBar from "./CustomTabBar";
import { BottomTabProvider } from "./BottomBarContext";
import { useAppDispatch, useAppSelector } from "@redux/hooks";
import { logout } from "@redux/slices/auth/auth.thunk";
import { SESSION_EXPIRED_EVENT } from "@api/interceptor";
import { selectIsLoggedIn } from "@redux/slices/auth/auth.selector";
import { View, ActivityIndicator, DeviceEventEmitter } from "react-native";
import { COLORS } from "@config/colors.config";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<BottomTabParamList>();

const TabNavigator = () => {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Records" component={RecordsScreen} />
      <Tab.Screen name="Add" component={AddRecordScreen} />
      <Tab.Screen name="Family" component={FamilyScreen} />
    </Tab.Navigator>
  );
};

import { navigationRef } from "./RootNavigation";

// Logged in: first run goes to Setup until there is a patient and a care session.
const CareStack = () => {
  const { patient, session, loading, error } = useCare();
  if (loading && !patient) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }
  const needsSetup = !error && (!patient || !session);
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {needsSetup ? (
        <Stack.Screen name="Onboarding" component={SetupScreen} />
      ) : (
        <>
          <Stack.Screen name="Main" component={TabNavigator} />
          <Stack.Screen name="Folder" component={FolderScreen} />
          <Stack.Screen name="Record" component={RecordScreen} />
          <Stack.Screen name="Emergency" component={EmergencyScreen} />
          <Stack.Screen name="DoctorMode" component={DoctorModeScreen} options={{ gestureEnabled: false }} />
          <Stack.Screen name="Voice" component={VoiceScreen} options={{ presentation: "modal" }} />
          <Stack.Screen name="Setup" component={SetupScreen} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
        </>
      )}
    </Stack.Navigator>
  );
};

export default function AppNavigator() {
  const isLoggedIn = useAppSelector(selectIsLoggedIn);
  const dispatch = useAppDispatch();

  // The interceptor emits this when the refresh token stops working.
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(SESSION_EXPIRED_EVENT, () => {
      dispatch(logout({ skipServer: true }));
    });
    return () => sub.remove();
  }, [dispatch]);

  return (
    <BottomTabProvider>
      <NavigationContainer ref={navigationRef}>
        {isLoggedIn ? (
          <CareProvider>
            <CareStack />
          </CareProvider>
        ) : (
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </Stack.Navigator>
        )}
      </NavigationContainer>
    </BottomTabProvider>
  );
};
