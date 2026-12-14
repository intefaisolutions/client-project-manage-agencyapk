import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { settingsService, GeneralSettingsData } from '../../api/settings.service';
import { getSession } from '../../storage/session';

const initialFormData: GeneralSettingsData = {
  agencyName: '',
  contactPerson: '',
  email: '',
  phone: '',
  logoUrl: '',
  gstNumber: '',
  address: '',
};

export default function GeneralSettingsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [isLogoModalOpen, setIsLogoModalOpen] = useState(false);
  const [newLogoInput, setNewLogoInput] = useState('');

  const [formData, setFormData] = useState<GeneralSettingsData>(initialFormData);
  const [originalData, setOriginalData] = useState<GeneralSettingsData>(initialFormData);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [bannerMessage, setBannerMessage] = useState<{
    text: string;
    type: 'success' | 'error';
  } | null>(null);

  // Load General Settings matching web hook loadData()
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const session = await getSession();
      const user = session?.user;
      const cInfo = (user as any)?.companyInfo || {};

      const data = await settingsService.getGeneralSettings();

      const resolved: GeneralSettingsData = {
        agencyName: data.agencyName || cInfo.name || (user as any)?.companyName || '',
        contactPerson:
          data.contactPerson ||
          `${user?.firstName || ''} ${user?.lastName || ''}`.trim() ||
          '',
        email: data.email || user?.email || '',
        phone: data.phone || user?.phone || '',
        logoUrl: data.logoUrl || cInfo.logoUrl || (user as any)?.logoUrl || '',
        gstNumber:
          data.gstNumber || cInfo.gstNumber || (user as any)?.gstNumber || '',
        address: data.address || cInfo.address || '',
      };

      setFormData(resolved);
      setOriginalData(resolved);
      setLogoError(false);
    } catch (err: any) {
      console.error('Failed to load general settings:', err);
      setBannerMessage({
        text: err?.message || 'Failed to load general settings from server.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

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

  const handleInputChange = (field: keyof GeneralSettingsData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (formData.agencyName && !formData.agencyName.trim()) {
      newErrors.agencyName = 'Agency name cannot be empty spaces.';
    }

    if (formData.email && formData.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        newErrors.email = 'Please enter a valid email address.';
      }
    }

    if (formData.gstNumber && formData.gstNumber.trim()) {
      const cleanGST = formData.gstNumber.trim().toUpperCase();
      if (cleanGST.length !== 15) {
        newErrors.gstNumber = 'GSTIN must be exactly 15 characters long.';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) {
      return;
    }

    setSaving(true);
    setBannerMessage(null);

    try {
      // 1. Update general settings
      await settingsService.updateGeneralSettings(formData);

      // 2. Synchronize company info & GST number to owner profile
      await settingsService.syncCompanyProfile(formData);

      setOriginalData({ ...formData });
      setBannerMessage({
        text: 'Agency operating parameters and company info saved successfully',
        type: 'success',
      });

      // Auto dismiss banner after 5 seconds
      setTimeout(() => {
        setBannerMessage(null);
      }, 5000);
    } catch (err: any) {
      console.error('Failed to save general settings', err);
      setBannerMessage({
        text: err?.message || 'Failed to save general settings. Please try again.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setFormData({ ...originalData });
    setErrors({});
    setBannerMessage(null);
    setLogoError(false);
  };

  const handleRemoveLogo = () => {
    setFormData((prev) => ({ ...prev, logoUrl: '' }));
    setLogoError(false);
  };

  const handleSetLogoUrl = () => {
    if (newLogoInput.trim()) {
      setFormData((prev) => ({ ...prev, logoUrl: newLogoInput.trim() }));
      setLogoError(false);
      setIsLogoModalOpen(false);
      setNewLogoInput('');
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading agency parameters...</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* ── Native App Header ── */}
      <AgencyHeader
        title="General Settings"
        subtitle="Operations Hub"
        onToggleDrawer={() => setDrawerOpen(true)}
        onBack={() => navigation.navigate('Dashboard')}
        showSearchBar={false}
      />

      {/* ── Navigation Drawer ── */}
      <AgencyDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeRoute="GeneralSettings"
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
          {/* Header Title & Subtitle matching Web Admin */}
          <View style={styles.headerTitleBox}>
            <Text style={styles.pageTitle}>General Agency Settings</Text>
            <Text style={styles.pageSubtitle}>
              Configure core agency parameters, company branding, and registered profile.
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

          {/* ── Section Header Card with Top Save Trigger ── */}
          <View style={styles.headerBarCard}>
            <View style={styles.headerBarLeft}>
              <View style={styles.headerIconBadge}>
                <AppIcon name="sliders" size={20} color={COLORS.indigo} />
              </View>
              <View style={styles.headerBarTextWrap}>
                <Text style={styles.headerBarTitle}>Agency Operating Parameters</Text>
                <Text style={styles.headerBarSubtitle}>
                  Primary identity, company branding, tax registration, and registered contact details.
                </Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleSave}
              disabled={saving}
              style={[styles.saveTopBtn, saving && styles.saveBtnDisabled]}>
              {saving ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <AppIcon name="check" size={14} color={COLORS.white} />
              )}
              <Text style={styles.saveTopBtnText}>
                {saving ? 'Saving...' : 'Save Parameters'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* ── SECTION 1: Company Logo / Brand Identity ── */}
          <View style={styles.cardContainer}>
            <View style={styles.logoSection}>
              <View style={styles.logoWrap}>
                <View style={styles.logoBox}>
                  {formData.logoUrl && !logoError ? (
                    <Image
                      source={{ uri: formData.logoUrl }}
                      style={styles.logoImage}
                      onError={() => setLogoError(true)}
                    />
                  ) : (
                    <AppIcon name="building" size={32} color={COLORS.textMuted} />
                  )}
                </View>

                {/* Camera Overlay */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => {
                    setNewLogoInput(formData.logoUrl || '');
                    setIsLogoModalOpen(true);
                  }}
                  style={styles.cameraBtn}
                  accessibilityLabel="Upload company logo">
                  <AppIcon name="camera" size={13} color={COLORS.white} />
                </TouchableOpacity>
              </View>

              <View style={styles.logoDetails}>
                <Text style={styles.logoHeading}>Company Logo / Brand Identity</Text>
                <Text style={styles.logoCaption}>
                  Upload your official company or agency logo. This logo automatically
                  appears on your client quotations, agreements, invoices, and client portal.
                </Text>

                <View style={styles.logoActionsRow}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => {
                      setNewLogoInput(formData.logoUrl || '');
                      setIsLogoModalOpen(true);
                    }}
                    style={styles.uploadLogoBtn}>
                    <Text style={styles.uploadLogoBtnText}>Upload Logo</Text>
                  </TouchableOpacity>

                  {formData.logoUrl ? (
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={handleRemoveLogo}
                      style={styles.removeLogoBtn}>
                      <Text style={styles.removeLogoBtnText}>Remove</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            </View>
          </View>

          {/* ── SECTION 2: Agency Identity & Contacts ── */}
          <View style={styles.cardContainer}>
            <View style={styles.fieldsContainer}>
              {/* Agency / Company Name */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>AGENCY / COMPANY NAME</Text>
                <TextInput
                  value={formData.agencyName}
                  onChangeText={(val) => handleInputChange('agencyName', val)}
                  placeholder="Enter company or agency name"
                  placeholderTextColor={COLORS.textMuted}
                  style={[
                    styles.textInput,
                    errors.agencyName && styles.textInputError,
                  ]}
                />
                {errors.agencyName && (
                  <Text style={styles.fieldErrorText}>{errors.agencyName}</Text>
                )}
              </View>

              {/* Executive Owner / Contact */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>EXECUTIVE OWNER / CONTACT</Text>
                <TextInput
                  value={formData.contactPerson}
                  onChangeText={(val) => handleInputChange('contactPerson', val)}
                  placeholder="Enter executive contact person name"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.textInput}
                />
              </View>

              {/* Official Agency Email */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>OFFICIAL AGENCY EMAIL</Text>
                <TextInput
                  value={formData.email}
                  onChangeText={(val) => handleInputChange('email', val)}
                  placeholder="Enter official email address"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={[
                    styles.textInput,
                    errors.email && styles.textInputError,
                  ]}
                />
                {errors.email && (
                  <Text style={styles.fieldErrorText}>{errors.email}</Text>
                )}
              </View>

              {/* Phone Number */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>PHONE NUMBER</Text>
                <TextInput
                  value={formData.phone}
                  onChangeText={(val) => handleInputChange('phone', val)}
                  placeholder="Enter official phone number"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="phone-pad"
                  style={styles.textInput}
                />
              </View>

              {/* GST Number (GSTIN) (Optional) */}
              <View style={[styles.fieldGroup, styles.fieldGroupDivided]}>
                <View style={styles.fieldLabelWithIcon}>
                  <AppIcon name="receipt" size={15} color={COLORS.indigo} />
                  <Text style={styles.fieldLabel}>GST NUMBER (GSTIN) (OPTIONAL)</Text>
                </View>
                <TextInput
                  value={formData.gstNumber}
                  onChangeText={(val) =>
                    handleInputChange('gstNumber', val.toUpperCase())
                  }
                  maxLength={15}
                  placeholder="e.g. 27AAAAA0000A1Z5"
                  placeholderTextColor={COLORS.textMuted}
                  autoCapitalize="characters"
                  style={[
                    styles.textInput,
                    styles.monoInput,
                    errors.gstNumber && styles.textInputError,
                  ]}
                />
                {errors.gstNumber && (
                  <Text style={styles.fieldErrorText}>{errors.gstNumber}</Text>
                )}
                <Text style={styles.fieldHintText}>
                  15-character Goods & Services Tax Identification Number for invoicing & tax compliance.
                </Text>
              </View>

              {/* Company Registered Address (Optional) */}
              <View style={styles.fieldGroup}>
                <View style={styles.fieldLabelWithIcon}>
                  <AppIcon name="map-pin" size={15} color={COLORS.indigo} />
                  <Text style={styles.fieldLabel}>COMPANY REGISTERED ADDRESS (OPTIONAL)</Text>
                </View>
                <TextInput
                  value={formData.address}
                  onChangeText={(val) => handleInputChange('address', val)}
                  placeholder="e.g. Suite 402, Trade Center, BKC, Mumbai 400051"
                  placeholderTextColor={COLORS.textMuted}
                  multiline
                  numberOfLines={2}
                  style={[styles.textInput, styles.multilineInput]}
                />
                <Text style={styles.fieldHintText}>
                  Physical operations or registered headquarters address for quotations & invoices.
                </Text>
              </View>
            </View>

            {/* ── Form Actions Footer ── */}
            <View style={styles.actionsFooter}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleReset}
                disabled={saving}
                style={styles.resetBtn}>
                <Text style={styles.resetBtnText}>Reset</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleSave}
                disabled={saving}
                style={[styles.saveBtn, saving && styles.saveBtnDisabled]}>
                {saving ? (
                  <View style={styles.savingRow}>
                    <ActivityIndicator size="small" color={COLORS.white} />
                    <Text style={styles.saveBtnText}>Saving...</Text>
                  </View>
                ) : (
                  <Text style={styles.saveBtnText}>Save Parameters</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ── Modal for Updating Company Logo URL ── */}
      <Modal
        visible={isLogoModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsLogoModalOpen(false)}>
        <TouchableWithoutFeedback onPress={() => setIsLogoModalOpen(false)}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback>
              <View style={styles.modalCard}>
                <Text style={styles.modalTitle}>Set Company Logo URL</Text>
                <Text style={styles.modalSubtitle}>
                  Enter the direct URL of your company or agency logo image.
                </Text>

                <TextInput
                  value={newLogoInput}
                  onChangeText={setNewLogoInput}
                  placeholder="https://example.com/logo.png"
                  placeholderTextColor={COLORS.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={styles.modalInput}
                />

                <View style={styles.modalActionsRow}>
                  <TouchableOpacity
                    onPress={() => setIsLogoModalOpen(false)}
                    style={styles.modalCancelBtn}>
                    <Text style={styles.modalCancelText}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handleSetLogoUrl}
                    style={styles.modalConfirmBtn}>
                    <Text style={styles.modalConfirmText}>Apply Logo</Text>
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
  headerBarCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    ...SHADOWS.sm,
  },
  headerBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  headerIconBadge: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.indigoTint,
    borderWidth: 1,
    borderColor: '#C7D2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBarTextWrap: {
    flex: 1,
  },
  headerBarTitle: {
    fontSize: TYPOGRAPHY.sizes.sm + 1,
    fontWeight: TYPOGRAPHY.weights.bold,
    color: COLORS.textDark,
  },
  headerBarSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  saveTopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.indigo,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    ...SHADOWS.sm,
  },
  saveTopBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  cardContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    ...SHADOWS.sm,
    overflow: 'hidden',
  },
  logoSection: {
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  logoWrap: {
    position: 'relative',
  },
  logoBox: {
    width: 80,
    height: 80,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
    padding: 4,
  },
  cameraBtn: {
    position: 'absolute',
    bottom: -3,
    right: -3,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  logoDetails: {
    flex: 1,
  },
  logoHeading: {
    fontSize: TYPOGRAPHY.sizes.sm + 1,
    fontWeight: TYPOGRAPHY.weights.bold,
    color: COLORS.textDark,
  },
  logoCaption: {
    fontSize: 11,
    color: COLORS.textSecondary,
    lineHeight: 16,
    marginTop: 3,
  },
  logoActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  uploadLogoBtn: {
    backgroundColor: COLORS.indigo,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
  },
  uploadLogoBtnText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  removeLogoBtn: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
  },
  removeLogoBtnText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: TYPOGRAPHY.weights.semibold,
  },
  fieldsContainer: {
    padding: 16,
    gap: 14,
  },
  fieldGroup: {
    gap: 5,
  },
  fieldGroupDivided: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: TYPOGRAPHY.weights.heavy,
    color: COLORS.textPrimary,
    letterSpacing: 0.4,
  },
  fieldLabelWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  monoInput: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    letterSpacing: 0.5,
  },
  multilineInput: {
    minHeight: 60,
    textAlignVertical: 'top',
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
    backgroundColor: COLORS.indigo,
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
    backgroundColor: COLORS.indigo,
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
