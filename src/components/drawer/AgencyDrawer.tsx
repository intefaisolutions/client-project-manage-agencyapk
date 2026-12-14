import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  BackHandler,
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import {
  COMMUNICATION_ITEMS,
  CORE_NAV_ITEMS,
  FINANCE_ITEMS,
  SETTINGS_ITEMS,
  DrawerMenuItem,
  DrawerSubMenuItem,
} from '../../navigation/navigation.config';
import { AppIcon } from '../common/AppIcon';
import { COLORS, SHADOWS, TYPOGRAPHY, RADIUS } from '../../constants/theme';
import { clearSession, getSession } from '../../storage/session';
import { authService } from '../../api/auth.service';
import { UserProfile } from '../../api/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = Math.min(SCREEN_WIDTH * 0.84, 320);

interface AgencyDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeRoute: keyof RootStackParamList;
  onLogoutPress?: () => void;
}

export const AgencyDrawer: React.FC<AgencyDrawerProps> = ({
  isOpen,
  onClose,
  activeRoute,
  onLogoutPress,
}) => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  // Collapsible section state (default communication, finance, and settings open)
  const [communicationOpen, setCommunicationOpen] = useState(
    activeRoute === 'Communication' ||
    activeRoute === 'ChatRoom' ||
    activeRoute === 'GroupManagement'
  );
  const [financeOpen, setFinanceOpen] = useState(activeRoute === 'Finance');
  const [settingsOpen, setSettingsOpen] = useState(
    activeRoute === 'GeneralSettings' ||
    activeRoute === 'AgencyProfile' ||
    activeRoute === 'DepartmentManagement' ||
    activeRoute === 'RolesPermissions' ||
    activeRoute === 'PortfolioManagement' ||
    activeRoute === 'SettingsHub'
  );

  // Animated slide & backdrop
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Load session for drawer profile footer
  useEffect(() => {
    getSession().then((session) => {
      if (session?.user) {
        setUser(session.user);
      }
    });
  }, [isOpen]);

  // Handle drawer animation and Android Back button
  useEffect(() => {
    if (isOpen) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();

      const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
        handleClose();
        return true;
      });

      return () => backHandler.remove();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -DRAWER_WIDTH,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isOpen]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -DRAWER_WIDTH,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  const handleNavigate = (
    route?: keyof RootStackParamList,
    title?: string,
    params?: Record<string, any>
  ) => {
    handleClose();
    if (route) {
      if (activeRoute !== route || params) {
        setTimeout(() => {
          navigation.navigate(route as any, params as any);
        }, 150);
      }
    } else {
      setTimeout(() => {
        Alert.alert(
          title || 'Module in Preparation',
          `The ${title || 'module'} navigation entry is registered and will be integrated in the upcoming module phase.`,
          [{ text: 'OK' }]
        );
      }, 200);
    }
  };

  const handleLogout = () => {
    if (onLogoutPress) {
      handleClose();
      onLogoutPress();
      return;
    }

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
            handleClose();
            navigation.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            });
          } catch {
            await clearSession();
            handleClose();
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

  const userInitials = (
    (user?.firstName?.[0] || 'A') + (user?.lastName?.[0] || 'O')
  ).toUpperCase();

  const displayName = user?.firstName
    ? `${user.firstName} ${user.lastName || ''}`.trim()
    : 'User';

  if (!isOpen) {
    return null;
  }

  return (
    <Modal
      transparent
      visible={isOpen}
      animationType="none"
      onRequestClose={handleClose}
      statusBarTranslucent>
      <View style={styles.overlayContainer}>
        {/* Backdrop */}
        <TouchableWithoutFeedback onPress={handleClose}>
          <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]} />
        </TouchableWithoutFeedback>

        {/* Drawer Sheet */}
        <Animated.View
          style={[
            styles.drawerSheet,
            {
              width: DRAWER_WIDTH,
              paddingTop: Math.max(insets.top, 14),
              paddingBottom: Math.max(insets.bottom, 12),
              transform: [{ translateX: slideAnim }],
            },
          ]}>
          {/* Top Brand Header */}
          <View style={styles.drawerHeader}>
            <View style={styles.brandGroup}>
              <View style={styles.logoBadge}>
                <Text style={styles.logoBadgeText}>AO</Text>
              </View>
              <View>
                <Text style={styles.brandTitle}>AgencyOS</Text>
                <Text style={styles.brandSubtitle}>Operations Hub</Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleClose}
              style={styles.closeBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel="Close Drawer">
              <AppIcon name="close" size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Nav List */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}>
            {/* ── 1. Dashboard (Primary Anchor) ── */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => handleNavigate('Dashboard')}
              style={[
                styles.navItem,
                activeRoute === 'Dashboard' && styles.navItemActive,
              ]}>
              <AppIcon
                name="dashboard"
                size={18}
                color={
                  activeRoute === 'Dashboard' ? COLORS.primary : COLORS.textSecondary
                }
              />
              <Text
                style={[
                  styles.navItemText,
                  activeRoute === 'Dashboard' && styles.navItemTextActive,
                ]}>
                Dashboard
              </Text>
            </TouchableOpacity>

            {/* ── 2. Communication (Collapsible Group) ── */}
            <View style={styles.groupContainer}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setCommunicationOpen((prev) => !prev)}
                style={styles.groupHeader}>
                <View style={styles.groupHeaderLeft}>
                  <AppIcon name="message" size={17} color={COLORS.indigo} />
                  <Text style={styles.groupHeaderText}>Communication</Text>
                </View>
                <AppIcon
                  name={communicationOpen ? 'chevron-down' : 'chevron-right'}
                  size={14}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>

              {communicationOpen && (
                <View style={styles.subItemsContainer}>
                  {COMMUNICATION_ITEMS.map((item) => (
                    <TouchableOpacity
                      key={item.id}
                      activeOpacity={0.7}
                      onPress={() => handleNavigate(item.route, item.name, item.params)}
                      style={styles.subItem}>
                      <AppIcon
                        name={item.icon}
                        size={15}
                        color={COLORS.textSecondary}
                      />
                      <Text style={styles.subItemText}>{item.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* ── 3. Flat Core Modules (Clients, Projects, Services, etc.) ── */}
            <View style={styles.sectionDivider} />
            {CORE_NAV_ITEMS.map((item) => {
              const isActive = item.route && activeRoute === item.route;
              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.7}
                  onPress={() => handleNavigate(item.route, item.name)}
                  style={[styles.navItem, isActive && styles.navItemActive]}>
                  <AppIcon
                    name={item.icon}
                    size={17}
                    color={isActive ? COLORS.primary : COLORS.textSecondary}
                  />
                  <Text
                    style={[
                      styles.navItemText,
                      isActive && styles.navItemTextActive,
                    ]}>
                    {item.name}
                  </Text>
                </TouchableOpacity>
              );
            })}

            {/* ── 4. Finance & Costing (Collapsible Group) ── */}
            <View style={styles.sectionDivider} />
            <View style={styles.groupContainer}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setFinanceOpen((prev) => !prev)}
                style={styles.groupHeader}>
                <View style={styles.groupHeaderLeft}>
                  <AppIcon name="dollar" size={17} color={COLORS.emerald} />
                  <Text style={styles.groupHeaderText}>Finance & Costing</Text>
                </View>
                <AppIcon
                  name={financeOpen ? 'chevron-down' : 'chevron-right'}
                  size={14}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>

              {financeOpen && (
                <View style={styles.subItemsContainer}>
                  {FINANCE_ITEMS.map((item) => (
                    <TouchableOpacity
                      key={item.id}
                      activeOpacity={0.7}
                      onPress={() => handleNavigate(item.route, item.name, item.params)}
                      style={styles.subItem}>
                      <AppIcon
                        name={item.icon}
                        size={15}
                        color={COLORS.textSecondary}
                      />
                      <Text style={styles.subItemText}>{item.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* ── 5. Settings (Collapsible Group) ── */}
            <View style={styles.groupContainer}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setSettingsOpen((prev) => !prev)}
                style={styles.groupHeader}>
                <View style={styles.groupHeaderLeft}>
                  <AppIcon name="settings" size={17} color={COLORS.textPrimary} />
                  <Text style={styles.groupHeaderText}>Settings</Text>
                </View>
                <AppIcon
                  name={settingsOpen ? 'chevron-down' : 'chevron-right'}
                  size={14}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>

              {settingsOpen && (
                <View style={styles.subItemsContainer}>
                  {SETTINGS_ITEMS.map((item) => {
                    const isSubActive = item.route && activeRoute === item.route;
                    return (
                      <TouchableOpacity
                        key={item.id}
                        activeOpacity={0.7}
                        onPress={() => handleNavigate(item.route, item.name, item.params)}
                        style={[
                          styles.subItem,
                          isSubActive && styles.subItemActive,
                        ]}>
                        <AppIcon
                          name={item.icon}
                          size={15}
                          color={
                            isSubActive ? COLORS.primary : COLORS.textSecondary
                          }
                        />
                        <Text
                          style={[
                            styles.subItemText,
                            isSubActive && styles.subItemTextActive,
                          ]}>
                          {item.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          </ScrollView>

          {/* Drawer Footer (User Profile Card matching Web Admin) */}
          <View style={styles.drawerFooter}>
            <View style={styles.footerProfileCard}>
              <View style={styles.footerAvatar}>
                <Text style={styles.footerAvatarText}>{userInitials}</Text>
              </View>
              <View style={styles.footerInfo}>
                <Text style={styles.footerName} numberOfLines={1}>
                  {displayName}
                </Text>
                <Text style={styles.footerRole} numberOfLines={1}>
                  {user?.roleName || user?.role || 'Agency'}
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleLogout}
                style={styles.footerLogoutBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Sign out">
                <AppIcon name="logout" size={17} color={COLORS.danger} />
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlayContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS.backdrop,
  },
  drawerSheet: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRightWidth: 1,
    borderRightColor: COLORS.subtleBorder,
    ...SHADOWS.lg,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  logoBadgeText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: TYPOGRAPHY.weights.heavy,
    letterSpacing: 0.5,
  },
  brandTitle: {
    color: COLORS.textDark,
    fontSize: TYPOGRAPHY.sizes.base,
    fontWeight: TYPOGRAPHY.weights.bold,
    lineHeight: 18,
  },
  brandSubtitle: {
    color: COLORS.textSecondary,
    fontSize: TYPOGRAPHY.sizes.xs,
    fontWeight: TYPOGRAPHY.weights.medium,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.inputBg,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 3,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    gap: 12,
  },
  navItemActive: {
    backgroundColor: COLORS.primaryTint,
  },
  navItemText: {
    color: COLORS.textPrimary,
    fontSize: TYPOGRAPHY.sizes.sm,
    fontWeight: TYPOGRAPHY.weights.medium,
  },
  navItemTextActive: {
    color: COLORS.primary,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  groupContainer: {
    marginVertical: 2,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  groupHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  groupHeaderText: {
    color: COLORS.textPrimary,
    fontSize: TYPOGRAPHY.sizes.sm,
    fontWeight: TYPOGRAPHY.weights.semibold,
  },
  subItemsContainer: {
    marginLeft: 26,
    paddingLeft: 10,
    borderLeftWidth: 1.5,
    borderLeftColor: COLORS.subtleBorder,
    marginTop: 2,
    gap: 2,
  },
  subItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    gap: 10,
  },
  subItemActive: {
    backgroundColor: COLORS.primaryTint,
  },
  subItemText: {
    color: COLORS.textSecondary,
    fontSize: TYPOGRAPHY.sizes.xs + 1,
    fontWeight: TYPOGRAPHY.weights.medium,
  },
  subItemTextActive: {
    color: COLORS.primary,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginVertical: 4,
  },
  drawerFooter: {
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  footerProfileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.inputBg,
    padding: 10,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    gap: 10,
  },
  footerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primaryTint,
    borderWidth: 1.5,
    borderColor: COLORS.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerAvatarText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: TYPOGRAPHY.weights.heavy,
  },
  footerInfo: {
    flex: 1,
  },
  footerName: {
    color: COLORS.textDark,
    fontSize: TYPOGRAPHY.sizes.sm,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  footerRole: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: TYPOGRAPHY.weights.medium,
    marginTop: 1,
  },
  footerLogoutBtn: {
    padding: 6,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.dangerBg,
  },
});
