import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList, TabParamList } from './types';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import SessionExpiredScreen from '../screens/SessionExpiredScreen';
import PetsScreen from '../screens/PetsScreen';
import PetFormScreen from '../screens/PetFormScreen';
import PetDetailScreen from '../screens/PetDetailScreen';
import TreatmentFormScreen from '../screens/TreatmentFormScreen';
import CalendarScreen from '../screens/CalendarScreen';
import MapScreen from '../screens/MapScreen';
import AccountScreen from '../screens/AccountScreen';
import ChangePasswordScreen from '../screens/ChangePasswordScreen';
import DeleteAccountScreen from '../screens/DeleteAccountScreen';
import LegalScreen from '../screens/LegalScreen';
import WelcomeScreen from '../screens/WelcomeScreen';
import HowToStartScreen from '../screens/HowToStartScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import RemindersScreen from '../screens/RemindersScreen';
import CareScreen from '../screens/CareScreen';
import FoodScreen from '../screens/FoodScreen';
import NotesScreen from '../screens/NotesScreen';
import HelpScreen from '../screens/HelpScreen';
import ContactScreen from '../screens/ContactScreen';
import AboutScreen from '../screens/AboutScreen';
import PermissionsScreen from '../screens/PermissionsScreen';
import SurveyScreen from '../screens/SurveyScreen';
import ReportPlaceScreen from '../screens/ReportPlaceScreen';
import EditProfileScreen from '../screens/EditProfileScreen';
import FamilyScreen from '../screens/FamilyScreen';
import PetDataScreen from '../screens/PetDataScreen';
import WeightsScreen from '../screens/WeightsScreen';
import CarnetScreen from '../screens/CarnetScreen';
import TreatmentInfoScreen from '../screens/TreatmentInfoScreen';
import AchievementsScreen from '../screens/AchievementsScreen';
import InboxScreen from '../screens/InboxScreen';
import TipsScreen from '../screens/TipsScreen';
import TipScreen from '../screens/TipScreen';
import SuggestPlaceScreen from '../screens/SuggestPlaceScreen';
import DoseSavedScreen from '../screens/DoseSavedScreen';
import { BottomNav } from '../components';
import { colors } from '../theme';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

function Tabs() {
  return (
    <Tab.Navigator
      initialRouteName="Pets"
      tabBar={(props) => <BottomNav {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.ground },
      }}
    >
      <Tab.Screen name="Pets" component={PetsScreen} />
      <Tab.Screen name="Calendar" component={CalendarScreen} />
      <Tab.Screen name="Map" component={MapScreen} />
      <Tab.Screen name="Account" component={AccountScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Login"
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.ground },
      }}
    >
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="SessionExpired" component={SessionExpiredScreen} />
      <Stack.Screen name="Tabs" component={Tabs} />
      <Stack.Screen name="PetForm" component={PetFormScreen} />
      <Stack.Screen name="PetDetail" component={PetDetailScreen} />
      <Stack.Screen name="TreatmentForm" component={TreatmentFormScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} />
      <Stack.Screen name="Legal" component={LegalScreen} />
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="HowToStart" component={HowToStartScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="Reminders" component={RemindersScreen} />
      <Stack.Screen name="Care" component={CareScreen} />
      <Stack.Screen name="Food" component={FoodScreen} />
      <Stack.Screen name="Notes" component={NotesScreen} />
      <Stack.Screen name="Help" component={HelpScreen} />
      <Stack.Screen name="Contact" component={ContactScreen} />
      <Stack.Screen name="About" component={AboutScreen} />
      <Stack.Screen name="Permissions" component={PermissionsScreen} />
      <Stack.Screen name="Survey" component={SurveyScreen} />
      <Stack.Screen name="ReportPlace" component={ReportPlaceScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="Family" component={FamilyScreen} />
      <Stack.Screen name="PetData" component={PetDataScreen} />
      <Stack.Screen name="Weights" component={WeightsScreen} />
      <Stack.Screen name="Carnet" component={CarnetScreen} />
      <Stack.Screen name="TreatmentInfo" component={TreatmentInfoScreen} />
      <Stack.Screen name="Achievements" component={AchievementsScreen} />
      <Stack.Screen name="Inbox" component={InboxScreen} />
      <Stack.Screen name="Tips" component={TipsScreen} />
      <Stack.Screen name="Tip" component={TipScreen} />
      <Stack.Screen name="SuggestPlace" component={SuggestPlaceScreen} />
      <Stack.Screen name="DoseSaved" component={DoseSavedScreen} />
    </Stack.Navigator>
  );
}
