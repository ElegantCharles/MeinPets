import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { PlaceCategoryKey } from '../theme';

export type TabParamList = {
  Pets: undefined;
  Calendar: undefined;
  Map: { categoria?: PlaceCategoryKey } | undefined;
  Account: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  SessionExpired: undefined;
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  PetForm: { petId?: number } | undefined;
  PetDetail: { petId: number };
  TreatmentForm: {
    petId: number;
    petName: string;
    especieId: number;
    recordId?: number;
  };
  ChangePassword: undefined;
  DeleteAccount: undefined;
  Legal: { kind: 'terminos' | 'privacidad' };
  Welcome: { replay?: boolean } | undefined;
  HowToStart: undefined;
  ForgotPassword: { email?: string } | undefined;
  Reminders: undefined;
  Care: { petId: number; petName: string };
  Food: { petId: number; petName: string };
  Notes: { petId: number; petName: string };
  Help: undefined;
  Contact: { topic?: string } | undefined;
  About: undefined;
  Permissions: undefined;
  Survey: undefined;
  ReportPlace: { placeId: number; name: string; address: string };
  EditProfile: undefined;
  Family: { petId: number };
  PetData: { petId: number };
  Weights: { petId: number; petName: string };
  Carnet: { petId: number };
  TreatmentInfo: { treatmentId: number; especieId: number; petName: string; petId?: number };
  Achievements: undefined;
  Inbox: undefined;
  Tips: undefined;
  Tip: { tipId: string };
  SuggestPlace: undefined;
  DoseSaved: {
    petId: number;
    petName: string;
    especieId: number;
    treatmentName: string;
    boosterDate: string | null;
    first: boolean;
    calendar: DoseCalendarOutcome;
  };
};

type TabScreenProps<K extends keyof TabParamList> = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, K>,
  NativeStackScreenProps<RootStackParamList>
>;

export type LoginScreenProps = NativeStackScreenProps<RootStackParamList, 'Login'>;
export type RegisterScreenProps = NativeStackScreenProps<RootStackParamList, 'Register'>;
export type SessionExpiredScreenProps = NativeStackScreenProps<RootStackParamList, 'SessionExpired'>;
export type PetFormScreenProps = NativeStackScreenProps<RootStackParamList, 'PetForm'>;
export type PetDetailScreenProps = NativeStackScreenProps<RootStackParamList, 'PetDetail'>;
export type TreatmentFormScreenProps = NativeStackScreenProps<RootStackParamList, 'TreatmentForm'>;
export type ChangePasswordScreenProps = NativeStackScreenProps<RootStackParamList, 'ChangePassword'>;
export type DeleteAccountScreenProps = NativeStackScreenProps<RootStackParamList, 'DeleteAccount'>;
export type LegalScreenProps = NativeStackScreenProps<RootStackParamList, 'Legal'>;
export type WelcomeScreenProps = NativeStackScreenProps<RootStackParamList, 'Welcome'>;
export type HowToStartScreenProps = NativeStackScreenProps<RootStackParamList, 'HowToStart'>;
export type ForgotPasswordScreenProps = NativeStackScreenProps<RootStackParamList, 'ForgotPassword'>;
export type DoseCalendarOutcome = 'created' | 'exists' | 'denied' | 'failed' | 'skipped';

export type RemindersScreenProps = NativeStackScreenProps<RootStackParamList, 'Reminders'>;
export type CareScreenProps = NativeStackScreenProps<RootStackParamList, 'Care'>;
export type FoodScreenProps = NativeStackScreenProps<RootStackParamList, 'Food'>;
export type NotesScreenProps = NativeStackScreenProps<RootStackParamList, 'Notes'>;
export type HelpScreenProps = NativeStackScreenProps<RootStackParamList, 'Help'>;
export type ContactScreenProps = NativeStackScreenProps<RootStackParamList, 'Contact'>;
export type AboutScreenProps = NativeStackScreenProps<RootStackParamList, 'About'>;
export type PermissionsScreenProps = NativeStackScreenProps<RootStackParamList, 'Permissions'>;
export type SurveyScreenProps = NativeStackScreenProps<RootStackParamList, 'Survey'>;
export type ReportPlaceScreenProps = NativeStackScreenProps<RootStackParamList, 'ReportPlace'>;
export type EditProfileScreenProps = NativeStackScreenProps<RootStackParamList, 'EditProfile'>;
export type FamilyScreenProps = NativeStackScreenProps<RootStackParamList, 'Family'>;
export type PetDataScreenProps = NativeStackScreenProps<RootStackParamList, 'PetData'>;
export type WeightsScreenProps = NativeStackScreenProps<RootStackParamList, 'Weights'>;
export type CarnetScreenProps = NativeStackScreenProps<RootStackParamList, 'Carnet'>;
export type TreatmentInfoScreenProps = NativeStackScreenProps<RootStackParamList, 'TreatmentInfo'>;
export type AchievementsScreenProps = NativeStackScreenProps<RootStackParamList, 'Achievements'>;
export type InboxScreenProps = NativeStackScreenProps<RootStackParamList, 'Inbox'>;
export type TipsScreenProps = NativeStackScreenProps<RootStackParamList, 'Tips'>;
export type TipScreenProps = NativeStackScreenProps<RootStackParamList, 'Tip'>;
export type SuggestPlaceScreenProps = NativeStackScreenProps<RootStackParamList, 'SuggestPlace'>;
export type DoseSavedScreenProps = NativeStackScreenProps<RootStackParamList, 'DoseSaved'>;
export type PetsScreenProps = TabScreenProps<'Pets'>;
export type CalendarScreenProps = TabScreenProps<'Calendar'>;
export type MapScreenProps = TabScreenProps<'Map'>;
export type AccountScreenProps = TabScreenProps<'Account'>;
