import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';
import LoginScreen from '../screens/auth/LoginScreen';
import OtpScreen from '../screens/auth/OtpScreen';
import DashboardScreen from '../screens/dashboard/DashboardScreen';
import AgencyProfileScreen from '../screens/profile/AgencyProfileScreen';
import GeneralSettingsScreen from '../screens/settings/GeneralSettingsScreen';
import DepartmentsScreen from '../screens/departments/DepartmentsScreen';
import ServiceCategoriesScreen from '../screens/service-categories/ServiceCategoriesScreen';
import ServiceMasterScreen from '../screens/service-master/ServiceMasterScreen';
import CommunicationScreen from '../screens/communication/CommunicationScreen';
import ChatRoomScreen from '../screens/communication/ChatRoomScreen';
import GroupManagementScreen from '../screens/communication/GroupManagementScreen';
import ClientsScreen from '../screens/clients/ClientsScreen';
import FinanceScreen from '../screens/finance/FinanceScreen';
import RolesPermissionsScreen from '../screens/settings/RolesPermissionsScreen';
import PortfolioManagementScreen from '../screens/settings/PortfolioManagementScreen';
import SettingsHubScreen from '../screens/settings/SettingsHubScreen';
import { PlaceholderScreen } from '../screens/placeholder/PlaceholderScreen';
import { getSession } from '../storage/session';
import { COLORS } from '../constants/theme';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  const [initialRoute, setInitialRoute] = useState<keyof RootStackParamList | null>(null);

  useEffect(() => {
    checkInitialSession();
  }, []);

  const checkInitialSession = async () => {
    try {
      const session = await getSession();
      if (session?.accessToken && session.user) {
        setInitialRoute('Dashboard');
      } else {
        setInitialRoute('Login');
      }
    } catch {
      setInitialRoute('Login');
    }
  };

  if (!initialRoute) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}>
        {/* ─── Authentication Screens ─────────────────────────────────── */}
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Otp" component={OtpScreen} />

        {/* ─── Functional Core Screens ────────────────────────────────── */}
        <Stack.Screen name="Dashboard" component={DashboardScreen} />

        {/* ─── Fully Integrated Modules ──────────────────────────────── */}
        <Stack.Screen name="AgencyProfile" component={AgencyProfileScreen} />

        <Stack.Screen name="GeneralSettings" component={GeneralSettingsScreen} />

        <Stack.Screen name="DepartmentManagement" component={DepartmentsScreen} />

        <Stack.Screen name="ServiceCategories" component={ServiceCategoriesScreen} />

        <Stack.Screen name="ServiceMaster" component={ServiceMasterScreen} />

        {/* ─── Communication (Chat & Messaging) ───────────────────────── */}
        <Stack.Screen name="Communication" component={CommunicationScreen} />
        <Stack.Screen name="ChatRoom" component={ChatRoomScreen} />
        <Stack.Screen name="GroupManagement" component={GroupManagementScreen} />

        {/* ─── Core Operations Modules ────────────────────────────────── */}
        <Stack.Screen name="Clients" component={ClientsScreen} />

        {/* ─── Finance & Costing (4 Sub-views) ─────────────────────────── */}
        <Stack.Screen name="Finance" component={FinanceScreen} />

        {/* ─── Remaining Settings Modules ─────────────────────────────── */}
        <Stack.Screen name="RolesPermissions" component={RolesPermissionsScreen} />
        <Stack.Screen name="PortfolioManagement" component={PortfolioManagementScreen} />
        <Stack.Screen name="SettingsHub" component={SettingsHubScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
});
