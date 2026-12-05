import { NavigatorScreenParams, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

// Screen codes refer to docs/design/Flow-Review.pdf (v0.2).
export type BottomTabParamList = {
  Home: undefined; // F2-1
  Records: undefined; // F1-1
  Add: { hospital?: string; doctor?: string } | undefined; // F1-3
  Family: undefined; // F3-3
};

export type FolderParams = {
  hospital?: string;
  doctor?: string;
  category?: string;
  bills?: boolean;
  readOnly?: boolean;
};

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Onboarding: undefined; // first run only
  Setup: undefined; // edit profile
  Main: NavigatorScreenParams<BottomTabParamList> | undefined;
  Folder: FolderParams; // F1-2
  Record: { recordId: string; readOnly?: boolean }; // F1-4 / F2-4
  Emergency: undefined; // F2-2
  DoctorMode: undefined; // F2-3
  Voice: undefined; // F4-2
  Profile: undefined;
};

export const useAppNavigation = () => useNavigation<NativeStackNavigationProp<RootStackParamList>>();
