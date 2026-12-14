import React, { useState } from 'react';
import {
  Alert,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from '../common/AppIcon';
import { COLORS, SHADOWS, TYPOGRAPHY, RADIUS } from '../../constants/theme';
import { UserProfile } from '../../api/types';

export interface AgencyHeaderProps {
  title?: string;
  subtitle?: string;
  onToggleDrawer?: () => void;
  onBack?: () => void;
  onSearchChange?: (query: string) => void;
  onNotificationsPress?: () => void;
  onProfilePress?: () => void;
  onLogoutPress?: () => void;
  user?: UserProfile | null;
  unreadCount?: number;
  showSearchBar?: boolean;
  searchPlaceholder?: string;
}

export const AgencyHeader: React.FC<AgencyHeaderProps> = ({
  title,
  subtitle,
  onToggleDrawer,
  onBack,
  onSearchChange,
  onNotificationsPress,
  onProfilePress,
  onLogoutPress,
  user,
  unreadCount = 2,
  showSearchBar = true,
  searchPlaceholder = 'Search clients, tasks, SOPs...',
}) => {
  const insets = useSafeAreaInsets();
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const displayName = user?.firstName
    ? `${user.firstName} ${user.lastName || ''}`.trim()
    : 'User';

  const userInitials = (
    (user?.firstName?.[0] || 'A') + (user?.lastName?.[0] || 'O')
  ).toUpperCase();

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
    onSearchChange?.(text);
  };

  return (
    <>
      <View
        style={[
          styles.headerRoot,
          {
            paddingTop: Math.max(insets.top, 12),
          },
        ]}>
        {/* Main Header Row */}
        <View style={styles.contentRow}>
          {/* Left: Navigation Action (Drawer Hamburger or Back button) */}
          <View style={styles.leftGroup}>
            {onToggleDrawer ? (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={onToggleDrawer}
                style={styles.iconButton}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Open Navigation Menu">
                <AppIcon name="menu" size={20} color={COLORS.textPrimary} />
              </TouchableOpacity>
            ) : onBack ? (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={onBack}
                style={styles.iconButton}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Go Back">
                <AppIcon name="back" size={18} color={COLORS.textPrimary} />
              </TouchableOpacity>
            ) : null}

            {/* Brand Logo & Title */}
            <View style={styles.brandContainer}>
              <View style={styles.logoBadge}>
                <Text style={styles.logoBadgeText}>AO</Text>
              </View>
              <View style={styles.brandTextWrap}>
                <Text style={styles.brandTitle} numberOfLines={1}>
                  {title || 'AgencyOS'}
                </Text>
                <Text style={styles.brandSubtitle} numberOfLines={1}>
                  {subtitle || 'Operations Hub'}
                </Text>
              </View>
            </View>
          </View>

          {/* Right Action Icons: Search toggle, Notifications Bell, Profile Avatar */}
          <View style={styles.rightGroup}>
            {/* Search Trigger Button */}
            {showSearchBar && (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setSearchExpanded((prev) => !prev)}
                style={[
                  styles.iconButton,
                  searchExpanded && styles.iconButtonActive,
                ]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Toggle Search">
                <AppIcon
                  name={searchExpanded ? 'close' : 'search'}
                  size={18}
                  color={searchExpanded ? COLORS.primary : COLORS.textSecondary}
                />
              </TouchableOpacity>
            )}

            {/* Notification Bell with Badge */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onNotificationsPress}
              style={styles.iconButton}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Notifications">
              <AppIcon name="bell" size={19} color={COLORS.textSecondary} />
              {unreadCount > 0 && (
                <View style={styles.badgeIndicator}>
                  <Text style={styles.badgeIndicatorText}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Profile Avatar Pill */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setIsProfileMenuOpen(true)}
              style={styles.profileAvatarBtn}
              accessibilityLabel="User Profile Menu">
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarInitials}>{userInitials}</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Expandable Search Input Bar (Matching Web Admin Header Search) */}
        {showSearchBar && searchExpanded && (
          <View style={styles.searchBarContainer}>
            <View style={styles.searchBarWrapper}>
              <AppIcon
                name="search"
                size={16}
                color={COLORS.textMuted}
                style={styles.searchIcon}
              />
              <TextInput
                value={searchQuery}
                onChangeText={handleSearchChange}
                placeholder={searchPlaceholder}
                placeholderTextColor={COLORS.textMuted}
                style={styles.searchInput}
                autoFocus
                returnKeyType="search"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => handleSearchChange('')}
                  style={styles.clearSearchBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <AppIcon name="close" size={14} color={COLORS.textSecondary} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </View>

      {/* User Profile Popover / Dropdown Modal */}
      <Modal
        visible={isProfileMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsProfileMenuOpen(false)}>
        <TouchableWithoutFeedback onPress={() => setIsProfileMenuOpen(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View
                style={[
                  styles.profileDropdownCard,
                  { top: Math.max(insets.top, 16) + 48 },
                ]}>
                {/* User Info Header */}
                <View style={styles.profileDropdownHeader}>
                  <View style={styles.dropdownAvatarCircle}>
                    <Text style={styles.dropdownAvatarText}>{userInitials}</Text>
                  </View>
                  <View style={styles.dropdownUserInfo}>
                    <Text style={styles.dropdownUserName} numberOfLines={1}>
                      {displayName}
                    </Text>
                    <Text style={styles.dropdownUserEmail} numberOfLines={1}>
                      {user?.email || 'Authenticated User'}
                    </Text>
                    <View style={styles.dropdownRoleBadge}>
                      <Text style={styles.dropdownRoleText}>
                        {user?.roleName || user?.role || 'Agency Team'}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Divider */}
                <View style={styles.dropdownDivider} />

                {/* Profile Link */}
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => {
                    setIsProfileMenuOpen(false);
                    onProfilePress?.();
                  }}
                  style={styles.dropdownMenuItem}>
                  <AppIcon name="user" size={17} color={COLORS.textSecondary} />
                  <Text style={styles.dropdownMenuText}>Agency Profile</Text>
                </TouchableOpacity>

                {/* Sign Out Option */}
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => {
                    setIsProfileMenuOpen(false);
                    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Sign Out',
                        style: 'destructive',
                        onPress: () => {
                          onLogoutPress?.();
                        },
                      },
                    ]);
                  }}
                  style={[styles.dropdownMenuItem, styles.dropdownLogoutItem]}>
                  <AppIcon name="logout" size={17} color={COLORS.danger} />
                  <Text style={[styles.dropdownMenuText, styles.dropdownLogoutText]}>
                    Sign out
                  </Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  headerRoot: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.subtleBorder,
    ...SHADOWS.sm,
    zIndex: 10,
  },
  contentRow: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  logoBadge: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  logoBadgeText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: TYPOGRAPHY.weights.heavy,
    letterSpacing: 0.5,
  },
  brandTextWrap: {
    justifyContent: 'center',
  },
  brandTitle: {
    color: COLORS.textDark,
    fontSize: TYPOGRAPHY.sizes.base,
    fontWeight: TYPOGRAPHY.weights.bold,
    lineHeight: 18,
    letterSpacing: -0.2,
  },
  brandSubtitle: {
    color: COLORS.textSecondary,
    fontSize: TYPOGRAPHY.sizes.xs,
    fontWeight: TYPOGRAPHY.weights.medium,
    lineHeight: 14,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonActive: {
    backgroundColor: COLORS.primaryTint,
    borderColor: COLORS.primaryBorder,
  },
  badgeIndicator: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: COLORS.danger,
    borderRadius: 9,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: COLORS.white,
  },
  badgeIndicatorText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: TYPOGRAPHY.weights.heavy,
  },
  profileAvatarBtn: {
    padding: 2,
    marginLeft: 2,
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.primaryTint,
    borderWidth: 1.5,
    borderColor: COLORS.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    color: COLORS.primary,
    fontSize: TYPOGRAPHY.sizes.xs,
    fontWeight: TYPOGRAPHY.weights.heavy,
    letterSpacing: 0.3,
  },
  searchBarContainer: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  searchBarWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    height: 40,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textDark,
    paddingVertical: 0,
  },
  clearSearchBtn: {
    padding: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  profileDropdownCard: {
    position: 'absolute',
    right: 16,
    width: 250,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    ...SHADOWS.lg,
    overflow: 'hidden',
  },
  profileDropdownHeader: {
    flexDirection: 'row',
    padding: 14,
    gap: 12,
    alignItems: 'center',
  },
  dropdownAvatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primaryTint,
    borderWidth: 1.5,
    borderColor: COLORS.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownAvatarText: {
    color: COLORS.primary,
    fontSize: TYPOGRAPHY.sizes.sm,
    fontWeight: TYPOGRAPHY.weights.heavy,
  },
  dropdownUserInfo: {
    flex: 1,
  },
  dropdownUserName: {
    color: COLORS.textDark,
    fontSize: TYPOGRAPHY.sizes.sm,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  dropdownUserEmail: {
    color: COLORS.textSecondary,
    fontSize: TYPOGRAPHY.sizes.xs,
    marginTop: 1,
  },
  dropdownRoleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryTint,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
    marginTop: 4,
  },
  dropdownRoleText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: TYPOGRAPHY.weights.bold,
    textTransform: 'uppercase',
  },
  dropdownDivider: {
    height: 1,
    backgroundColor: COLORS.divider,
  },
  dropdownMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 10,
  },
  dropdownMenuText: {
    color: COLORS.textPrimary,
    fontSize: TYPOGRAPHY.sizes.sm,
    fontWeight: TYPOGRAPHY.weights.medium,
  },
  dropdownLogoutItem: {
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  dropdownLogoutText: {
    color: COLORS.danger,
    fontWeight: TYPOGRAPHY.weights.semibold,
  },
});
