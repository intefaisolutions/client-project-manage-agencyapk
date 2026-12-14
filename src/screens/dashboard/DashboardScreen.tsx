import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { UserProfile } from '../../api/types';
import { clearSession, getSession } from '../../storage/session';
import { authService } from '../../api/auth.service';
import { AgencyHeader } from '../../components/navigation/AgencyHeader';
import { AgencyDrawer } from '../../components/drawer/AgencyDrawer';
import { AppIcon, AppIconName } from '../../components/common/AppIcon';
import { COLORS, SHADOWS, TYPOGRAPHY, RADIUS } from '../../constants/theme';
import { getApkConfig } from '../../constants/config';

interface QuickActionItem {
  id: string;
  title: string;
  subtitle: string;
  icon: AppIconName;
  route: keyof RootStackParamList;
  accentBg: string;
  iconColor: string;
}

const QUICK_ACTIONS: QuickActionItem[] = [
  {
    id: 'services',
    title: 'Services Master',
    subtitle: 'Manage agency service catalog & pricing',
    icon: 'briefcase',
    route: 'ServiceMaster',
    accentBg: COLORS.primaryTint,
    iconColor: COLORS.primary,
  },
  {
    id: 'categories',
    title: 'Service Categories',
    subtitle: 'Organize agency services into groups',
    icon: 'layers',
    route: 'ServiceCategories',
    accentBg: '#F3E8FF',
    iconColor: '#7E22CE',
  },
  {
    id: 'departments',
    title: 'Department Management',
    subtitle: 'Manage agency divisions and teams',
    icon: 'building',
    route: 'DepartmentManagement',
    accentBg: '#ECFDF5',
    iconColor: '#059669',
  },
  {
    id: 'general-settings',
    title: 'General Settings',
    subtitle: 'Company branding, currency & rules',
    icon: 'sliders',
    route: 'GeneralSettings',
    accentBg: '#FFFBEB',
    iconColor: '#D97706',
  },
  {
    id: 'profile',
    title: 'Agency Profile',
    subtitle: 'View and update company identity',
    icon: 'user',
    route: 'AgencyProfile',
    accentBg: '#EEF2FF',
    iconColor: '#4F46E5',
  },
];

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const apkConfig = getApkConfig();

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const session = await getSession();
      if (session?.user) {
        setUser(session.user);
      }
    } catch (e) {
      console.error('Failed to load user session', e);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          setLoggingOut(true);
          try {
            await authService.logout();
            await clearSession();
            navigation.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            });
          } catch {
            await clearSession();
            navigation.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            });
          } finally {
            setLoggingOut(false);
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const firstName = user?.firstName || 'there';
  const displayName = user?.firstName
    ? `${user.firstName} ${user.lastName || ''}`.trim()
    : 'User';

  return (
    <View style={styles.root}>
      {/* ── 1. Common App Header (Web Admin Aligned) ── */}
      <AgencyHeader
        onToggleDrawer={() => setDrawerOpen(true)}
        user={user}
        onProfilePress={() => navigation.navigate('AgencyProfile')}
        onLogoutPress={handleLogout}
      />

      {/* ── 2. Navigation Drawer (Slide-out) ── */}
      <AgencyDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeRoute="Dashboard"
        onLogoutPress={handleLogout}
      />

      {/* ── 3. Dashboard Scrollable Content ── */}
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 16 },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Welcome Greeting Banner (Directly aligned with Web Admin Dashboard) */}
        <View style={styles.greetingSection}>
          <Text style={styles.greetingTitle}>Good day, {firstName}</Text>
          <Text style={styles.greetingSubtitle}>
            Here is what you need to focus on today.
          </Text>
        </View>

        {/* Agency / Operator Overview Banner */}
        <View style={styles.portalBannerCard}>
          <View style={styles.portalBannerTop}>
            <View style={styles.portalBadge}>
              <View style={styles.portalBadgeDot} />
              <Text style={styles.portalBadgeText}>{apkConfig.apkName}</Text>
            </View>
            <View style={styles.liveTag}>
              <Text style={styles.liveTagText}>ONLINE</Text>
            </View>
          </View>
          <Text style={styles.portalTitle}>Agency Operations Hub</Text>
          <Text style={styles.portalSubtitle}>
            Central management console for digital marketing clients, projects,
            departments and services.
          </Text>
        </View>

        {/* Account Details Card */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Account Profile</Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => navigation.navigate('AgencyProfile')}>
              <Text style={styles.sectionActionText}>View Details →</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Full Name</Text>
            <Text style={styles.infoValue}>{displayName}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Role</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleBadgeText}>
                {user?.roleName || user?.role || 'Agency Member'}
              </Text>
            </View>
          </View>

          {user?.phone ? (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Phone Number</Text>
              <Text style={styles.infoValue}>+91 {user.phone}</Text>
            </View>
          ) : null}

          {user?.email ? (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Official Email</Text>
              <Text style={styles.infoValue}>{user.email}</Text>
            </View>
          ) : null}

          {user?.department ? (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Department</Text>
              <Text style={styles.infoValue}>{user.department}</Text>
            </View>
          ) : null}

          <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.infoLabel}>Account Status</Text>
            <View style={styles.statusBadge}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>{user?.status || 'ACTIVE'}</Text>
            </View>
          </View>
        </View>

        {/* Quick Launch / Module Navigation Entries */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Agency Modules</Text>
            <Text style={styles.sectionSubtitle}>
              Registered navigation targets
            </Text>
          </View>

          <View style={styles.quickActionsList}>
            {QUICK_ACTIONS.map((item) => (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.7}
                onPress={() => navigation.navigate(item.route as any)}
                style={styles.actionItem}>
                <View
                  style={[
                    styles.actionIconContainer,
                    { backgroundColor: item.accentBg },
                  ]}>
                  <AppIcon name={item.icon} size={20} color={item.iconColor} />
                </View>
                <View style={styles.actionItemBody}>
                  <Text style={styles.actionItemTitle}>{item.title}</Text>
                  <Text style={styles.actionItemSubtitle}>{item.subtitle}</Text>
                </View>
                <AppIcon
                  name="chevron-right"
                  size={16}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* System & Session Information */}
        <View style={styles.sessionCard}>
          <Text style={styles.sessionTitle}>System Identification</Text>
          <View style={styles.sessionRow}>
            <Text style={styles.sessionKey}>Application:</Text>
            <Text style={styles.sessionVal}>{apkConfig.apkName}</Text>
          </View>
          <View style={styles.sessionRow}>
            <Text style={styles.sessionKey}>Console:</Text>
            <Text style={styles.sessionVal}>AgencyOS Android Client</Text>
          </View>
          <View style={styles.sessionRow}>
            <Text style={styles.sessionKey}>Session:</Text>
            <Text style={[styles.sessionVal, { color: COLORS.success }]}>
              Active Authenticated
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 16,
  },
  greetingSection: {
    paddingVertical: 6,
  },
  greetingTitle: {
    fontSize: TYPOGRAPHY.sizes.xxl,
    fontWeight: TYPOGRAPHY.weights.heavy,
    color: COLORS.textDark,
    letterSpacing: -0.5,
  },
  greetingSubtitle: {
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  portalBannerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    padding: 18,
    ...SHADOWS.sm,
  },
  portalBannerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  portalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryTint,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  portalBadgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
  },
  portalBadgeText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: TYPOGRAPHY.weights.heavy,
    textTransform: 'uppercase',
  },
  liveTag: {
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
  },
  liveTagText: {
    color: COLORS.successText,
    fontSize: 10,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  portalTitle: {
    color: COLORS.textDark,
    fontSize: TYPOGRAPHY.sizes.md,
    fontWeight: TYPOGRAPHY.weights.bold,
    marginBottom: 4,
  },
  portalSubtitle: {
    color: COLORS.textSecondary,
    fontSize: TYPOGRAPHY.sizes.xs + 1,
    lineHeight: 18,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    padding: 16,
    ...SHADOWS.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    paddingBottom: 10,
  },
  sectionTitle: {
    fontSize: TYPOGRAPHY.sizes.base,
    fontWeight: TYPOGRAPHY.weights.bold,
    color: COLORS.textDark,
  },
  sectionSubtitle: {
    fontSize: TYPOGRAPHY.sizes.xs,
    color: COLORS.textMuted,
  },
  sectionActionText: {
    fontSize: TYPOGRAPHY.sizes.xs + 1,
    fontWeight: TYPOGRAPHY.weights.semibold,
    color: COLORS.primary,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  infoLabel: {
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textSecondary,
    fontWeight: TYPOGRAPHY.weights.medium,
  },
  infoValue: {
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textDark,
    fontWeight: TYPOGRAPHY.weights.semibold,
  },
  roleBadge: {
    backgroundColor: COLORS.primaryTint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
  },
  roleBadgeText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: TYPOGRAPHY.weights.bold,
    textTransform: 'uppercase',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.success,
  },
  statusText: {
    color: COLORS.successText,
    fontSize: 11,
    fontWeight: TYPOGRAPHY.weights.heavy,
  },
  quickActionsList: {
    gap: 8,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 12,
  },
  actionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionItemBody: {
    flex: 1,
  },
  actionItemTitle: {
    fontSize: TYPOGRAPHY.sizes.sm,
    fontWeight: TYPOGRAPHY.weights.bold,
    color: COLORS.textDark,
  },
  actionItemSubtitle: {
    fontSize: TYPOGRAPHY.sizes.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  sessionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    padding: 14,
    ...SHADOWS.sm,
  },
  sessionTitle: {
    fontSize: TYPOGRAPHY.sizes.xs + 1,
    fontWeight: TYPOGRAPHY.weights.bold,
    color: COLORS.textDark,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  sessionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  sessionKey: {
    fontSize: TYPOGRAPHY.sizes.xs,
    color: COLORS.textSecondary,
  },
  sessionVal: {
    fontSize: TYPOGRAPHY.sizes.xs,
    fontWeight: TYPOGRAPHY.weights.semibold,
    color: COLORS.textDark,
  },
});
