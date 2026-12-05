import { NavigatorScreenParams, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

export type BottomTabParamList = {
  Home: undefined;
  Records: undefined;
  Add: { providerName?: string } | undefined;
  Share: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Onboarding: undefined; // first run only
  Setup: undefined; // edit profile
  Main: NavigatorScreenParams<BottomTabParamList> | undefined;
  Folder: { providerName: string };
  Document: { documentId: string; readOnly?: boolean };
  Summary: undefined;
  DoctorMode: undefined;
  Profile: undefined;
};

export const useAppNavigation = () => useNavigation<NativeStackNavigationProp<RootStackParamList>>();
