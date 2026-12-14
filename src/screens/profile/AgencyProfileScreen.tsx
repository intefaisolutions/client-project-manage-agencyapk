import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AgencyHeader } from '../../components/navigation/AgencyHeader';
import { AgencyDrawer } from '../../components/drawer/AgencyDrawer';
import { AppIcon } from '../../components/common/AppIcon';
import { COLORS, SHADOWS, TYPOGRAPHY, RADIUS } from '../../constants/theme';
import { profileService } from '../../api/profile.service';
import { getSession, updateSessionUser } from '../../storage/session';
import { UserProfile } from '../../api/types';

interface FormDataState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: string;
  avatarUrl: string;
  department: string;
  status: string;
}

const initialFormState: FormDataState = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  role: '',
  avatarUrl: '',
  department: '',
  status: 'ACTIVE',
};

export default function AgencyProfileScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [newAvatarInput, setNewAvatarInput] = useState('');

  const [formData, setFormData] = useState<FormDataState>(initialFormState);
  const [originalData, setOriginalData] = useState<FormDataState>(initialFormState);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [bannerMessage, setBannerMessage] = useState<{
    text: string;
    type: 'success' | 'error';
  } | null>(null);

  // Load user profile from session / API
  const loadProfile = useCallback(async () => {
    try {
      setInitialLoading(true);
      // Fast load from session storage first
      const session = await getSession();
      if (session?.user) {
        populateData(session.user);
      }

      // Authoritative API fetch
      const freshUser = await profileService.getProfile();
      if (freshUser) {
        populateData(freshUser);
        await updateSessionUser(freshUser);
      }
    } catch (e: any) {
      console.error('Failed to fetch profile', e);
      setBannerMessage({
        text: e.message || 'Failed to load latest profile from server',
        type: 'error',
      });
    } finally {
      setInitialLoading(false);
    }
  }, []);

  const populateData = (user: UserProfile) => {
    const data: FormDataState = {
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      email: user.email || '',
      phone: user.phone || '',
      role: user.designation || user.roleName || user.role || 'Agency Member',
      avatarUrl: user.avatarUrl || '',
      department: user.department || '',
      status: user.status || 'ACTIVE',
    };
    setFormData(data);
    setOriginalData(data);
    setAvatarError(false);
  };

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  // Handle Android hardware back press
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (drawerOpen) {
        setDrawerOpen(false);
        return true;
      }
      navigation.navigate('Dashboard');
      return true;
    });
    return () => backHandler.remove();
  }, [drawerOpen, navigation]);

  const handleInputChange = (field: keyof FormDataState, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  // Form Validation matching web rules
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First Name is required.';
    }
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last Name is required.';
    }

    if (formData.phone.trim()) {
      const cleanDigits = formData.phone.replace(/\D/g, '');
      if (cleanDigits.length < 10) {
        newErrors.phone = 'Phone number must be at least 10 digits.';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    setIsSaving(true);
    setBannerMessage(null);

    try {
      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        phone: formData.phone.trim() || undefined,
        avatarUrl: formData.avatarUrl.trim() || undefined,
      };

      const updated = await profileService.updateProfile(payload);

      // Merge and update session
      const session = await getSession();
      if (session?.user) {
        const mergedUser: UserProfile = {
          ...session.user,
          ...payload,
          firstName: payload.firstName,
          lastName: payload.lastName,
          phone: payload.phone,
          avatarUrl: payload.avatarUrl,
        };
        await updateSessionUser(mergedUser);
      }

      setOriginalData({ ...formData });
      setBannerMessage({
        text: 'Personal account details updated successfully!',
        type: 'success',
      });

      // Auto dismiss banner after 5 seconds
      setTimeout(() => {
        setBannerMessage(null);
      }, 5000);
    } catch (err: any) {
      console.error('Failed to update profile', err);
      setBannerMessage({
        text: err?.message || 'Failed to save profile changes. Please try again.',
        type: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setFormData({ ...originalData });
    setErrors({});
    setBannerMessage(null);
    setAvatarError(false);
  };

  const handleRemoveAvatar = () => {
    setFormData((prev) => ({ ...prev, avatarUrl: '' }));
    setAvatarError(false);
  };

  const handleSetAvatarUrl = () => {
    if (newAvatarInput.trim()) {
      setFormData((prev) => ({ ...prev, avatarUrl: newAvatarInput.trim() }));
      setAvatarError(false);
      setIsAvatarModalOpen(false);
      setNewAvatarInput('');
    }
  };

  const userInitials = (
    (formData.firstName?.[0] || 'A') + (formData.lastName?.[0] || 'O')
  ).toUpperCase();

  if (initialLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading profile details...</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* ── Native App Header ── */}
      <AgencyHeader
        title="Agency Profile"
        subtitle="Operations Hub"
        onToggleDrawer={() => setDrawerOpen(true)}
        onBack={() => navigation.navigate('Dashboard')}
        showSearchBar={false}
      />

      {/* ── Slide-Out Drawer ── */}
      <AgencyDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeRoute="AgencyProfile"
      />

      {/* ── Main Keyboard-Friendly Scroll Form ── */}
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 24) + 24 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* Page Title & Subtitle matching Web Admin */}
          <View style={styles.headerTitleBox}>
            <Text style={styles.pageTitle}>Your Profile</Text>
            <Text style={styles.pageSubtitle}>
              Manage your personal profile, credentials, and account details.
            </Text>
          </View>

          {/* Feedback Banner (Success / Error) */}
          {bannerMessage && (
            <View
              style={[
                styles.bannerCard,
                bannerMessage.type === 'success'
                  ? styles.bannerCardSuccess
                  : styles.bannerCardError,
              ]}>
              <AppIcon
                name={bannerMessage.type === 'success' ? 'check' : 'alert'}
                size={18}
                color={
                  bannerMessage.type === 'success'
                    ? COLORS.successText
                    : COLORS.dangerText
                }
              />
              <Text
                style={[
                  styles.bannerText,
                  bannerMessage.type === 'success'
                    ? styles.bannerTextSuccess
                    : styles.bannerTextError,
                ]}>
                {bannerMessage.text}
              </Text>
            </View>
          )}

          {/* ── SECTION 1: Profile Picture Card ── */}
          <View style={styles.cardContainer}>
            <View style={styles.avatarSection}>
              <View style={styles.avatarWrap}>
                <View style={styles.avatarCircle}>
                  {formData.avatarUrl && !avatarError ? (
                    <Image
                      source={{ uri: formData.avatarUrl }}
                      style={styles.avatarImage}
                      onError={() => setAvatarError(true)}
                    />
                  ) : (
                    <Text style={styles.avatarInitials}>{userInitials}</Text>
                  )}
                </View>

                {/* Camera Action Badge */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => {
                    setNewAvatarInput(formData.avatarUrl);
                    setIsAvatarModalOpen(true);
                  }}
                  style={styles.cameraBtn}
                  accessibilityLabel="Change profile picture">
                  <AppIcon name="camera" size={14} color={COLORS.white} />
                </TouchableOpacity>
              </View>

              <View style={styles.avatarDetails}>
                <Text style={styles.avatarHeading}>Profile Picture</Text>
                <Text style={styles.avatarCaption}>
                  A personal photo helps people recognize you across agency tasks
                  and communications.
                </Text>

                <View style={styles.avatarActionsRow}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => {
                      setNewAvatarInput(formData.avatarUrl);
                      setIsAvatarModalOpen(true);
                    }}
                    style={styles.changePicBtn}>
                    <Text style={styles.changePicBtnText}>Change picture</Text>
                  </TouchableOpacity>

                  {formData.avatarUrl ? (
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={handleRemoveAvatar}
                      style={styles.removePicBtn}>
                      <Text style={styles.removePicBtnText}>Remove</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            </View>
          </View>

          {/* ── SECTION 2: Personal Account Details Form ── */}
          <View style={styles.cardContainer}>
            <View style={styles.cardHeader}>
              <AppIcon name="user" size={18} color={COLORS.primary} />
              <Text style={styles.cardHeaderText}>Personal Account Details</Text>
            </View>

            <View style={styles.fieldsContainer}>
              {/* First Name */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>
                  First Name <Text style={styles.requiredAsterisk}>*</Text>
                </Text>
                <TextInput
                  value={formData.firstName}
                  onChangeText={(val) => handleInputChange('firstName', val)}
                  placeholder="Enter first name"
                  placeholderTextColor={COLORS.textMuted}
                  autoCapitalize="words"
                  style={[
                    styles.textInput,
                    errors.firstName && styles.textInputError,
                  ]}
                />
                {errors.firstName && (
                  <Text style={styles.fieldErrorText}>{errors.firstName}</Text>
                )}
              </View>

              {/* Last Name */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>
                  Last Name <Text style={styles.requiredAsterisk}>*</Text>
                </Text>
                <TextInput
                  value={formData.lastName}
                  onChangeText={(val) => handleInputChange('lastName', val)}
                  placeholder="Enter last name"
                  placeholderTextColor={COLORS.textMuted}
                  autoCapitalize="words"
                  style={[
                    styles.textInput,
                    errors.lastName && styles.textInputError,
                  ]}
                />
                {errors.lastName && (
                  <Text style={styles.fieldErrorText}>{errors.lastName}</Text>
                )}
              </View>

              {/* Login Email Address (Read-only) */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Login Email Address</Text>
                <TextInput
                  value={formData.email}
                  editable={false}
                  placeholder="Enter your login email address"
                  placeholderTextColor={COLORS.textMuted}
                  style={[styles.textInput, styles.textInputDisabled]}
                />
                <Text style={styles.fieldHintText}>
                  Login email cannot be changed directly.
                </Text>
              </View>

              {/* Personal Phone Number */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Personal Phone Number</Text>
                <TextInput
                  value={formData.phone}
                  onChangeText={(val) => handleInputChange('phone', val)}
                  placeholder="Enter your phone number"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="phone-pad"
                  style={[
                    styles.textInput,
                    errors.phone && styles.textInputError,
                  ]}
                />
                {errors.phone && (
                  <Text style={styles.fieldErrorText}>{errors.phone}</Text>
                )}
              </View>

              {/* Job Title / Role (Read-only) */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Job Title / Role</Text>
                <TextInput
                  value={formData.role}
                  editable={false}
                  style={[styles.textInput, styles.textInputDisabled]}
                />
                <Text style={styles.fieldHintText}>
                  Your platform access role is system-assigned and cannot be
                  modified.
                </Text>
              </View>

              {/* Department (If present) */}
              {formData.department ? (
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Assigned Department</Text>
                  <TextInput
                    value={formData.department}
                    editable={false}
                    style={[styles.textInput, styles.textInputDisabled]}
                  />
                </View>
              ) : null}

              {/* Status Badge Tag */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Account Status</Text>
                <View style={styles.statusPill}>
                  <View style={styles.statusDot} />
                  <Text style={styles.statusPillText}>{formData.status}</Text>
                </View>
              </View>
            </View>

            {/* ── Form Actions Footer (Reset & Save Changes) ── */}
            <View style={styles.actionsFooter}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleReset}
                disabled={isSaving}
                style={styles.resetBtn}>
                <Text style={styles.resetBtnText}>Reset</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleSave}
                disabled={isSaving}
                style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]}>
                {isSaving ? (
                  <View style={styles.savingRow}>
                    <ActivityIndicator size="small" color={COLORS.white} />
                    <Text style={styles.saveBtnText}>Saving...</Text>
                  </View>
                ) : (
                  <Text style={styles.saveBtnText}>Save Changes</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ── Modal for Updating Profile Picture URL ── */}
      <Modal
        visible={isAvatarModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAvatarModalOpen(false)}>
        <TouchableWithoutFeedback onPress={() => setIsAvatarModalOpen(false)}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback>
              <View style={styles.modalCard}>
                <Text style={styles.modalTitle}>Set Profile Picture URL</Text>
                <Text style={styles.modalSubtitle}>
                  Enter the direct URL of your profile photo or avatar image.
                </Text>

                <TextInput
                  value={newAvatarInput}
                  onChangeText={setNewAvatarInput}
                  placeholder="https://example.com/avatar.jpg"
                  placeholderTextColor={COLORS.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={styles.modalInput}
                />

                <View style={styles.modalActionsRow}>
                  <TouchableOpacity
                    onPress={() => setIsAvatarModalOpen(false)}
                    style={styles.modalCancelBtn}>
                    <Text style={styles.modalCancelText}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handleSetAvatarUrl}
                    style={styles.modalConfirmBtn}>
                    <Text style={styles.modalConfirmText}>Apply Photo</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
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
    gap: 12,
  },
  loadingText: {
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textSecondary,
    fontWeight: TYPOGRAPHY.weights.medium,
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 16,
  },
  headerTitleBox: {
    paddingVertical: 4,
  },
  pageTitle: {
    fontSize: TYPOGRAPHY.sizes.xxl,
    fontWeight: TYPOGRAPHY.weights.heavy,
    color: COLORS.textDark,
    letterSpacing: -0.4,
  },
  pageSubtitle: {
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: RADIUS.md,
    gap: 10,
    borderWidth: 1,
  },
  bannerCardSuccess: {
    backgroundColor: COLORS.successBg,
    borderColor: COLORS.successBorder,
  },
  bannerCardError: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
  },
  bannerText: {
    flex: 1,
    fontSize: TYPOGRAPHY.sizes.sm,
    fontWeight: TYPOGRAPHY.weights.medium,
  },
  bannerTextSuccess: {
    color: COLORS.successText,
  },
  bannerTextError: {
    color: COLORS.dangerText,
  },
  cardContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    ...SHADOWS.sm,
    overflow: 'hidden',
  },
  avatarSection: {
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primaryTint,
    borderWidth: 2,
    borderColor: COLORS.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  avatarInitials: {
    color: COLORS.primary,
    fontSize: 26,
    fontWeight: TYPOGRAPHY.weights.heavy,
    letterSpacing: 0.5,
  },
  cameraBtn: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  avatarDetails: {
    flex: 1,
  },
  avatarHeading: {
    fontSize: TYPOGRAPHY.sizes.md,
    fontWeight: TYPOGRAPHY.weights.bold,
    color: COLORS.textDark,
  },
  avatarCaption: {
    fontSize: TYPOGRAPHY.sizes.xs,
    color: COLORS.textSecondary,
    lineHeight: 16,
    marginTop: 2,
  },
  avatarActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  changePicBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
  },
  changePicBtnText: {
    color: COLORS.white,
    fontSize: TYPOGRAPHY.sizes.xs,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  removePicBtn: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
  },
  removePicBtnText: {
    color: COLORS.textSecondary,
    fontSize: TYPOGRAPHY.sizes.xs,
    fontWeight: TYPOGRAPHY.weights.semibold,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    backgroundColor: COLORS.surface,
  },
  cardHeaderText: {
    fontSize: TYPOGRAPHY.sizes.base,
    fontWeight: TYPOGRAPHY.weights.bold,
    color: COLORS.textDark,
  },
  fieldsContainer: {
    padding: 16,
    gap: 14,
  },
  fieldGroup: {
    gap: 5,
  },
  fieldLabel: {
    fontSize: TYPOGRAPHY.sizes.xs + 1,
    fontWeight: TYPOGRAPHY.weights.semibold,
    color: COLORS.textPrimary,
  },
  requiredAsterisk: {
    color: COLORS.danger,
  },
  textInput: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textDark,
  },
  textInputDisabled: {
    backgroundColor: COLORS.inputBg,
    color: COLORS.textSecondary,
    borderColor: COLORS.subtleBorder,
  },
  textInputError: {
    borderColor: COLORS.danger,
    backgroundColor: COLORS.dangerBg,
  },
  fieldErrorText: {
    fontSize: TYPOGRAPHY.sizes.xs,
    color: COLORS.danger,
    marginTop: 1,
  },
  fieldHintText: {
    fontSize: 11,
    color: COLORS.textMuted,
    lineHeight: 15,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.successBg,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    alignSelf: 'flex-start',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.success,
  },
  statusPillText: {
    color: COLORS.successText,
    fontSize: 11,
    fontWeight: TYPOGRAPHY.weights.heavy,
  },
  actionsFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    backgroundColor: COLORS.inputBg,
  },
  resetBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: COLORS.surface,
  },
  resetBtnText: {
    fontSize: TYPOGRAPHY.sizes.sm,
    fontWeight: TYPOGRAPHY.weights.semibold,
    color: COLORS.textPrimary,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    ...SHADOWS.sm,
  },
  saveBtnDisabled: {
    opacity: 0.65,
  },
  savingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  saveBtnText: {
    color: COLORS.white,
    fontSize: TYPOGRAPHY.sizes.sm,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: COLORS.backdrop,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 20,
    ...SHADOWS.lg,
  },
  modalTitle: {
    fontSize: TYPOGRAPHY.sizes.md,
    fontWeight: TYPOGRAPHY.weights.bold,
    color: COLORS.textDark,
  },
  modalSubtitle: {
    fontSize: TYPOGRAPHY.sizes.xs,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 14,
    lineHeight: 18,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textDark,
    marginBottom: 18,
  },
  modalActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
  },
  modalCancelText: {
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textSecondary,
    fontWeight: TYPOGRAPHY.weights.medium,
  },
  modalConfirmBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
  },
  modalConfirmText: {
    color: COLORS.white,
    fontSize: TYPOGRAPHY.sizes.sm,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
});
